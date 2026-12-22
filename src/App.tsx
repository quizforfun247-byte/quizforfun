import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, Download, Home, Newspaper, RefreshCw, User } from "lucide-react";
import { AuthModal } from "./components/AuthModal";
import { CultureFoodView } from "./components/CultureFoodView";
import { EuropeanLeaguesView } from "./components/EuropeanLeaguesView";
import { FilmsView } from "./components/FilmsView";
import { GamesView } from "./components/GamesView";
import { HomeView } from "./components/HomeView";
import { IndiaAtlasView } from "./components/IndiaAtlasView";
import { LitView } from "./components/LitView";
import { MemoriamView } from "./components/MemoriamView";
import { MusicView } from "./components/MusicView";
import { MythologyView } from "./components/MythologyView";
import { NewsView } from "./components/NewsView";
import { NotesView } from "./components/NotesView";
import { QuizView } from "./components/QuizView";
import { ReadTickerModal } from "./components/ReadTickerModal";
import { SportsStarsView } from "./components/SportsStarsView";
import { TopicQuizView } from "./components/TopicQuizView";
import { TreasureTroveView } from "./components/TreasureTroveView";
import { TriviaView } from "./components/TriviaView";
import { WorldCupsView } from "./components/WorldCupsView";
import { WorldMapView } from "./components/WorldMapView";
import { EUROPEAN_CLUBS_DATA } from "./data/europeanLeaguesData";
import { EXPANDED_WRITERS_CATALOG } from "./data/literatureExpandedData";
import { MYTHOLOGY_GODS_DATA } from "./data/mythologyData";
import {
  GAME_RSS,
  MEMORIAM_RSS,
  RSS_SOURCES,
  STORAGE_KEYS,
  TOPIC_NOTE_TITLES,
  TRIVIA_EXPAND_QUERIES,
} from "./data/seedData";
import {
  CULTURE_FOOD_DATA,
  INDIA_STATES_DATA,
  SPORTS_PLAYERS_DATA,
} from "./data/sportsAndAtlasData";
import { WORLD_CUPS_DATA } from "./data/worldCupsData";
import { frameNewsArticles, type FramedQuestionRaw } from "./lib/aiClient";
import {
  classify,
  exportSavedMarkdown,
  extendedUrlFor,
  fetchRssBatched,
  fetchWikiCategory,
  fetchWikiLongNote,
  fetchWikiSearch,
  getDailyQuizState,
  getDailyReadState,
  getTodayStr,
  isNearDuplicate,
  loadAndSeedInitialData,
  loadJson,
  recordDailyRead,
  saveJson,
  sortGamesList,
  wikiUrlFor,
} from "./lib/quizpulseUtils";
import type {
  AuthorPackData,
  ClubDossier,
  CountryAtlasData,
  DailyQuizState,
  DailyReadState,
  DeepTopicPackData,
  EuropeanClubEntry,
  FilmItem,
  GameItem,
  MainView,
  MemoriamItem,
  MythologyDossier,
  MythologyGodEntry,
  NewsItem,
  SavedBankItem,
  StatusMessage,
  StudyNote,
  TopicDailySet,
  TreasureTroveItem,
  TriviaItem,
  UserProfile,
  WorldCupDossier,
  WorldCupEntry,
  WriterItem,
} from "./types/quizpulse";

const ALL_SECTIONS: Array<{ id: MainView; label: string }> = [
  { id: "home", label: "Home" },
  { id: "culture", label: "Culture & Food" },
  { id: "quiz", label: "Daily 10-Q" },
  { id: "memoriam", label: "Died 2026" },
  { id: "leagues", label: "EU Leagues" },
  { id: "films", label: "Films" },
  { id: "games", label: "Games" },
  { id: "india", label: "India Atlas" },
  { id: "lit", label: "Lit & Theatre" },
  { id: "music", label: "Music" },
  { id: "mythology", label: "Mythology" },
  { id: "news", label: "News & Blogs" },
  { id: "notes", label: "Notes (500+)" },
  { id: "sports", label: "Sports Stars" },
  { id: "topicquiz", label: "Topic Questions" },
  { id: "trove", label: "Treasure Trove" },
  { id: "trivia", label: "Trivia Hub" },
  { id: "worldcups", label: "World Cups" },
  { id: "worldmap", label: "World Map" },
];

const PRIMARY_NAV: Array<{ id: MainView; label: string }> = [
  { id: "worldmap", label: "World Map" },
  { id: "news", label: "News" },
  { id: "trove", label: "Treasure Trove" },
  { id: "lit", label: "Literature" },
  { id: "trivia", label: "Trivia" },
];

export default function App() {
  const initialRef = useRef<ReturnType<typeof loadAndSeedInitialData> | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadAndSeedInitialData();
  }

  const [newsItems, setNewsItems] = useState<NewsItem[]>(initialRef.current.news);
  const [memItems, setMemItems] = useState<MemoriamItem[]>(initialRef.current.memoriam);
  const [gameItems, setGameItems] = useState<GameItem[]>(initialRef.current.games);
  const [triviaItems, setTriviaItems] = useState<TriviaItem[]>(initialRef.current.trivia);
  const [filmItems, setFilmItems] = useState<FilmItem[]>(initialRef.current.films);
  const [notesCache, setNotesCache] = useState<Record<string, StudyNote>>(() =>
    loadJson<Record<string, StudyNote>>(STORAGE_KEYS.NOTES, {})
  );
  const [savedBank, setSavedBank] = useState<SavedBankItem[]>(() =>
    loadJson<SavedBankItem[]>(STORAGE_KEYS.SAVED, [])
  );
  const [dailyQuizState, setDailyQuizState] = useState<DailyQuizState>(() =>
    getDailyQuizState()
  );

  // Expanded Feature States
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() =>
    loadJson<UserProfile | null>(STORAGE_KEYS.USER_PROFILE, null)
  );
  const [dailyReadState, setDailyReadState] = useState<DailyReadState>(() =>
    getDailyReadState()
  );
  const [troveItems, setTroveItems] = useState<TreasureTroveItem[]>(() =>
    loadJson<TreasureTroveItem[]>(STORAGE_KEYS.TREASURE_TROVE, [])
  );
  const [savedSites, setSavedSites] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.CUSTOM_SITES, [])
  );
  const [wcDossiers, setWcDossiers] = useState<Record<string, WorldCupDossier>>(() =>
    loadJson<Record<string, WorldCupDossier>>(STORAGE_KEYS.WC_DOSSIERS, {})
  );
  const [clubDossiers, setClubDossiers] = useState<Record<string, ClubDossier>>(() =>
    loadJson<Record<string, ClubDossier>>(STORAGE_KEYS.CLUB_DOSSIERS, {})
  );
  const [authorPacks, setAuthorPacks] = useState<Record<string, AuthorPackData>>(() =>
    loadJson<Record<string, AuthorPackData>>(STORAGE_KEYS.AUTHOR_PACKS, {})
  );
  const [deepPacks, setDeepPacks] = useState<Record<string, DeepTopicPackData>>(() =>
    loadJson<Record<string, DeepTopicPackData>>(STORAGE_KEYS.DEEP_PACKS, {})
  );
  const [countryAtlas, setCountryAtlas] = useState<Record<string, CountryAtlasData>>(() =>
    loadJson<Record<string, CountryAtlasData>>(STORAGE_KEYS.COUNTRY_ATLAS, {})
  );
  const [mythologyDossiers, setMythologyDossiers] = useState<Record<string, MythologyDossier>>(() =>
    loadJson<Record<string, MythologyDossier>>(STORAGE_KEYS.MYTHOLOGY_DOSSIERS, {})
  );
  const [topicQuizSets, setTopicQuizSets] = useState<TopicDailySet[]>(() =>
    loadJson<TopicDailySet[]>(STORAGE_KEYS.TOPIC_QUIZ_SETS, [])
  );

  const [currentView, setCurrentView] = useState<MainView>("home");
  const [savedOnly, setSavedOnly] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [readTickerOpen, setReadTickerOpen] = useState(false);
  const [syncText, setSyncText] = useState("Checking daily update...");
  const [isSyncing, setIsSyncing] = useState(false);
  const [isRefreshingNews, setIsRefreshingNews] = useState(false);
  const [status, setStatus] = useState<StatusMessage | null>(null);

  const [activeNote, setActiveNote] = useState<StudyNote | null>(null);
  const [isLoadingNote, setIsLoadingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  const bannerTimer = useRef<number | null>(null);

  const showBanner = useCallback((text: string, type: "info" | "error" = "info") => {
    setStatus({ text, type });
    if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
    bannerTimer.current = window.setTimeout(() => setStatus(null), 5500);
  }, []);

  const savedKeys = useMemo(() => new Set(savedBank.map((x) => x.key)), [savedBank]);
  const readUrlsSet = useMemo(() => new Set(dailyReadState.urls), [dailyReadState.urls]);
  const existingTitles = useMemo(
    () => [
      ...triviaItems.map((t) => t.title),
      ...troveItems.map((t) => t.answer),
    ],
    [triviaItems, troveItems]
  );

  const isSaved = useCallback((key: string) => savedKeys.has(key), [savedKeys]);

  const toggleSave = useCallback((item: SavedBankItem) => {
    setSavedBank((prev) => {
      const idx = prev.findIndex((x) => x.key === item.key);
      const next = idx >= 0 ? prev.filter((_, i) => i !== idx) : [...prev, item];
      saveJson(STORAGE_KEYS.SAVED, next);
      return next;
    });
  }, []);

  const updateDailyQuiz = useCallback((st: DailyQuizState) => {
    setDailyQuizState(st);
    saveJson(STORAGE_KEYS.DAILY_QUIZ, st);
  }, []);

  const handleSaveProfile = useCallback(
    (profile: UserProfile) => {
      setUserProfile(profile);
      saveJson(STORAGE_KEYS.USER_PROFILE, profile);
      showBanner(`Profile saved for ${profile.name}.`);
    },
    [showBanner]
  );

  const handleSignOut = useCallback(() => {
    setUserProfile(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
    } catch {
      // ignore
    }
    showBanner("Signed out. Continuing as guest.");
  }, [showBanner]);

  const handleMarkRead = useCallback((article: NewsItem) => {
    setDailyReadState((prev) =>
      recordDailyRead(prev, {
        title: article.title,
        url: article.url,
        source_name: article.source_name,
      })
    );
  }, []);

  const handleResetDailyReads = useCallback(() => {
    const empty: DailyReadState = { date: getTodayStr(), urls: [], entries: [] };
    setDailyReadState(empty);
    saveJson(STORAGE_KEYS.DAILY_READS, empty);
    showBanner("Today's article read ticker has been reset.");
  }, [showBanner]);

  // Add PPT / website / news framed questions into Treasure Trove + segregated Trivia Hub columns with overlap avoidance
  const addFramedQuestions = useCallback(
    (
      rawItems: FramedQuestionRaw[],
      sourceLabel: string,
      defaultSourceUrl?: string
    ): { added: number; skipped: number } => {
      const existingPool = [
        ...triviaItems.map((t) => ({ title: t.title, detail: t.trivia })),
        ...troveItems.map((t) => ({ title: t.answer, detail: `${t.question} ${t.explanation}` })),
      ];

      const newTrove: TreasureTroveItem[] = [];
      const newTrivia: TriviaItem[] = [];
      let skipped = 0;

      for (const raw of rawItems) {
        const question = (raw.question || "").trim();
        const answer = (raw.answer || "").trim();
        const explanation = (raw.explanation || "").trim();
        const topic = (raw.topic || "General").trim();
        const wikiTopic = (raw.wikiTopic || answer).trim();
        if (!question || !answer) {
          skipped += 1;
          continue;
        }
        const duplicate = isNearDuplicate(answer, `${question} ${explanation}`, existingPool);
        if (duplicate) {
          skipped += 1;
          continue;
        }
        const wUrl = wikiUrlFor(wikiTopic, topic);
        const extUrl = extendedUrlFor(wikiTopic, topic);
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        newTrove.push({
          id,
          question,
          answer,
          topic,
          explanation,
          wikiUrl: wUrl,
          extendedUrl: extUrl,
          sourceLabel,
          sourceUrl: raw.sourceUrl || defaultSourceUrl,
          slideRef: raw.slideRef,
          createdAt: new Date().toISOString().slice(0, 10),
        });

        newTrivia.push({
          topic,
          sub: sourceLabel,
          title: answer,
          trivia: explanation || question,
          url: wUrl,
          sourceTag: sourceLabel,
        });

        existingPool.push({ title: answer, detail: `${question} ${explanation}` });
      }

      if (newTrove.length) {
        setTroveItems((prev) => {
          const next = [...newTrove, ...prev].slice(0, 1000);
          saveJson(STORAGE_KEYS.TREASURE_TROVE, next);
          return next;
        });
        setTriviaItems((prev) => {
          const next = [...newTrivia, ...prev].slice(0, 3000);
          saveJson(STORAGE_KEYS.TRIVIA, next);
          return next;
        });
      }

      return { added: newTrove.length, skipped };
    },
    [triviaItems, troveItems]
  );

  const handleDeleteTroveItem = useCallback((id: string) => {
    setTroveItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveJson(STORAGE_KEYS.TREASURE_TROVE, next);
      return next;
    });
  }, []);

  const handleAddSavedSite = useCallback((url: string) => {
    setSavedSites((prev) => {
      if (prev.includes(url)) return prev;
      const next = [url, ...prev].slice(0, 40);
      saveJson(STORAGE_KEYS.CUSTOM_SITES, next);
      return next;
    });
  }, []);

  const handleRemoveSavedSite = useCallback((url: string) => {
    setSavedSites((prev) => {
      const next = prev.filter((u) => u !== url);
      saveJson(STORAGE_KEYS.CUSTOM_SITES, next);
      return next;
    });
  }, []);

  const handleFrameNews = useCallback(
    async (articles: NewsItem[]) => {
      try {
        const res = await frameNewsArticles(articles);
        if (!res.items.length) {
          showBanner("No fresh quiz questions could be framed from these headlines.", "info");
          return;
        }
        const { added, skipped } = addFramedQuestions(
          res.items,
          "Daily News Quiz",
          articles[0]?.url
        );
        showBanner(
          `Framed ${added} questions from daily news into Treasure Trove & Trivia Hub (${skipped} overlaps skipped).`
        );
      } catch (err) {
        showBanner(
          err instanceof Error ? err.message : "Could not frame questions from news.",
          "error"
        );
      }
    },
    [addFramedQuestions, showBanner]
  );

  const handleSaveWorldCupDossier = useCallback(
    (id: string, dossier: WorldCupDossier, entry: WorldCupEntry) => {
      setWcDossiers((prev) => {
        const next = { ...prev, [id]: dossier };
        saveJson(STORAGE_KEYS.WC_DOSSIERS, next);
        return next;
      });
      if (dossier.trivias?.length) {
        const topic = entry.sport === "Football FIFA" ? "FIFA World Cup" : "Cricket";
        setTriviaItems((prev) => {
          const seen = new Set(prev.map((t) => `${t.topic}::${t.title}`));
          const additions: TriviaItem[] = [];
          for (const tr of dossier.trivias) {
            const key = `${topic}::${tr.title}`;
            if (seen.has(key)) continue;
            seen.add(key);
            additions.push({
              topic,
              sub: entry.name,
              title: tr.title,
              trivia: tr.fact,
              url: wikiUrlFor(tr.title, entry.name),
            });
          }
          const next = [...additions, ...prev].slice(0, 3000);
          saveJson(STORAGE_KEYS.TRIVIA, next);
          return next;
        });
      }
      showBanner(`Saved ${entry.name} dossier (${dossier.trivias.length} trivias).`);
    },
    [showBanner]
  );

  const handleSaveClubDossier = useCallback(
    (id: string, dossier: ClubDossier, club: EuropeanClubEntry) => {
      setClubDossiers((prev) => {
        const next = { ...prev, [id]: dossier };
        saveJson(STORAGE_KEYS.CLUB_DOSSIERS, next);
        return next;
      });
      if (dossier.trivias?.length) {
        setTriviaItems((prev) => {
          const seen = new Set(prev.map((t) => `${t.topic}::${t.title}`));
          const additions: TriviaItem[] = [];
          for (const tr of dossier.trivias) {
            const key = `European Football::${tr.title}`;
            if (seen.has(key)) continue;
            seen.add(key);
            additions.push({
              topic: "European Football",
              sub: club.name,
              title: tr.title,
              trivia: tr.fact,
              url: wikiUrlFor(club.name, "football club"),
            });
          }
          const next = [...additions, ...prev].slice(0, 3000);
          saveJson(STORAGE_KEYS.TRIVIA, next);
          return next;
        });
      }
      showBanner(`Saved ${club.name} dossier (${dossier.trivias.length} trivias).`);
    },
    [showBanner]
  );

  const handleSaveAuthorPack = useCallback(
    (authorName: string, pack: AuthorPackData, writer: WriterItem) => {
      setAuthorPacks((prev) => {
        const next = { ...prev, [authorName]: pack };
        saveJson(STORAGE_KEYS.AUTHOR_PACKS, next);
        return next;
      });
      const topic = writer.isBengali ? "Bengal" : "English Novelists";
      if (pack.questions?.length) {
        setTriviaItems((prev) => {
          const seen = new Set(prev.map((t) => `${t.topic}::${t.title}`));
          const additions: TriviaItem[] = [];
          for (const q of pack.questions) {
            const key = `${topic}::${q.title}`;
            if (seen.has(key)) continue;
            seen.add(key);
            additions.push({
              topic,
              sub: authorName,
              title: q.title,
              trivia: q.fact || q.question,
              url: wikiUrlFor(authorName),
            });
          }
          const next = [...additions, ...prev].slice(0, 3000);
          saveJson(STORAGE_KEYS.TRIVIA, next);
          return next;
        });
      }
      showBanner(`Saved ${authorName} pack (${pack.books.length} books, ${pack.questions.length} Qs).`);
    },
    [showBanner]
  );

  const handleSaveDeepPack = useCallback(
    (key: string, pack: DeepTopicPackData, topic: string, label: string) => {
      setDeepPacks((prev) => {
        const next = { ...prev, [key]: pack };
        saveJson(STORAGE_KEYS.DEEP_PACKS, next);
        return next;
      });
      if (pack.trivias?.length) {
        setTriviaItems((prev) => {
          const seen = new Set(prev.map((t) => `${t.topic}::${t.title}`));
          const additions: TriviaItem[] = [];
          for (const tr of pack.trivias) {
            const tk = `${topic}::${tr.title}`;
            if (seen.has(tk)) continue;
            seen.add(tk);
            additions.push({
              topic,
              sub: label,
              title: tr.title,
              trivia: tr.fact,
              url: wikiUrlFor(tr.title, label),
            });
          }
          const next = [...additions, ...prev].slice(0, 3000);
          saveJson(STORAGE_KEYS.TRIVIA, next);
          return next;
        });
      }
      showBanner(`Saved 50-trivia pack for ${label}.`);
    },
    [showBanner]
  );

  const handleSaveCountryAtlas = useCallback((country: string, data: CountryAtlasData) => {
    setCountryAtlas((prev) => {
      const next = { ...prev, [country]: data };
      saveJson(STORAGE_KEYS.COUNTRY_ATLAS, next);
      return next;
    });
  }, []);

  const handleSaveMythologyDossier = useCallback(
    (id: string, dossier: MythologyDossier, god: MythologyGodEntry) => {
      setMythologyDossiers((prev) => {
        const next = { ...prev, [id]: dossier };
        saveJson(STORAGE_KEYS.MYTHOLOGY_DOSSIERS, next);
        return next;
      });
      if (dossier.trivias?.length) {
        setTriviaItems((prev) => {
          const seen = new Set(prev.map((t) => `${t.topic}::${t.title}`));
          const additions: TriviaItem[] = [];
          for (const tr of dossier.trivias) {
            const key = `Mythology::${tr.title}`;
            if (seen.has(key)) continue;
            seen.add(key);
            additions.push({
              topic: "Mythology",
              sub: `${god.tradition} · ${god.name}`,
              title: tr.title,
              trivia: tr.fact || tr.question,
              url: wikiUrlFor(god.name, `${god.tradition} mythology`),
            });
          }
          const next = [...additions, ...prev].slice(0, 3000);
          saveJson(STORAGE_KEYS.TRIVIA, next);
          return next;
        });
      }
      showBanner(`Saved ${god.name} (${god.tradition}) dossier & ${dossier.trivias.length} trivias.`);
    },
    [showBanner]
  );

  const handleSaveTopicQuizSet = useCallback(
    (newSet: TopicDailySet) => {
      setTopicQuizSets((prev) => {
        const next = [newSet, ...prev].slice(0, 120);
        saveJson(STORAGE_KEYS.TOPIC_QUIZ_SETS, next);
        return next;
      });
      showBanner(`Ready: 10 fresh questions for "${newSet.query}" (${newSet.date}).`);
    },
    [showBanner]
  );

  const handleDeleteTopicQuizSet = useCallback((id: string) => {
    setTopicQuizSets((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveJson(STORAGE_KEYS.TOPIC_QUIZ_SETS, next);
      return next;
    });
  }, []);

  const refreshNewsOnly = useCallback(
    async (silent = false): Promise<number> => {
      setIsRefreshingNews(true);
      try {
        const fresh = await fetchRssBatched(RSS_SOURCES, 4);
        let added = 0;
        setNewsItems((prev) => {
          const seen = new Set(prev.map((n) => n.url));
          const merged = [...prev];
          for (const n of fresh) {
            if (seen.has(n.url)) continue;
            seen.add(n.url);
            merged.unshift({
              title: n.title,
              url: n.url,
              summary: n.summary,
              source_name: n.source_name || "RSS Feed",
              source_hint: n.source_hint,
              published_at: n.published_at || new Date().toISOString(),
              image_url: n.image_url || null,
              categories: classify(n.title, n.summary, n.source_hint || ""),
            });
            added += 1;
          }
          merged.sort(
            (a, b) =>
              new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
          );
          const sliced = merged.slice(0, 320);
          saveJson(STORAGE_KEYS.NEWS, sliced);
          return sliced;
        });
        if (!silent) {
          showBanner(`Loaded +${added} new articles from news & informative blogs.`);
        }
        return added;
      } finally {
        setIsRefreshingNews(false);
      }
    },
    [showBanner]
  );

  const refreshMemoriam = useCallback(
    async (silent = false): Promise<number> => {
      const [wikiRes, rssRes] = await Promise.all([
        fetchWikiCategory("Category:2026_deaths", 15).catch(() => []),
        fetchRssBatched(MEMORIAM_RSS, 3),
      ]);
      let added = 0;
      setMemItems((prev) => {
        const seen = new Set(prev.map((m) => m.url));
        const merged = [...prev];
        for (const item of [...wikiRes, ...rssRes]) {
          if (seen.has(item.url)) continue;
          seen.add(item.url);
          const raw = item as {
            title: string;
            url: string;
            summary: string;
            source_name?: string;
            source_hint?: string;
            published_at?: string;
          };
          const sourceName = raw.source_name || "Wikipedia · 2026 Deaths";
          const sourceHint = raw.source_hint || "";
          const pub = raw.published_at || new Date().toISOString();
          merged.unshift({
            title: raw.title.includes("2026")
              ? raw.title
              : `${raw.title} († 2026)`,
            meta_date: raw.source_name || "2026",
            url: raw.url,
            summary: raw.summary,
            source_name: sourceName,
            published_at: pub,
            categories: classify(raw.title, raw.summary, sourceHint),
          });
          added += 1;
        }
        const sliced = merged.slice(0, 160);
        saveJson(STORAGE_KEYS.MEM, sliced);
        return sliced;
      });
      if (!silent) showBanner(`Added +${added} new 2026 personalities.`);
      return added;
    },
    [showBanner]
  );

  const refreshVideoGames = useCallback(
    async (silent = false): Promise<number> => {
      const [wikiRes, rssRes] = await Promise.all([
        fetchWikiCategory("Category:2026_video_games", 12).catch(() => []),
        fetchRssBatched(GAME_RSS, 2),
      ]);
      let added = 0;
      setGameItems((prev) => {
        const seen = new Set(prev.map((g) => g.title.toLowerCase()));
        const merged = [...prev];
        for (const item of [...wikiRes, ...rssRes]) {
          if (seen.has(item.title.toLowerCase())) continue;
          seen.add(item.title.toLowerCase());
          const raw = item as {
            title: string;
            url: string;
            summary: string;
            source_name?: string;
          };
          const isAaa =
            /gta|grand theft|zelda|resident evil|007|witcher|award|goty|sony|nintendo|xbox|capcom/i.test(
              `${raw.title} ${raw.summary}`
            );
          merged.push({
            tier: isAaa ? "AAA" : "Classic",
            era: "2026 Releases",
            year: 2026,
            title: raw.title,
            studio: raw.source_name || "2026 Release",
            trivia: raw.summary,
            url: raw.url,
          });
          added += 1;
        }
        const sorted = sortGamesList(merged).slice(0, 160);
        saveJson(STORAGE_KEYS.GAMES, sorted);
        return sorted;
      });
      if (!silent) showBanner(`Updated Video Games (+${added} new).`);
      return added;
    },
    [showBanner]
  );

  const addCustomGame = useCallback(
    async (query: string) => {
      const res = await fetchWikiSearch(`${query} video game`, 2);
      if (!res.length) {
        showBanner(`No game found for "${query}".`, "error");
        return;
      }
      const g = res[0];
      const yrMatch = g.summary.match(/\b(19[7-9]\d|20[0-2]\d)\b/);
      const yr = yrMatch ? Number(yrMatch[1]) : 2026;
      setGameItems((prev) => {
        const next = sortGamesList([
          {
            tier: "AAA" as const,
            era: yr >= 2026 ? "2026 Releases" : `${Math.floor(yr / 10) * 10}s`,
            year: yr,
            title: g.title,
            studio: "Wikipedia",
            trivia: g.summary,
            url: g.url,
          },
          ...prev.filter((item) => item.title.toLowerCase() !== g.title.toLowerCase()),
        ]);
        saveJson(STORAGE_KEYS.GAMES, next);
        return next;
      });
      showBanner(`Added game: ${g.title}`);
    },
    [showBanner]
  );

  const expandTriviaTo100 = useCallback(
    async (topicName: string, silent = false): Promise<number> => {
      const targets =
        topicName === "All"
          ? Object.keys(TRIVIA_EXPAND_QUERIES)
              .sort(() => 0.5 - Math.random())
              .slice(0, 3)
          : [topicName];

      if (!silent) {
        showBanner(`Fetching lesser-known trivias for ${topicName}...`);
      }

      const fetchedEntries: TriviaItem[] = [];
      for (const tp of targets) {
        const queries = TRIVIA_EXPAND_QUERIES[tp] || [tp];
        const settled = await Promise.allSettled(
          queries.map((q) => fetchWikiSearch(q, 35, 0))
        );
        for (const r of settled) {
          if (r.status !== "fulfilled") continue;
          for (const item of r.value) {
            fetchedEntries.push({
              topic: tp,
              sub: "Lesser-Known · Wiki",
              title: item.title,
              trivia: item.summary,
              url: item.url,
            });
          }
        }
      }

      let added = 0;
      let total = 0;
      setTriviaItems((prev) => {
        const seen = new Set(prev.map((t) => `${t.topic}::${t.title}`));
        const merged = [...prev];
        for (const entry of fetchedEntries) {
          const key = `${entry.topic}::${entry.title}`;
          if (seen.has(key)) continue;
          seen.add(key);
          merged.unshift(entry);
          added += 1;
        }
        const sliced = merged.slice(0, 3000);
        total = sliced.length;
        saveJson(STORAGE_KEYS.TRIVIA, sliced);
        return sliced;
      });

      if (!silent) {
        showBanner(`Added +${added} lesser-known trivias. Total in bank: ${total}.`);
      }
      return added;
    },
    [showBanner]
  );

  const addCustomTrivia = useCallback(
    async (query: string, topic: string) => {
      const res = await fetchWikiSearch(query, 5);
      if (!res.length) {
        showBanner(`No trivia found for "${query}".`, "error");
        return;
      }
      setTriviaItems((prev) => {
        const seen = new Set(prev.map((t) => `${t.topic}::${t.title}`));
        const additions = res
          .filter((item) => !seen.has(`${topic}::${item.title}`))
          .map((item) => ({
            topic,
            sub: "Custom Wiki",
            title: item.title,
            trivia: item.summary,
            url: item.url,
          }));
        const next = [...additions, ...prev].slice(0, 3000);
        saveJson(STORAGE_KEYS.TRIVIA, next);
        return next;
      });
      showBanner(`Added +${res.length} trivias under ${topic}.`);
    },
    [showBanner]
  );

  const openTopicStudyNote = useCallback(
    async (topicOrQuery: string) => {
      setCurrentView("notes");
      setNoteError(null);

      const cached = notesCache[topicOrQuery];
      if (cached && cached.wordCount >= 450) {
        setActiveNote(cached);
        setIsLoadingNote(false);
        return;
      }

      setIsLoadingNote(true);
      try {
        const titles = TOPIC_NOTE_TITLES[topicOrQuery] || [topicOrQuery];
        const settled = await Promise.allSettled(
          titles.slice(0, 2).map(fetchWikiLongNote)
        );
        const sections = settled
          .filter(
            (r): r is PromiseFulfilledResult<NonNullable<Awaited<ReturnType<typeof fetchWikiLongNote>>>> =>
              r.status === "fulfilled" && r.value !== null
          )
          .map((r) => r.value);

        if (!sections.length) {
          setActiveNote(null);
          setNoteError(`Could not load Wikipedia study notes for "${topicOrQuery}".`);
          return;
        }

        const matchingTrivias = triviaItems
          .filter(
            (t) =>
              t.topic === topicOrQuery ||
              t.title.toLowerCase().includes(topicOrQuery.toLowerCase())
          )
          .slice(0, 8);
        const combinedPlain =
          sections.map((s) => s.text).join(" ") +
          " " +
          matchingTrivias.map((m) => `${m.title} ${m.trivia}`).join(" ");
        const wordCount = combinedPlain.trim().split(/\s+/).length;

        const noteObj: StudyNote = {
          topic: topicOrQuery,
          sections,
          matchingTrivias,
          wordCount,
        };
        setActiveNote(noteObj);
        setNotesCache((prev) => {
          const next = { ...prev, [topicOrQuery]: noteObj };
          saveJson(STORAGE_KEYS.NOTES, next);
          return next;
        });
      } catch {
        setNoteError(`Could not load Wikipedia study notes for "${topicOrQuery}".`);
      } finally {
        setIsLoadingNote(false);
      }
    },
    [notesCache, triviaItems]
  );

  const fetchMoreDecadeFilms = useCallback(
    async (industry: "all" | "hollywood" | "bollywood", decade: string) => {
      const dec = decade === "All" ? "1990s" : decade;
      const indLabel =
        industry === "bollywood" ? "Hindi Bollywood film" : "Hollywood American film";
      const res = await fetchWikiSearch(`${dec} ${indLabel} classic`, 6);
      if (!res.length) {
        showBanner("No extra films loaded.", "error");
        return;
      }
      let added = 0;
      setFilmItems((prev) => {
        const seen = new Set(prev.map((f) => f.title.toLowerCase()));
        const merged = [...prev];
        for (const r of res) {
          const cleanTitle = r.title.replace(/\s*\([^)]*film\)/i, "");
          if (seen.has(cleanTitle.toLowerCase()) || seen.has(r.title.toLowerCase())) {
            continue;
          }
          seen.add(cleanTitle.toLowerCase());
          const yrM = r.summary.match(/\b(19[3-9]\d|20[0-2]\d)\b/);
          merged.push({
            industry: industry === "bollywood" ? "bollywood" : "hollywood",
            decade: dec,
            year: yrM ? Number(yrM[1]) : Number(dec.slice(0, 4)),
            title: cleanTitle,
            director: "Wikipedia Archive",
            trivia: r.summary,
          });
          added += 1;
        }
        saveJson(STORAGE_KEYS.FILMS, merged);
        return merged;
      });
      showBanner(`Added +${added} more ${dec} films.`);
    },
    [showBanner]
  );

  const runDailySync = useCallback(
    async (manual = false) => {
      setIsSyncing(true);
      setSyncText("Updating...");
      try {
        const [n, m, g, t] = await Promise.all([
          refreshNewsOnly(true),
          refreshMemoriam(true),
          refreshVideoGames(true),
          expandTriviaTo100("All", true),
        ]);
        const today = getTodayStr();
        try {
          localStorage.setItem(STORAGE_KEYS.SYNC, today);
        } catch {
          // Ignore quota error
        }
        setSyncText(`Updated ${today}`);
        if (manual) {
          showBanner(
            `Updated: +${n} news & blogs, +${m} 2026 deaths, +${g} games, +${t} trivias.`
          );
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [expandTriviaTo100, refreshMemoriam, refreshNewsOnly, refreshVideoGames, showBanner]
  );

  const didAutoSync = useRef(false);
  useEffect(() => {
    if (didAutoSync.current) return;
    didAutoSync.current = true;
    const today = getTodayStr();
    let last = "";
    try {
      last = localStorage.getItem(STORAGE_KEYS.SYNC) || "";
    } catch {
      last = "";
    }
    if (last !== today || newsItems.length === 0) {
      void runDailySync(false);
    } else {
      setSyncText(`Updated ${today}`);
    }
  }, [newsItems.length, runDailySync]);

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-stone-900 flex flex-col">
      {/* Primary Top Header */}
      <header className="sticky top-0 z-30 bg-[#f7f5f0]/95 backdrop-blur-sm border-b border-stone-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCurrentView("home")}
              className="font-display text-2xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              QuizPulse
            </button>
            <button
              type="button"
              onClick={() => setCurrentView("home")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border transition cursor-pointer whitespace-nowrap shrink-0 ${
                currentView === "home"
                  ? "bg-stone-900 text-stone-50 border-stone-900"
                  : "bg-white text-stone-700 border-stone-300 hover:border-stone-600"
              }`}
              title="Go to Home desk"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Home</span>
            </button>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-stone-600">
            {PRIMARY_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentView(item.id)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                  currentView === item.id
                    ? "text-stone-900 border-b border-stone-900 font-semibold"
                    : "hover:text-stone-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReadTickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-amber-300 bg-amber-50/80 hover:bg-amber-100 text-amber-950 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
              title="Daily news articles read today"
            >
              <Newspaper className="w-3.5 h-3.5" />
              <span>Read: {dailyReadState.urls.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 bg-white hover:border-stone-600 text-stone-800 text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {userProfile ? userProfile.name.split(" ")[0] : "Sign Up"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void runDailySync(true)}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-stone-50 text-xs font-semibold px-3.5 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              <span className="hidden md:inline">{isSyncing ? "Updating..." : "Auto-Update"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Separate Section Headers Strip (All 19 Desks, A–Z after Home) */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
            {ALL_SECTIONS.map((sec) => {
              const active = currentView === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setCurrentView(sec.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? "bg-stone-900 text-stone-50 font-semibold"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                  }`}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 text-xs shrink-0">
            <span className="hidden xl:inline text-stone-500">{syncText}</span>
            <button
              type="button"
              onClick={() => setSavedOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border font-medium whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                savedOnly
                  ? "bg-amber-100 border-amber-300 text-amber-950 font-semibold"
                  : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={savedOnly ? "currentColor" : "none"} />
              Saved ({savedBank.length})
            </button>
            <button
              type="button"
              onClick={() => exportSavedMarkdown(savedBank, troveItems)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 font-medium whitespace-nowrap transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export .MD
            </button>
          </div>
        </div>
      </div>

      {status && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div
            role="status"
            className={`text-sm px-4 py-2.5 border ${
              status.type === "error"
                ? "bg-red-50 border-red-200 text-red-900"
                : "bg-emerald-50 border-emerald-200 text-emerald-900"
            }`}
          >
            {status.text}
          </div>
        </div>
      )}

      <main className="flex-1 pb-12">
        {currentView === "home" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
            <HomeView
              userProfile={userProfile}
              dailyReadState={dailyReadState}
              dailyQuizState={dailyQuizState}
              counts={{
                news: newsItems.length,
                trove: troveItems.length,
                trivia: triviaItems.length,
                writers: EXPANDED_WRITERS_CATALOG.length,
                worldCups: WORLD_CUPS_DATA.length,
                clubs: EUROPEAN_CLUBS_DATA.length,
                sportsStars: SPORTS_PLAYERS_DATA.length,
                indiaStates: INDIA_STATES_DATA.length,
                cultureItems: CULTURE_FOOD_DATA.length,
                films: filmItems.length,
                games: gameItems.length,
                memoriam: memItems.length,
                saved: savedBank.length,
                countriesExplored: Object.keys(countryAtlas).length,
                mythologyGods: MYTHOLOGY_GODS_DATA.length,
                topicSets: topicQuizSets.length,
              }}
              onNavigate={setCurrentView}
              onOpenAuth={() => setAuthModalOpen(true)}
              onOpenReadTicker={() => setReadTickerOpen(true)}
            />
          </div>
        )}

        {currentView === "worldmap" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
            <WorldMapView
              countryAtlas={countryAtlas}
              savedKeys={savedKeys}
              onSaveCountryAtlas={handleSaveCountryAtlas}
              onToggleSave={toggleSave}
            />
          </div>
        )}

        {currentView === "trove" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
            <TreasureTroveView
              items={troveItems}
              savedSites={savedSites}
              existingTitles={existingTitles}
              savedKeys={savedKeys}
              onAddFramedQuestions={addFramedQuestions}
              onDeleteItem={handleDeleteTroveItem}
              onAddSavedSite={handleAddSavedSite}
              onRemoveSavedSite={handleRemoveSavedSite}
              onToggleSave={toggleSave}
            />
          </div>
        )}

        {currentView === "worldcups" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
            <WorldCupsView
              dossiers={wcDossiers}
              savedKeys={savedKeys}
              onSaveDossier={handleSaveWorldCupDossier}
              onToggleSave={toggleSave}
            />
          </div>
        )}

        {currentView === "leagues" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
            <EuropeanLeaguesView
              dossiers={clubDossiers}
              savedKeys={savedKeys}
              onSaveDossier={handleSaveClubDossier}
              onToggleSave={toggleSave}
            />
          </div>
        )}

        {currentView === "sports" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
            <SportsStarsView
              deepPacks={deepPacks}
              savedKeys={savedKeys}
              onSaveDeepPack={handleSaveDeepPack}
              onToggleSave={toggleSave}
            />
          </div>
        )}

        {currentView === "india" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
            <IndiaAtlasView
              deepPacks={deepPacks}
              onSaveDeepPack={handleSaveDeepPack}
            />
          </div>
        )}

        {currentView === "culture" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
            <CultureFoodView
              deepPacks={deepPacks}
              savedKeys={savedKeys}
              onSaveDeepPack={handleSaveDeepPack}
              onToggleSave={toggleSave}
            />
          </div>
        )}

        {currentView === "news" && (
          <NewsView
            newsItems={newsItems}
            savedOnly={savedOnly}
            readUrls={readUrlsSet}
            isSaved={isSaved}
            onToggleSave={toggleSave}
            onMarkRead={handleMarkRead}
            onRefreshNews={async () => {
              await refreshNewsOnly(false);
            }}
            onFrameNews={handleFrameNews}
            isRefreshing={isRefreshingNews}
          />
        )}
        {currentView === "notes" && (
          <NotesView
            activeNote={activeNote}
            isLoading={isLoadingNote}
            error={noteError}
            onLoadNote={(q) => void openTopicStudyNote(q)}
            isSaved={isSaved}
            onToggleSave={toggleSave}
          />
        )}
        {currentView === "quiz" && (
          <QuizView
            dailyState={dailyQuizState}
            onUpdateDailyState={updateDailyQuiz}
            filmItems={filmItems}
            gameItems={gameItems}
            memItems={memItems}
            triviaItems={triviaItems}
            onNotify={showBanner}
          />
        )}
        {currentView === "trivia" && (
          <TriviaView
            triviaItems={triviaItems}
            deepPacks={deepPacks}
            savedOnly={savedOnly}
            isSaved={isSaved}
            onToggleSave={toggleSave}
            onExpandTopic={async (tp) => {
              await expandTriviaTo100(tp, false);
            }}
            onSaveDeepPack={handleSaveDeepPack}
            onAddCustomTrivia={addCustomTrivia}
            onOpenStudyNote={(tp) => void openTopicStudyNote(tp)}
          />
        )}
        {currentView === "games" && (
          <GamesView
            gameItems={gameItems}
            savedOnly={savedOnly}
            isSaved={isSaved}
            onToggleSave={toggleSave}
            onRefreshGames={async () => {
              await refreshVideoGames(false);
            }}
            onAddCustomGame={addCustomGame}
          />
        )}
        {currentView === "memoriam" && (
          <MemoriamView
            memItems={memItems}
            savedOnly={savedOnly}
            isSaved={isSaved}
            onToggleSave={toggleSave}
            onRefreshMemoriam={async () => {
              await refreshMemoriam(false);
            }}
          />
        )}
        {currentView === "films" && (
          <FilmsView
            filmItems={filmItems}
            savedOnly={savedOnly}
            isSaved={isSaved}
            onToggleSave={toggleSave}
            onFetchMoreFilms={fetchMoreDecadeFilms}
          />
        )}
        {currentView === "music" && (
          <MusicView
            savedOnly={savedOnly}
            isSaved={isSaved}
            onToggleSave={toggleSave}
          />
        )}
        {currentView === "mythology" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
            <MythologyView
              dossiers={mythologyDossiers}
              savedKeys={savedKeys}
              onSaveDossier={handleSaveMythologyDossier}
              onToggleSave={toggleSave}
            />
          </div>
        )}
        {currentView === "topicquiz" && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
            <TopicQuizView
              sets={topicQuizSets}
              savedKeys={savedKeys}
              onSaveSet={handleSaveTopicQuizSet}
              onDeleteSet={handleDeleteTopicQuizSet}
              onToggleSave={toggleSave}
            />
          </div>
        )}
        {currentView === "lit" && (
          <LitView
            savedOnly={savedOnly}
            authorPacks={authorPacks}
            onSaveAuthorPack={handleSaveAuthorPack}
            isSaved={isSaved}
            onToggleSave={toggleSave}
            onOpenStudyNote={(tp) => void openTopicStudyNote(tp)}
          />
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        profile={userProfile}
        onClose={() => setAuthModalOpen(false)}
        onSaveProfile={handleSaveProfile}
        onSignOut={handleSignOut}
      />

      <ReadTickerModal
        open={readTickerOpen}
        readState={dailyReadState}
        onClose={() => setReadTickerOpen(false)}
        onReset={handleResetDailyReads}
      />
    </div>
  );
}
