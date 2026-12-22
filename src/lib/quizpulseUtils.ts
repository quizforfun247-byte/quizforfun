import {
  BENGALI_THEATRE,
  JNANPITH_TRIVIA,
  MUSIC_CATALOG,
  SAHITYA_BENGALI,
  SEED_FILMS_RAW,
  SEED_GAMES,
  SEED_TRIVIA,
  STORAGE_KEYS,
  VERIFIED_2026_DEATHS,
} from "../data/seedData";
import type {
  DailyQuizState,
  DailyReadState,
  FilmItem,
  GameItem,
  MemoriamItem,
  NewsItem,
  QuizQuestion,
  RssSource,
  SavedBankItem,
  TreasureTroveItem,
  TriviaItem,
  WikiNoteSection,
} from "../types/quizpulse";

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function wikiUrlFor(title: string, extra = ""): string {
  const clean = String(title || "")
    .replace(/\s*\(\d{4}[^)]*\)/g, "")
    .replace(/[†'"]/g, "")
    .trim();
  const q = clean || extra;
  return `https://en.wikipedia.org/wiki/Special:Search?go=Go&search=${encodeURIComponent(q)}`;
}

export function extendedUrlFor(title: string, topic = ""): string {
  const clean = String(title || "")
    .replace(/\s*\(\d{4}[^)]*\)/g, "")
    .replace(/[†]/g, "")
    .trim();
  return `https://www.google.com/search?q=${encodeURIComponent(
    clean + (topic ? " " + topic : "") + " detailed article history trivia"
  )}`;
}

export function stripHtml(raw: string): string {
  if (!raw) return "";
  const doc = new DOMParser().parseFromString(raw, "text/html");
  return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
}

export function safeIsoDate(raw: string): string {
  if (!raw) return new Date().toISOString();
  try {
    const norm = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw.trim())
      ? raw.trim().replace(" ", "T") + "Z"
      : raw;
    const d = new Date(norm);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  } catch {
    return new Date().toISOString();
  }
}

const KEYWORD_WEIGHTS: Record<string, Record<string, number>> = {
  Bengal: {
    "west bengal": 5,
    kolkata: 4.5,
    calcutta: 4.5,
    bengal: 4,
    bengali: 4,
    sundarbans: 4,
    darjeeling: 3.5,
    tagore: 3.5,
    "satyajit ray": 4,
    "durga puja": 4,
    "mohun bagan": 4.5,
    "east bengal": 4.5,
  },
  India: {
    india: 3.5,
    indian: 3,
    bharat: 3.5,
    "new delhi": 3.5,
    mumbai: 3,
    chennai: 3,
    isro: 3.5,
    rbi: 3,
    bcci: 3.5,
  },
  Politics: {
    politics: 4,
    election: 4,
    parliament: 4,
    "lok sabha": 4.5,
    "rajya sabha": 4.5,
    constitution: 4,
    "supreme court": 3.5,
    "prime minister": 3.5,
    minister: 3,
    diplomacy: 3.5,
    geopolitics: 4,
  },
  Music: {
    music: 4.5,
    musician: 4,
    song: 3,
    album: 3.5,
    symphony: 4.5,
    jazz: 4,
    carnatic: 4.5,
    hindustani: 4,
    raga: 4.5,
    sitar: 4.5,
    grammy: 4,
    singer: 4,
  },
  Geography: {
    geography: 4.5,
    river: 3,
    delta: 3.5,
    mountain: 3.5,
    volcano: 4,
    glacier: 4,
    island: 3,
    archipelago: 4.5,
    unesco: 3,
    "national park": 3,
  },
  History: {
    history: 4,
    ancient: 3.5,
    medieval: 4,
    archaeology: 4.5,
    excavation: 4,
    dynasty: 4,
    empire: 3.5,
    treaty: 3,
    battle: 3.5,
    century: 2.5,
    literature: 3,
  },
  Sport: {
    sport: 4.5,
    sports: 4.5,
    cricket: 4.5,
    cricketer: 4.5,
    "test match": 4.5,
    ipl: 4.5,
    bcci: 4.5,
    football: 4.5,
    fifa: 4.5,
    olympic: 4.5,
    olympics: 4.5,
    "asian games": 4.5,
    chess: 4.5,
    shooting: 4,
    billiards: 4.5,
    "world cup": 4,
  },
};

const COMPILED_RULES: Record<string, Array<{ regex: RegExp; weight: number }>> = {};
for (const [cat, dict] of Object.entries(KEYWORD_WEIGHTS)) {
  COMPILED_RULES[cat] = Object.entries(dict).map(([kw, weight]) => ({
    regex: new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"),
    weight,
  }));
}

export function classify(title: string, summary: string, hint = ""): string[] {
  const scores: Record<string, number> = {
    Bengal: 0,
    Geography: 0,
    History: 0,
    India: 0,
    Music: 0,
    Politics: 0,
    Sport: 0,
  };
  for (const [cat, rules] of Object.entries(COMPILED_RULES)) {
    for (const { regex, weight } of rules) {
      const titleHits = (title.match(regex) || []).length;
      const summaryHits = Math.min((summary.match(regex) || []).length, 3);
      scores[cat] += titleHits * weight * 2.5 + summaryHits * weight;
    }
  }
  if (hint && scores[hint] !== undefined) scores[hint] += 2.5;
  const ranked = Object.entries(scores)
    .filter(([, s]) => s >= 2.5)
    .sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return ["General"];
  const top = ranked[0][1];
  return ranked.filter(([, s]) => s >= Math.max(2.5, top * 0.3)).map(([c]) => c);
}

export function sortGamesList(games: GameItem[]): GameItem[] {
  const rank: Record<string, number> = { GOTY: 1, AAA: 2, Classic: 3 };
  return [...games].sort(
    (a, b) => (rank[a.tier] || 4) - (rank[b.tier] || 4) || b.year - a.year
  );
}

export function loadAndSeedInitialData(): {
  news: NewsItem[];
  memoriam: MemoriamItem[];
  games: GameItem[];
  trivia: TriviaItem[];
  films: FilmItem[];
} {
  const news = loadJson<NewsItem[]>(STORAGE_KEYS.NEWS, []);

  const films = [...loadJson<FilmItem[]>(STORAGE_KEYS.FILMS, [])];
  const filmSeen = new Set(films.map((f) => `${f.industry}::${f.title}::${f.year}`));
  for (const [ind, dec, yr, title, dir, trivia] of SEED_FILMS_RAW) {
    const industry = ind === "h" ? "hollywood" : "bollywood";
    const key = `${industry}::${title}::${yr}`;
    if (!filmSeen.has(key)) {
      filmSeen.add(key);
      films.push({ industry, decade: dec, year: yr, title, director: dir, trivia });
    }
  }
  saveJson(STORAGE_KEYS.FILMS, films);

  let games = [...loadJson<GameItem[]>(STORAGE_KEYS.GAMES, [])];
  const gameSeen = new Set(games.map((g) => g.title.toLowerCase()));
  for (const g of SEED_GAMES) {
    if (!gameSeen.has(g.title.toLowerCase())) {
      gameSeen.add(g.title.toLowerCase());
      games.push(g);
    }
  }
  games = sortGamesList(games);
  saveJson(STORAGE_KEYS.GAMES, games);

  const trivia = [...loadJson<TriviaItem[]>(STORAGE_KEYS.TRIVIA, [])];
  const trivSeen = new Set(trivia.map((t) => `${t.topic}::${t.title}`));
  for (const t of SEED_TRIVIA) {
    const key = `${t.topic}::${t.title}`;
    if (!trivSeen.has(key)) {
      trivSeen.add(key);
      trivia.push(t);
    }
  }
  saveJson(STORAGE_KEYS.TRIVIA, trivia);

  const memoriam = [...loadJson<MemoriamItem[]>(STORAGE_KEYS.MEM, [])];
  const memSeen = new Set(memoriam.map((m) => m.url));
  for (const d of VERIFIED_2026_DEATHS) {
    if (!memSeen.has(d.url)) {
      memSeen.add(d.url);
      memoriam.push({
        ...d,
        categories: classify(d.title, d.summary, d.source_hint || ""),
      });
    }
  }
  saveJson(STORAGE_KEYS.MEM, memoriam);

  return { news, memoriam, games, trivia, films };
}

export interface RawFetchedItem {
  title: string;
  url: string;
  summary: string;
  source_name?: string;
  source_hint?: string;
  published_at?: string;
  image_url?: string | null;
}

export async function fetchRss(source: RssSource): Promise<RawFetchedItem[]> {
  try {
    const res = await fetch(
      `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(source.url)}`
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (data.status !== "ok" || !Array.isArray(data.items)) return [];
    return data.items
      .slice(0, 8)
      .map((item: Record<string, string>) => ({
        title: stripHtml(item.title || ""),
        url: (item.link || "").trim(),
        summary:
          stripHtml(item.description || item.content || "").slice(0, 900) ||
          stripHtml(item.title || ""),
        source_name: source.name,
        source_hint: source.hint || "",
        published_at: safeIsoDate(item.pubDate || ""),
        image_url: item.thumbnail || null,
      }))
      .filter((a: RawFetchedItem) => Boolean(a.title && a.url));
  } catch {
    return [];
  }
}

export async function fetchRssBatched(
  sources: RssSource[],
  batchSize = 4
): Promise<RawFetchedItem[]> {
  const all: RawFetchedItem[] = [];
  for (let i = 0; i < sources.length; i += batchSize) {
    const chunk = sources.slice(i, i + batchSize);
    const res = await Promise.allSettled(chunk.map(fetchRss));
    for (const r of res) {
      if (r.status === "fulfilled") all.push(...r.value);
    }
    if (i + batchSize < sources.length) {
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  return all;
}

interface WikiPage {
  title?: string;
  fullurl?: string;
  extract?: string;
}

export async function fetchWikiSearch(
  query: string,
  limit = 10,
  offset = 0
): Promise<Array<{ title: string; url: string; summary: string }>> {
  const p = new URLSearchParams({
    action: "query",
    origin: "*",
    format: "json",
    generator: "search",
    gsrsearch: query,
    gsrlimit: String(limit),
    gsroffset: String(offset),
    prop: "extracts|info",
    exintro: "1",
    explaintext: "1",
    exsentences: "5",
    inprop: "url",
  });
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${p.toString()}`);
  if (!res.ok) return [];
  const data = await res.json();
  const pages: WikiPage[] = Object.values(data?.query?.pages || {});
  return pages
    .map((pg) => ({
      title: pg.title || "",
      url: pg.fullurl || "",
      summary: stripHtml(pg.extract || "").slice(0, 900),
    }))
    .filter((x) => Boolean(x.title && x.url && x.summary.length > 60));
}

export async function fetchWikiCategory(
  catTitle: string,
  limit = 15
): Promise<Array<{ title: string; url: string; summary: string }>> {
  const p = new URLSearchParams({
    action: "query",
    origin: "*",
    format: "json",
    generator: "categorymembers",
    gcmtitle: catTitle,
    gcmnamespace: "0",
    gcmlimit: String(limit),
    gcmsort: "timestamp",
    gcmdir: "desc",
    prop: "extracts|info",
    exintro: "1",
    explaintext: "1",
    exsentences: "4",
    inprop: "url",
  });
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${p.toString()}`);
  if (!res.ok) return [];
  const data = await res.json();
  const pages: WikiPage[] = Object.values(data?.query?.pages || {});
  return pages
    .map((pg) => ({
      title: pg.title || "",
      url: pg.fullurl || "",
      summary: stripHtml(pg.extract || "").slice(0, 800),
    }))
    .filter((x) => Boolean(x.title && x.url && x.summary.length > 40));
}

export async function fetchWikiLongNote(
  titleQuery: string
): Promise<WikiNoteSection | null> {
  const searchRes = await fetchWikiSearch(titleQuery, 1, 0);
  const exactTitle = searchRes.length ? searchRes[0].title : titleQuery;
  const p = new URLSearchParams({
    action: "query",
    origin: "*",
    format: "json",
    redirects: "1",
    titles: exactTitle,
    prop: "extracts|info",
    explaintext: "1",
    exchars: "6500",
    inprop: "url",
  });
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${p.toString()}`);
  if (!res.ok) return null;
  const data = await res.json();
  const pages: WikiPage[] = Object.values(data?.query?.pages || {});
  if (!pages.length || !pages[0].extract) return null;
  return {
    title: pages[0].title || exactTitle,
    url: pages[0].fullurl || wikiUrlFor(exactTitle),
    text: pages[0].extract,
  };
}

export interface ParsedNoteBlock {
  type: "h3" | "h4" | "p";
  text: string;
}

export function parseWikiNoteBlocks(rawText: string): ParsedNoteBlock[] {
  const lines = (rawText || "").split("\n");
  const blocks: ParsedNoteBlock[] = [];
  for (const line of lines) {
    const tr = line.trim();
    if (!tr) continue;
    const h3 = tr.match(/^===\s*(.+?)\s*===$/);
    const h2 = tr.match(/^==\s*(.+?)\s*==$/);
    if (h3) blocks.push({ type: "h4", text: h3[1] });
    else if (h2) blocks.push({ type: "h3", text: h2[1] });
    else blocks.push({ type: "p", text: tr });
  }
  return blocks;
}

export function maskAnswerInPrompt(text: string, answer: string): string {
  if (!text || !answer) return text;
  const cleanAns = answer.replace(/\s*\([^)]*\)/g, "").trim();
  if (cleanAns.length < 3) return text;
  const escaped = cleanAns.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(escaped, "gi"), "________");
}

export function buildGroupedQuestions(
  selectedTopic: string,
  data: {
    filmItems: FilmItem[];
    gameItems: GameItem[];
    memItems: MemoriamItem[];
    triviaItems: TriviaItem[];
  }
): QuizQuestion[] {
  const itemsByGroup: Record<
    string,
    Array<{ group: string; prompt: string; answer: string; info: string }>
  > = {};

  const pushQ = (group: string, prompt: string, answer: string, info: string) => {
    if (!itemsByGroup[group]) itemsByGroup[group] = [];
    itemsByGroup[group].push({
      group,
      prompt: maskAnswerInPrompt(prompt, answer),
      answer,
      info,
    });
  };

  const want = (name: string) =>
    selectedTopic === "Mixed All Topics" || selectedTopic === name;

  if (want("Hollywood")) {
    for (const f of data.filmItems.filter((x) => x.industry === "hollywood")) {
      pushQ(
        "Hollywood",
        `[Hollywood · ${f.decade}] Dir: ${f.director} (${f.year}): ${f.trivia}`,
        f.title,
        `${f.title} (${f.year}) — ${f.trivia}`
      );
    }
  }
  if (want("Bollywood")) {
    for (const f of data.filmItems.filter((x) => x.industry === "bollywood")) {
      pushQ(
        "Bollywood",
        `[Bollywood · ${f.decade}] Dir: ${f.director} (${f.year}): ${f.trivia}`,
        f.title,
        `${f.title} (${f.year}) — ${f.trivia}`
      );
    }
  }
  if (want("Video Games (GOTY & AAA)")) {
    for (const g of data.gameItems) {
      pushQ(
        "Video Games",
        `[${g.tier} · ${g.year}] ${g.studio}: ${g.trivia}`,
        g.title,
        `${g.title} (${g.year}) — ${g.trivia}`
      );
    }
  }
  if (want("Music & Bands")) {
    for (const m of MUSIC_CATALOG) {
      pushQ(
        "Music & Bands",
        `[${m.decade} · ${m.region}] ${m.trivia}`,
        m.title,
        `${m.title} (${m.decade})`
      );
    }
  }
  if (want("Sahitya Akademi & Jnanpith")) {
    for (const s of SAHITYA_BENGALI) {
      pushQ(
        "Sahitya Akademi",
        `Won the ${s.year} Sahitya Akademi Award for "${s.book}": ${s.trivia}`,
        s.author,
        `${s.author} (${s.year}) — ${s.book}`
      );
    }
    for (const j of JNANPITH_TRIVIA) {
      pushQ(
        "Jnanpith",
        `Jnanpith Laureate (${j.badge} · ${j.work}): ${j.trivia}`,
        j.winner,
        `${j.winner} — ${j.work}`
      );
    }
  }
  if (want("Bengali Theatre")) {
    for (const t of BENGALI_THEATRE) {
      pushQ(
        "Bengali Theatre",
        `[Bengali Stage · ${t.year}] ${t.trivia}`,
        t.play,
        `${t.play} (${t.year})`
      );
    }
  }
  if (want("Died in 2026")) {
    for (const d of data.memItems) {
      pushQ("Died in 2026", `[In Memoriam 2026] ${d.summary}`, d.title, d.summary);
    }
  }

  for (const t of data.triviaItems) {
    if (selectedTopic === "Mixed All Topics" || selectedTopic === t.topic) {
      pushQ(
        `Trivia:${t.topic}`,
        `[${t.topic}${t.sub ? " · " + t.sub : ""}] ${t.trivia}`,
        t.title,
        `${t.title}: ${t.trivia}`
      );
    }
  }

  const ready: QuizQuestion[] = [];
  for (const arr of Object.values(itemsByGroup)) {
    for (const item of arr) {
      const distractors = [...new Set(arr.map((x) => x.answer).filter((a) => a !== item.answer))]
        .sort(() => 0.5 - Math.random())
        .slice(0, 3);
      if (distractors.length < 3) continue;
      const options = [item.answer, ...distractors].sort(() => 0.5 - Math.random());
      ready.push({
        ...item,
        options,
        correctIdx: options.indexOf(item.answer),
      });
    }
  }
  return ready;
}

export function getDailyQuizState(): DailyQuizState {
  const today = getTodayStr();
  const st = loadJson<DailyQuizState>(STORAGE_KEYS.DAILY_QUIZ, {
    date: today,
    played: 0,
    correct: 0,
  });
  return st.date === today ? st : { date: today, played: 0, correct: 0 };
}

export function safeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sortAlpha<T>(items: T[], selector: (item: T) => string): T[] {
  return [...items].sort((a, b) =>
    selector(a).localeCompare(selector(b), undefined, { sensitivity: "base" })
  );
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "which", "what", "when",
  "where", "who", "whom", "whose", "into", "about", "under", "over", "after",
  "before", "during", "between", "have", "been", "were", "their", "there", "name",
  "know", "known", "called", "first", "only", "also",
]);

function normalizeTokens(text: string): Set<string> {
  const cleaned = (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  return new Set(cleaned);
}

export function normalizeTextKey(text: string): string {
  return (text || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Checks if a candidate question/title overlaps with existing trivia or Treasure Trove entries.
 */
export function isNearDuplicate(
  candidateTitle: string,
  candidateDetail: string,
  existingTexts: Array<{ title: string; detail: string }>
): boolean {
  const cTitleKey = normalizeTextKey(candidateTitle);
  const cTokens = normalizeTokens(`${candidateTitle} ${candidateDetail}`);
  if (!cTitleKey && cTokens.size === 0) return true;

  for (const ex of existingTexts) {
    const eTitleKey = normalizeTextKey(ex.title);
    if (cTitleKey && eTitleKey && (cTitleKey === eTitleKey || (cTitleKey.length > 10 && eTitleKey.includes(cTitleKey)) || (eTitleKey.length > 10 && cTitleKey.includes(eTitleKey)))) {
      return true;
    }
    const eTokens = normalizeTokens(`${ex.title} ${ex.detail}`);
    if (cTokens.size >= 4 && eTokens.size >= 4) {
      let overlap = 0;
      for (const tok of cTokens) {
        if (eTokens.has(tok)) overlap += 1;
      }
      const union = cTokens.size + eTokens.size - overlap;
      if (union > 0 && overlap / union >= 0.72) {
        return true;
      }
    }
  }
  return false;
}

export function getDailyReadState(): DailyReadState {
  const today = getTodayStr();
  const st = loadJson<DailyReadState>(STORAGE_KEYS.DAILY_READS, {
    date: today,
    urls: [],
    entries: [],
  });
  return st.date === today ? st : { date: today, urls: [], entries: [] };
}

export function recordDailyRead(
  current: DailyReadState,
  article: { title: string; url: string; source_name: string }
): DailyReadState {
  const today = getTodayStr();
  const base: DailyReadState =
    current.date === today ? current : { date: today, urls: [], entries: [] };
  if (base.urls.includes(article.url)) {
    return base;
  }
  const next: DailyReadState = {
    date: today,
    urls: [article.url, ...base.urls],
    entries: [
      {
        title: article.title,
        url: article.url,
        source: article.source_name,
        readAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...base.entries,
    ].slice(0, 200),
  };
  saveJson(STORAGE_KEYS.DAILY_READS, next);
  return next;
}

export function exportSavedMarkdown(
  savedBank: SavedBankItem[],
  troveItems: TreasureTroveItem[] = []
): void {
  const lines = ["# QuizPulse — Saved Quiz Bank\n"];
  if (!savedBank.length) lines.push("_No saved items yet._\n");
  for (const x of savedBank) {
    lines.push(`## [${x.section}] ${x.title}\n${x.detail}`);
    if (x.url) lines.push(`- Link: ${x.url}`);
    lines.push("");
  }
  if (troveItems.length) {
    lines.push("---\n\n# Treasure Trove (PPT & Custom Article Questions)\n");
    for (const t of troveItems) {
      lines.push(`## [${t.topic}] ${t.question}`);
      lines.push(`- **Answer:** ${t.answer}`);
      if (t.explanation) lines.push(`- **Note:** ${t.explanation}`);
      if (t.wikiUrl) lines.push(`- **Wikipedia:** ${t.wikiUrl}`);
      if (t.extendedUrl) lines.push(`- **Extended Reading:** ${t.extendedUrl}`);
      lines.push("");
    }
  }
  const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "quizpulse-bank.md";
  a.click();
  URL.revokeObjectURL(url);
}

