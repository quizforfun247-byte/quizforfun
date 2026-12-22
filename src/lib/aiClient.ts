import type {
  AuthorPackData,
  ClubDossier,
  DeepTopicPackData,
  MythologyDossier,
  MythologyTradition,
  NewsItem,
  TopicQuestionItem,
  WorldCupDossier,
} from "../types/quizpulse";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status}).`);
  }
  return data;
}

export interface FramedQuestionRaw {
  question: string;
  answer: string;
  topic: string;
  explanation: string;
  wikiTopic: string;
  slideRef?: string;
  sourceUrl?: string;
}

export async function analyzePptDeck(payload: {
  fileName: string;
  slidesText: string;
  existingTitles: string[];
}): Promise<{ items: FramedQuestionRaw[] }> {
  return postJson("/api/ai/analyze-ppt", payload);
}

export async function frameWebsiteUrl(payload: {
  url: string;
  existingTitles: string[];
}): Promise<{ articleTitle: string; sourceUrl: string; items: FramedQuestionRaw[] }> {
  return postJson("/api/ai/frame-url", payload);
}

export async function frameNewsArticles(
  articles: NewsItem[]
): Promise<{ items: FramedQuestionRaw[] }> {
  return postJson("/api/ai/frame-news", {
    articles: articles.slice(0, 10).map((a) => ({
      title: a.title,
      summary: a.summary,
      url: a.url,
      categories: a.categories,
    })),
  });
}

export async function generateWorldCupDossier(payload: {
  name: string;
  sport: string;
  year: number;
}): Promise<WorldCupDossier> {
  return postJson("/api/ai/worldcup-dossier", payload);
}

export async function generateClubDossier(payload: {
  clubName: string;
  league: string;
  country: string;
}): Promise<ClubDossier> {
  return postJson("/api/ai/club-dossier", payload);
}

export async function generateAuthorPack(payload: {
  author: string;
  country: string;
  century: string;
  language: string;
}): Promise<AuthorPackData> {
  return postJson("/api/ai/author-pack", payload);
}

export async function generateDeepTopicPack(payload: {
  subject: string;
  category: string;
  includeWriteup?: boolean;
  triviaCount?: number;
  context?: string;
}): Promise<DeepTopicPackData> {
  return postJson("/api/ai/deep-topic-pack", payload);
}

export async function generateCountryAtlasBatch(payload: {
  country: string;
  mode: "general" | "category";
  category?: string;
  batch?: 1 | 2;
  avoidTitles?: string[];
}): Promise<{
  overview?: string;
  capital?: string;
  region?: string;
  items: Array<{
    title: string;
    fact: string;
    question: string;
    answer: string;
    wikiTopic: string;
  }>;
}> {
  return postJson("/api/ai/country-atlas-batch", payload);
}

export async function generateMythologyDossier(payload: {
  name: string;
  tradition: MythologyTradition;
  title: string;
  powers: string[];
  context?: string;
}): Promise<MythologyDossier> {
  return postJson("/api/ai/mythology-dossier", payload);
}

export async function generateTopicDailyQuiz(payload: {
  query: string;
  date: string;
  setNumber: number;
  avoidQuestions?: string[];
}): Promise<{
  query: string;
  date: string;
  setNumber: number;
  questions: TopicQuestionItem[];
}> {
  return postJson("/api/ai/topic-daily-quiz", payload);
}
