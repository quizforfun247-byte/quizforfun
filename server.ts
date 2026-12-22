import "dotenv/config";
import dns from "node:dns/promises";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import express, { type Request, type Response } from "express";
import { createServer as createViteServer } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

const MODEL_NAME = "gemini-helium";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please check your key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(stripped) as T;
  } catch {
    return fallback;
  }
}

function handleAiError(res: Response, err: unknown, label: string) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[${label}]`, message);
  const lower = message.toLowerCase();
  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("not configured")) {
    res.status(503).json({
      error: "Please check your GEMINI_API_KEY in Settings > Secrets.",
    });
    return;
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    res.status(429).json({
      error: "AI rate limit reached. Please try again in a moment.",
    });
    return;
  }
  res.status(500).json({ error: `${label} failed: ${message}` });
}

function isPrivateIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) {
    const parts = ip.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (family === 6) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::" || lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) {
      return true;
    }
    if (lower.startsWith("::ffff:")) {
      return isPrivateIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

async function validatePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL format.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new Error("Private or local hostnames are not allowed.");
  }
  if (net.isIP(hostname) && isPrivateIp(hostname)) {
    throw new Error("Private IP addresses are not allowed.");
  }
  const records = await dns.lookup(hostname, { all: true });
  if (!records.length || records.some((r) => isPrivateIp(r.address))) {
    throw new Error("URL resolves to a private or restricted network address.");
  }
  return parsed;
}

async function fetchPublicPageText(rawUrl: string): Promise<{ finalUrl: string; title: string; text: string }> {
  let currentUrl = rawUrl;
  let hops = 0;

  while (hops < 4) {
    const validated = await validatePublicUrl(currentUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const resp = await fetch(validated.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "QuizPulseReader/1.0 (+educational quiz framing)",
          Accept: "text/html,text/plain;q=0.9",
        },
      });
      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get("location");
        if (!loc) throw new Error("Redirect missing Location header.");
        currentUrl = new URL(loc, validated).toString();
        hops += 1;
        continue;
      }
      if (!resp.ok) {
        throw new Error(`Website responded with status ${resp.status}.`);
      }
      const ctype = (resp.headers.get("content-type") || "").toLowerCase();
      if (!ctype.includes("text/html") && !ctype.includes("text/plain") && !ctype.includes("xml")) {
        throw new Error("URL does not point to a readable HTML or text article.");
      }
      const buf = await resp.arrayBuffer();
      if (buf.byteLength > 2_000_000) {
        throw new Error("Article page is too large to analyze (limit 2 MB).");
      }
      const html = new TextDecoder("utf-8", { fatal: false }).decode(buf);
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const title = titleMatch
        ? titleMatch[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200)
        : validated.hostname;
      const text = html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
        .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 18000);
      return { finalUrl: validated.toString(), title, text };
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new Error("Too many redirects while fetching URL.");
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "6mb" }));

  // 1. Analyze extracted PPTX / document slide text into Treasure Trove Q&A + Trivia topics
  app.post("/api/ai/analyze-ppt", async (req: Request, res: Response) => {
    try {
      const { fileName, slidesText, existingTitles = [] } = req.body as {
        fileName?: string;
        slidesText?: string;
        existingTitles?: string[];
      };
      if (typeof slidesText !== "string" || slidesText.trim().length < 20) {
        res.status(400).json({ error: "Please upload a file containing readable slide text." });
        return;
      }
      const trimmedText = slidesText.slice(0, 28000);
      const existingList = Array.isArray(existingTitles)
        ? existingTitles.slice(0, 150).map((t) => String(t).slice(0, 100))
        : [];
      const ai = getGeminiClient();

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        store: false,
        system_instruction:
          "You are an expert quizmaster and archivist. Extract distinct quiz questions and answers from PowerPoint slide text. Segregate every question into the most accurate QuizPulse trivia topic (e.g., Animals, Bengal, Biology, Bollywood, Books, Business & Brands, Centuries (1 CE–21st CE), Churches, Cricket, English Novelists, European Football, FIFA World Cup, Filmmakers, Food & Etymology, Football, Geography, Historical Events, Hollywood, India Atlas, Institutions, Landmarks, Laws, Literary Characters, Musicians, Olympics, Paintings, Personalities, Poets, Politics, Pop Culture, Renaissance, Scientists, Sculptors, Singers, Theatre, Wars). Strictly avoid overlapping with any already-existing titles listed by the user. Provide a concise factual explanation, accurate Wikipedia article search query (wikiTopic), and slide reference.",
        input: `Source deck: ${String(fileName || "Uploaded Deck").slice(0, 120)}\n\nAlready-existing titles to avoid duplicating:\n${existingList.join("; ")}\n\nSlide text:\n${trimmedText}`,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    question: { type: "string" },
                    answer: { type: "string" },
                    topic: { type: "string" },
                    explanation: { type: "string" },
                    wikiTopic: { type: "string" },
                    slideRef: { type: "string" },
                  },
                  required: ["question", "answer", "topic", "explanation", "wikiTopic", "slideRef"],
                },
              },
            },
            required: ["items"],
          },
        },
      });

      const parsed = safeJsonParse<{ items?: Array<Record<string, string>> }>(
        interaction.output_text,
        { items: [] }
      );
      res.json({ items: Array.isArray(parsed.items) ? parsed.items : [] });
    } catch (err) {
      handleAiError(res, err, "PPT analysis");
    }
  });

  // 2. Fetch a custom website URL safely & frame quizzical questions
  app.post("/api/ai/frame-url", async (req: Request, res: Response) => {
    try {
      const { url, existingTitles = [] } = req.body as {
        url?: string;
        existingTitles?: string[];
      };
      if (typeof url !== "string" || !url.trim()) {
        res.status(400).json({ error: "Please provide a valid website URL." });
        return;
      }
      const page = await fetchPublicPageText(url.trim());
      if (page.text.length < 80) {
        res.status(422).json({ error: "Not enough readable article text found at that URL." });
        return;
      }
      const existingList = Array.isArray(existingTitles)
        ? existingTitles.slice(0, 120).map((t) => String(t).slice(0, 100))
        : [];
      const ai = getGeminiClient();

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        store: false,
        system_instruction:
          "You are a seasoned quizmaster. Read the web article text and frame 8–12 sharp, quizzical questions on the most important facts, names, dates, origins, and developments. Assign each question to its exact QuizPulse topic column and provide a clear answer, concise explanation, and Wikipedia topic query. Avoid repeating already-existing titles.",
        input: `Article URL: ${page.finalUrl}\nArticle Title: ${page.title}\n\nAvoid overlapping:\n${existingList.join("; ")}\n\nArticle content:\n${page.text.slice(0, 14000)}`,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              articleTitle: { type: "string" },
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    question: { type: "string" },
                    answer: { type: "string" },
                    topic: { type: "string" },
                    explanation: { type: "string" },
                    wikiTopic: { type: "string" },
                  },
                  required: ["question", "answer", "topic", "explanation", "wikiTopic"],
                },
              },
            },
            required: ["articleTitle", "items"],
          },
        },
      });

      const parsed = safeJsonParse<{
        articleTitle?: string;
        items?: Array<Record<string, string>>;
      }>(interaction.output_text, { articleTitle: page.title, items: [] });

      res.json({
        articleTitle: parsed.articleTitle || page.title,
        sourceUrl: page.finalUrl,
        items: Array.isArray(parsed.items) ? parsed.items : [],
      });
    } catch (err) {
      handleAiError(res, err, "Site article framing");
    }
  });

  // 3. Frame quiz questions from everyday news articles
  app.post("/api/ai/frame-news", async (req: Request, res: Response) => {
    try {
      const { articles } = req.body as {
        articles?: Array<{ title: string; summary: string; url: string; categories?: string[] }>;
      };
      if (!Array.isArray(articles) || articles.length === 0) {
        res.status(400).json({ error: "No news articles provided." });
        return;
      }
      const trimmed = articles.slice(0, 10).map((a) => ({
        title: String(a.title || "").slice(0, 220),
        summary: String(a.summary || "").slice(0, 600),
        url: String(a.url || "").slice(0, 400),
        category: Array.isArray(a.categories) && a.categories[0] ? a.categories[0] : "India",
      }));
      const ai = getGeminiClient();

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        store: false,
        system_instruction:
          "You are a quizmaster writing daily current-affairs questions. Given news headlines and summaries, frame 1–2 crisp, quizzical questions per article (maximum 12 total). Include the exact answer, concise factual clue/explanation, designated QuizPulse topic, Wikipedia topic query, and sourceUrl matching the article.",
        input: JSON.stringify(trimmed),
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    question: { type: "string" },
                    answer: { type: "string" },
                    topic: { type: "string" },
                    explanation: { type: "string" },
                    wikiTopic: { type: "string" },
                    sourceUrl: { type: "string" },
                  },
                  required: ["question", "answer", "topic", "explanation", "wikiTopic", "sourceUrl"],
                },
              },
            },
            required: ["items"],
          },
        },
      });

      const parsed = safeJsonParse<{ items?: Array<Record<string, string>> }>(
        interaction.output_text,
        { items: [] }
      );
      res.json({ items: Array.isArray(parsed.items) ? parsed.items : [] });
    } catch (err) {
      handleAiError(res, err, "News question framing");
    }
  });

  // 4. World Cup dossier (300–1200 word point-wise article + 30–40 trivias)
  app.post("/api/ai/worldcup-dossier", async (req: Request, res: Response) => {
    try {
      const { name, sport, year } = req.body as { name?: string; sport?: string; year?: number };
      if (!name || !sport) {
        res.status(400).json({ error: "World Cup name and sport are required." });
        return;
      }
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        store: false,
        system_instruction:
          "You are an encyclopedic sports historian. For the requested World Cup tournament, write a rich point-wise historical article between 600 and 1,050 words broken into clearly titled sections with bullet points, AND generate exactly 35 distinct, accurate, non-repetitive quiz trivias covering matches, records, controversies, venues, debuts, rule changes, golden boot/player awards, and lesser-known facts.",
        input: `Tournament: ${name} (${sport}, ${year || ""})`,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              summaryPoints: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    heading: { type: "string" },
                    bullets: { type: "array", items: { type: "string" } },
                  },
                  required: ["heading", "bullets"],
                },
              },
              wordCountEstimate: { type: "integer" },
              trivias: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    fact: { type: "string" },
                    question: { type: "string" },
                    answer: { type: "string" },
                  },
                  required: ["title", "fact", "question", "answer"],
                },
              },
            },
            required: ["summaryPoints", "wordCountEstimate", "trivias"],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, {
        summaryPoints: [],
        wordCountEstimate: 0,
        trivias: [],
      });
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err, "World Cup dossier generation");
    }
  });

  // 5. European Club dossier (500–1500 word history + name origin + 30 trivias)
  app.post("/api/ai/club-dossier", async (req: Request, res: Response) => {
    try {
      const { clubName, league, country } = req.body as {
        clubName?: string;
        league?: string;
        country?: string;
      };
      if (!clubName || !league) {
        res.status(400).json({ error: "Club name and league are required." });
        return;
      }
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        store: false,
        system_instruction:
          "You are a football historian specializing in European club football. Provide: (1) exact name origin and etymology theory, (2) crest/flag colors and symbolism, (3) an engaging, historically accurate 750–1,350 word history broken into titled paragraphs covering founding, golden eras, managers, legends, stadium, derbies, and honours, and (4) exactly 30 distinct, non-repetitive quiz trivias with Q&A pairs.",
        input: `Club: ${clubName} (${league}, ${country || ""})`,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              nameOrigin: { type: "string" },
              flagSymbolism: { type: "string" },
              historySections: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    heading: { type: "string" },
                    body: { type: "string" },
                  },
                  required: ["heading", "body"],
                },
              },
              trivias: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    fact: { type: "string" },
                    question: { type: "string" },
                    answer: { type: "string" },
                  },
                  required: ["title", "fact", "question", "answer"],
                },
              },
            },
            required: ["nameOrigin", "flagSymbolism", "historySections", "trivias"],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, {
        nameOrigin: "",
        flagSymbolism: "",
        historySections: [],
        trivias: [],
      });
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err, "Club history generation");
    }
  });

  // 6. Author Pack (books + summaries + 50 questions/trivias)
  app.post("/api/ai/author-pack", async (req: Request, res: Response) => {
    try {
      const { author, country, century, language } = req.body as {
        author?: string;
        country?: string;
        century?: string;
        language?: string;
      };
      if (!author) {
        res.status(400).json({ error: "Author name is required." });
        return;
      }
      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        store: false,
        system_instruction:
          "You are a literature professor and quizmaster. For the requested author, generate: (1) a rich 450–700 word literary biography & significance overview, (2) 6–10 major books/works with concise 2-sentence plot/theme summaries, and (3) exactly 50 distinct, non-repetitive quiz questions & trivias covering biography, literary movements, characters, adaptations, awards, controversies, quotes, manuscripts, and academia-worthy facts.",
        input: `Author: ${author} | Country: ${country || "Unknown"} | Century: ${century || ""} | Language: ${language || ""}`,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              biography: { type: "string" },
              books: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    year: { type: "string" },
                    summary: { type: "string" },
                  },
                  required: ["title", "year", "summary"],
                },
              },
              questions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    question: { type: "string" },
                    answer: { type: "string" },
                    fact: { type: "string" },
                  },
                  required: ["title", "question", "answer", "fact"],
                },
              },
            },
            required: ["biography", "books", "questions"],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, {
        biography: "",
        books: [],
        questions: [],
      });
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err, "Author pack generation");
    }
  });

  // 7. Universal Deep Topic Pack (50 trivias + 1200–1500 word write-up)
  // Covers Sports Stars, India Atlas states, Business/Pop Culture/Food & Name Theory, and all Trivia fields
  app.post("/api/ai/deep-topic-pack", async (req: Request, res: Response) => {
    try {
      const { subject, category, includeWriteup = true, triviaCount = 50, context = "" } = req.body as {
        subject?: string;
        category?: string;
        includeWriteup?: boolean;
        triviaCount?: number;
        context?: string;
      };
      if (!subject || !subject.trim()) {
        res.status(400).json({ error: "Subject is required." });
        return;
      }
      const targetCount = Math.min(Math.max(Number(triviaCount) || 50, 20), 50);
      const ai = getGeminiClient();

      const writeupPrompt = includeWriteup
        ? "Write an authoritative, detailed write-up of 1,000–1,500 words divided into 4–6 clear sections with headings and paragraphs (covering origins, etymology/name theory when relevant, history, landmark milestones, and quiz-critical highlights)."
        : "Include a brief 2-paragraph overview section.";

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        store: false,
        system_instruction: `You are an encyclopedic researcher and master quizzer. ${writeupPrompt} Also produce exactly ${targetCount} distinct, non-repetitive, lesser-known trivia items (each with a short title, rich factual trivia sentence, a quizzical question, and the exact answer). Ensure factual accuracy and rich detail.`,
        input: `Subject: ${subject.trim()}\nCategory: ${category || "General Knowledge"}\nExtra context: ${String(context || "").slice(0, 400)}`,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              nameTheory: { type: "string" },
              sections: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    heading: { type: "string" },
                    body: { type: "string" },
                  },
                  required: ["heading", "body"],
                },
              },
              trivias: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    fact: { type: "string" },
                    question: { type: "string" },
                    answer: { type: "string" },
                  },
                  required: ["title", "fact", "question", "answer"],
                },
              },
            },
            required: ["nameTheory", "sections", "trivias"],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, {
        nameTheory: "",
        sections: [],
        trivias: [],
      });
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err, "Deep topic generation");
    }
  });

  // 8. World Map Country Atlas Batch
  // mode="general" returns 50 distinct trivias per batch (batch 1 & 2 => 100 unique trivias)
  // mode="category" returns 20 distinct facts/trivias for one of the 10 allowlisted categories
  const ALLOWED_COUNTRY_CATEGORIES = new Set([
    "Films",
    "Literature",
    "Food",
    "Dress",
    "Fashion",
    "Culture",
    "Sports",
    "Geography",
    "Music",
    "Politics",
  ]);

  app.post("/api/ai/country-atlas-batch", async (req: Request, res: Response) => {
    try {
      const { country, mode, category, batch = 1, avoidTitles = [] } = req.body as {
        country?: string;
        mode?: "general" | "category";
        category?: string;
        batch?: number;
        avoidTitles?: string[];
      };

      const cleanCountry = typeof country === "string" ? country.trim().slice(0, 80) : "";
      if (cleanCountry.length < 2) {
        res.status(400).json({ error: "Please select a valid country." });
        return;
      }

      if (mode !== "general" && mode !== "category") {
        res.status(400).json({ error: "Invalid country atlas mode." });
        return;
      }

      const cleanCategory =
        typeof category === "string" && ALLOWED_COUNTRY_CATEGORIES.has(category.trim())
          ? category.trim()
          : "";

      if (mode === "category" && !cleanCategory) {
        res.status(400).json({ error: "Invalid category requested." });
        return;
      }

      const batchNum = batch === 2 ? 2 : 1;
      const count = mode === "general" ? 50 : 20;
      const avoidList = Array.isArray(avoidTitles)
        ? avoidTitles.slice(0, 80).map((t) => String(t).slice(0, 90))
        : [];

      const ai = getGeminiClient();

      const focusPrompt =
        mode === "general"
          ? batchNum === 1
            ? `Generate exactly 50 distinct, non-repetitive, quiz-worthy general trivias about ${cleanCountry} covering history, landmarks, inventions, science, language, economy, national symbols, UNESCO sites, wildlife, and heritage. Also provide a concise 2-sentence overview, capital city, and region/continent.`
            : `Generate a SECOND completely distinct set of exactly 50 lesser-known, non-repetitive quiz trivias about ${cleanCountry} (oddities, records, diaspora, historic treaties, architecture, folklore, maritime/space achievements, festivals, Nobel/global honours, firsts). Do NOT repeat any title from the avoid list.`
          : `Generate exactly 20 distinct, accurate, non-repetitive facts and quiz trivias specifically about ${cleanCategory} of ${cleanCountry}. Each item must genuinely focus on ${cleanCategory} in ${cleanCountry} (e.g., iconic works, traditions, history, pioneers, global impact, and lesser-known details).`;

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        store: false,
        system_instruction:
          "You are an encyclopedic geographer and master quizmaster. Always return strictly valid JSON matching the requested schema. Every trivia item must have a concise title, an informative 1–2 sentence fact, a crisp quizzical question, a direct answer, and an accurate Wikipedia article search query (wikiTopic). Ensure exact factual accuracy and zero duplicates.",
        input: `${focusPrompt}${avoidList.length ? `\n\nAvoid overlapping these titles:\n${avoidList.join("; ")}` : ""}`,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              overview: { type: "string" },
              capital: { type: "string" },
              region: { type: "string" },
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    fact: { type: "string" },
                    question: { type: "string" },
                    answer: { type: "string" },
                    wikiTopic: { type: "string" },
                  },
                  required: ["title", "fact", "question", "answer", "wikiTopic"],
                },
              },
            },
            required: ["items"],
          },
        },
      });

      const parsed = safeJsonParse<{
        overview?: string;
        capital?: string;
        region?: string;
        items?: Array<Record<string, string>>;
      }>(interaction.output_text, { items: [] });

      res.json({
        overview: typeof parsed.overview === "string" ? parsed.overview : "",
        capital: typeof parsed.capital === "string" ? parsed.capital : "",
        region: typeof parsed.region === "string" ? parsed.region : "",
        items: Array.isArray(parsed.items) ? parsed.items.slice(0, count) : [],
      });
    } catch (err) {
      handleAiError(res, err, "Country atlas generation");
    }
  });

  // 9. Mythology God Dossier (~1,000-word write-up + powers + 25 trivias)
  const ALLOWED_MYTH_TRADITIONS = new Set(["Greek", "Roman", "Egyptian", "Indian"]);

  app.post("/api/ai/mythology-dossier", async (req: Request, res: Response) => {
    try {
      const { name, tradition, title, powers = [], context = "" } = req.body as {
        name?: string;
        tradition?: string;
        title?: string;
        powers?: string[];
        context?: string;
      };

      const cleanName = typeof name === "string" ? name.trim().slice(0, 80) : "";
      const cleanTradition =
        typeof tradition === "string" && ALLOWED_MYTH_TRADITIONS.has(tradition.trim())
          ? tradition.trim()
          : "";

      if (cleanName.length < 2 || !cleanTradition) {
        res.status(400).json({ error: "Please select a valid deity and mythology tradition." });
        return;
      }

      const powerList = Array.isArray(powers)
        ? powers.slice(0, 12).map((p) => String(p).slice(0, 60)).join(", ")
        : "";
      const cleanTitle = typeof title === "string" ? title.trim().slice(0, 120) : "";
      const cleanContext = typeof context === "string" ? context.trim().slice(0, 400) : "";

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        store: false,
        system_instruction:
          "You are a classical mythologist and encyclopedic quizmaster. For the requested deity, write a rich, authoritative, ~1,000-word essay (target 900–1,150 words) divided into 5 clearly titled sections covering: (1) Origin, Lineage & Etymology, (2) Powers, Domains & Sacred Symbols, (3) Major Myths & Defining Episodes, (4) Worship, Temples & Ritual Traditions, and (5) Cultural, Literary & Modern Legacy. Also provide a crisp 2-sentence powersSummary, an accurate wordCountEstimate, and 25 distinct, non-repetitive, quiz-worthy trivias around the deity (each with title, question, exact answer, and factual explanation).",
        input: `Deity: ${cleanName}\nTradition: ${cleanTradition} Mythology\nEpithet/Title: ${cleanTitle}\nKnown Powers: ${powerList}\nNotes: ${cleanContext}`,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              wordCountEstimate: { type: "integer" },
              powersSummary: { type: "string" },
              sections: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    heading: { type: "string" },
                    body: { type: "string" },
                  },
                  required: ["heading", "body"],
                },
              },
              trivias: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    question: { type: "string" },
                    answer: { type: "string" },
                    fact: { type: "string" },
                  },
                  required: ["title", "question", "answer", "fact"],
                },
              },
            },
            required: ["wordCountEstimate", "powersSummary", "sections", "trivias"],
          },
        },
      });

      const parsed = safeJsonParse<{
        wordCountEstimate?: number;
        powersSummary?: string;
        sections?: Array<{ heading: string; body: string }>;
        trivias?: Array<{ title: string; question: string; answer: string; fact: string }>;
      }>(interaction.output_text, {
        wordCountEstimate: 0,
        powersSummary: "",
        sections: [],
        trivias: [],
      });

      res.json({
        wordCountEstimate: Number(parsed.wordCountEstimate) || 0,
        powersSummary: typeof parsed.powersSummary === "string" ? parsed.powersSummary : "",
        sections: Array.isArray(parsed.sections) ? parsed.sections : [],
        trivias: Array.isArray(parsed.trivias) ? parsed.trivias : [],
      });
    } catch (err) {
      handleAiError(res, err, "Mythology dossier generation");
    }
  });

  // 10. Topic / Year Daily 10-Question Generator
  app.post("/api/ai/topic-daily-quiz", async (req: Request, res: Response) => {
    try {
      const { query, date, setNumber = 1, avoidQuestions = [] } = req.body as {
        query?: string;
        date?: string;
        setNumber?: number;
        avoidQuestions?: string[];
      };

      const cleanQuery = typeof query === "string" ? query.trim().slice(0, 120) : "";
      if (cleanQuery.length < 2) {
        res.status(400).json({ error: "Please enter a topic or year (e.g., 1969, Greek Myths, Chess)." });
        return;
      }

      const cleanDate =
        typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
          ? date
          : new Date().toISOString().slice(0, 10);
      const cleanSet = Math.min(Math.max(Number(setNumber) || 1, 1), 99);
      const avoidList = Array.isArray(avoidQuestions)
        ? avoidQuestions.slice(0, 120).map((q) => String(q).slice(0, 140))
        : [];

      const isYearLike = /^\d{3,4}(\s*(bce|bc|ce|ad|s))?$/i.test(cleanQuery);
      const scopeHint = isYearLike
        ? `The user entered a year/era ("${cleanQuery}"). Frame 10 diverse, globally rich quiz questions covering landmark historical events, births/deaths, discoveries, literature, cinema, sports, music, and politics from ${cleanQuery}.`
        : `The user entered the topic "${cleanQuery}". Frame 10 sharp, accurate, varied quiz questions ranging from foundational milestones to surprising lesser-known facts about "${cleanQuery}".`;

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        store: false,
        system_instruction:
          "You are a master quizmaster writing a fresh daily set of exactly 10 trivia questions. Make every question crisp, engaging, unambiguous, and self-contained (do NOT give away the answer inside the question). Vary difficulty and angles. Never repeat any question or answer from the avoid list. Return strictly valid JSON with exactly 10 items.",
        input: `Daily Quiz Date: ${cleanDate} (Set #${cleanSet})\n${scopeHint}${avoidList.length ? `\n\nDo NOT repeat these previously asked questions or answers:\n${avoidList.join("\n")}` : ""}`,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              questions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    question: { type: "string" },
                    answer: { type: "string" },
                    explanation: { type: "string" },
                    category: { type: "string" },
                    wikiTopic: { type: "string" },
                  },
                  required: ["title", "question", "answer", "explanation", "category", "wikiTopic"],
                },
              },
            },
            required: ["questions"],
          },
        },
      });

      const parsed = safeJsonParse<{
        questions?: Array<{
          title: string;
          question: string;
          answer: string;
          explanation: string;
          category: string;
          wikiTopic: string;
        }>;
      }>(interaction.output_text, { questions: [] });

      res.json({
        query: cleanQuery,
        date: cleanDate,
        setNumber: cleanSet,
        questions: Array.isArray(parsed.questions) ? parsed.questions.slice(0, 10) : [],
      });
    } catch (err) {
      handleAiError(res, err, "Topic daily quiz generation");
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`QuizPulse server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
