export type MainView =
  | "home"
  | "worldmap"
  | "news"
  | "trove"
  | "worldcups"
  | "leagues"
  | "sports"
  | "india"
  | "culture"
  | "lit"
  | "notes"
  | "quiz"
  | "trivia"
  | "games"
  | "memoriam"
  | "films"
  | "music"
  | "mythology"
  | "topicquiz";

export interface UserProfile {
  name: string;
  email: string;
  favoriteTopic: string;
  joinedAt: string;
}

export interface DailyReadLogEntry {
  title: string;
  url: string;
  source: string;
  readAt: string;
}

export interface DailyReadState {
  date: string;
  urls: string[];
  entries: DailyReadLogEntry[];
}

export interface TreasureTroveItem {
  id: string;
  question: string;
  answer: string;
  topic: string;
  explanation: string;
  wikiUrl: string;
  extendedUrl: string;
  sourceLabel: string;
  sourceUrl?: string;
  slideRef?: string;
  createdAt: string;
}

export interface NewsItem {
  title: string;
  url: string;
  summary: string;
  source_name: string;
  source_hint?: string;
  published_at: string;
  image_url: string | null;
  categories: string[];
}

export interface MemoriamItem {
  title: string;
  meta_date?: string;
  url: string;
  summary: string;
  source_name: string;
  source_hint?: string;
  published_at: string;
  categories: string[];
}

export type GameTier = "GOTY" | "AAA" | "Classic";

export interface GameItem {
  tier: GameTier;
  era: string;
  year: number;
  title: string;
  studio: string;
  trivia: string;
  url?: string;
}

export interface TriviaItem {
  topic: string;
  sub?: string;
  title: string;
  trivia: string;
  url?: string;
  sourceTag?: string;
}

export interface FilmItem {
  industry: "hollywood" | "bollywood";
  decade: string;
  year: number;
  title: string;
  director: string;
  trivia: string;
}

export interface MusicItem {
  decade: string;
  title: string;
  region: string;
  trivia: string;
}

export interface WriterItem {
  country: string;
  author: string;
  english: boolean;
  century: string;
  language: string;
  works: string;
  trivia: string;
  isBengali?: boolean;
}

export interface SahityaItem {
  year: number;
  author: string;
  book: string;
  trivia: string;
}

export interface JnanpithItem {
  badge: string;
  winner: string;
  work: string;
  trivia: string;
}

export interface TheatreItem {
  year: string;
  play: string;
  trivia: string;
}

export interface WikiNoteSection {
  title: string;
  url: string;
  text: string;
}

export interface StudyNote {
  topic: string;
  sections: WikiNoteSection[];
  matchingTrivias: TriviaItem[];
  wordCount: number;
}

export interface SavedBankItem {
  key: string;
  title: string;
  section: string;
  detail: string;
  url?: string;
}

export interface QuizQuestion {
  group: string;
  prompt: string;
  answer: string;
  info: string;
  options: string[];
  correctIdx: number;
}

export interface QuizSession {
  topic: string;
  index: number;
  questions: QuizQuestion[];
  answeredCurrent: boolean;
  chosenIdx: number | null;
}

export interface DailyQuizState {
  date: string;
  played: number;
  correct: number;
}

export interface RssSource {
  name: string;
  url: string;
  hint?: string;
}

export interface StatusMessage {
  text: string;
  type: "info" | "error";
}

export interface WorldCupEntry {
  id: string;
  sport: "Cricket ODI" | "Cricket T20" | "Football FIFA";
  year: number;
  name: string;
  host: string;
  winner: string;
  runnerUp: string;
  overview: string;
}

export interface WorldCupDossier {
  summaryPoints: Array<{ heading: string; bullets: string[] }>;
  wordCountEstimate: number;
  trivias: Array<{ title: string; fact: string; question: string; answer: string }>;
}

export interface EuropeanClubEntry {
  id: string;
  name: string;
  league: "Bundesliga" | "La Liga" | "Ligue 1" | "Premier League" | "Serie A";
  country: string;
  flag: string;
  founded: number;
  colors: string;
  city: string;
  nickname: string;
  stadium: string;
  nameOrigin: string;
  summary: string;
}

export interface ClubDossier {
  nameOrigin: string;
  flagSymbolism: string;
  historySections: Array<{ heading: string; body: string }>;
  trivias: Array<{ title: string; fact: string; question: string; answer: string }>;
}

export interface SportsPlayerEntry {
  name: string;
  sport: "Chess" | "Cricket" | "Football";
  country: string;
  era: string;
  summary: string;
}

export interface AuthorPackData {
  biography: string;
  books: Array<{ title: string; year: string; summary: string }>;
  questions: Array<{ title: string; question: string; answer: string; fact: string }>;
}

export interface DeepTopicPackData {
  nameTheory: string;
  sections: Array<{ heading: string; body: string }>;
  trivias: Array<{ title: string; fact: string; question: string; answer: string }>;
}

export interface IndiaStateEntry {
  state: string;
  region: string;
  giItems: string[];
  temples: string[];
  tourism: string[];
  science: string[];
  politics: string[];
  historicalSites: string[];
}

export interface CultureFoodEntry {
  id: string;
  category: "Business & Brands" | "Pop Culture" | "Regional Food";
  region: string;
  name: string;
  nameTheory: string;
  overview: string;
}

export const COUNTRY_CATEGORIES = [
  "Culture",
  "Dress",
  "Fashion",
  "Films",
  "Food",
  "Geography",
  "Literature",
  "Music",
  "Politics",
  "Sports",
] as const;

export type CountryCategory = (typeof COUNTRY_CATEGORIES)[number];

export interface CountryTriviaItem {
  title: string;
  fact: string;
  question: string;
  answer: string;
  wikiTopic: string;
}

export interface CountryAtlasData {
  country: string;
  overview?: string;
  capital?: string;
  region?: string;
  generalTrivias: CountryTriviaItem[];
  categories: Partial<Record<CountryCategory, CountryTriviaItem[]>>;
  updatedAt: string;
}

export type MythologyTradition = "Greek" | "Roman" | "Egyptian" | "Indian";

export const MYTHOLOGY_TRADITIONS: readonly MythologyTradition[] = [
  "Greek",
  "Roman",
  "Egyptian",
  "Indian",
] as const;

export interface MythologyGodEntry {
  id: string;
  tradition: MythologyTradition;
  name: string;
  title: string;
  powers: string[];
  symbols: string[];
  kin?: string;
  overview: string;
}

export interface MythologyDossier {
  wordCountEstimate: number;
  powersSummary: string;
  sections: Array<{ heading: string; body: string }>;
  trivias: Array<{ title: string; question: string; answer: string; fact: string }>;
}

export interface TopicQuestionItem {
  title: string;
  question: string;
  answer: string;
  explanation: string;
  category: string;
  wikiTopic: string;
}

export interface TopicDailySet {
  id: string;
  query: string;
  date: string;
  setNumber: number;
  questions: TopicQuestionItem[];
  createdAt: string;
}

