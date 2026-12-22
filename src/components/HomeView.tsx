import React from "react";
import { ArrowUpRight, BookOpen, Compass, FileUp, Globe, Newspaper, Shield, Sparkles, Trophy, User } from "lucide-react";
import type { DailyQuizState, DailyReadState, MainView, UserProfile } from "../types/quizpulse";

interface HomeViewProps {
  userProfile: UserProfile | null;
  dailyReadState: DailyReadState;
  dailyQuizState: DailyQuizState;
  counts: {
    news: number;
    trove: number;
    trivia: number;
    writers: number;
    worldCups: number;
    clubs: number;
    sportsStars: number;
    indiaStates: number;
    cultureItems: number;
    films: number;
    games: number;
    memoriam: number;
    saved: number;
    countriesExplored: number;
    mythologyGods: number;
    topicSets: number;
  };
  onNavigate: (view: MainView) => void;
  onOpenAuth: () => void;
  onOpenReadTicker: () => void;
}

interface DeskEntry {
  view: MainView;
  title: string;
  section: string;
  summary: string;
  metric: string;
  icon: React.FC<{ className?: string }>;
}

export const HomeView: React.FC<HomeViewProps> = ({
  userProfile,
  dailyReadState,
  dailyQuizState,
  counts,
  onNavigate,
  onOpenAuth,
  onOpenReadTicker,
}) => {
  const deskEntries: DeskEntry[] = [
    {
      view: "culture",
      title: "Business, Pop Culture & Food",
      section: "Culture & Etymology",
      summary: "Regional dishes, global brands, pop milestones, and the theory behind every name.",
      metric: `${counts.cultureItems} curated entries`,
      icon: Globe,
    },
    {
      view: "films",
      title: "Cinema Vault",
      section: "1930s–2020s",
      summary: "Hollywood & Bollywood classics indexed alphabetically and decade-wise.",
      metric: `${counts.films} films`,
      icon: Sparkles,
    },
    {
      view: "memoriam",
      title: "Died in 2026",
      section: "In Memoriam",
      summary: "Verified obituaries and Wikipedia 2026 records sorted cleanly by section or A–Z.",
      metric: `${counts.memoriam} records`,
      icon: BookOpen,
    },
    {
      view: "leagues",
      title: "European Top 5 Leagues",
      section: "Club Histories",
      summary: "Top 10 clubs each from Premier League, La Liga, Serie A, Bundesliga, and Ligue 1.",
      metric: `${counts.clubs} clubs`,
      icon: Shield,
    },
    {
      view: "india",
      title: "India State Atlas",
      section: "State-Wise Archive",
      summary: "GI-tagged goods, temples, tourism, science, politics, and historical sites by state.",
      metric: `${counts.indiaStates} states & UTs`,
      icon: Compass,
    },
    {
      view: "lit",
      title: "Literature & Theatre",
      section: "Authors & Plays",
      summary: "32 Bengali and 52 English authors sorted by country, century, language, and A–Z.",
      metric: `${counts.writers} authors`,
      icon: BookOpen,
    },
    {
      view: "trivia",
      title: "Master Trivia Hub",
      section: "Encyclopedic Bank",
      summary: "Every field alphabetized with expandable 50-trivia research packs and Wiki links.",
      metric: `${counts.trivia} entries`,
      icon: Sparkles,
    },
    {
      view: "music",
      title: "Music & Bands",
      section: "1930s–2020s",
      summary: "Global and Indian vocalists, composers, gharanas, and iconic albums.",
      metric: "10 decades",
      icon: Sparkles,
    },
    {
      view: "mythology",
      title: "Mythology Archive",
      section: "Greek · Roman · Egyptian · Indian",
      summary: "Alphabetical gods with powers, symbols, 1,000-word essays, and answer-hidden trivias.",
      metric: `${counts.mythologyGods} deities`,
      icon: BookOpen,
    },
    {
      view: "topicquiz",
      title: "Topic & Year Questions",
      section: "10 New Daily Qs",
      summary: "Enter any topic or year for 10 fresh daily questions with Reveal Answer boxes.",
      metric: `${counts.topicSets} saved sets`,
      icon: Sparkles,
    },
    {
      view: "news",
      title: "News Feed & Quiz Framer",
      section: "Live Headlines",
      summary: "19 curated RSS feeds with daily reading tracker and one-click quiz framing.",
      metric: `${counts.news} headlines`,
      icon: Newspaper,
    },
    {
      view: "sports",
      title: "Sports Stars Archive",
      section: "Cricket · Football · Chess",
      summary: "Country-wise legends across Cricket, Football, and Chess with 50-trivia dossiers.",
      metric: `${counts.sportsStars} legends`,
      icon: Trophy,
    },
    {
      view: "notes",
      title: "Study Notes",
      section: "500+ Word Dossiers",
      summary: "Deep Wikipedia study briefs across history, literature, science, and Bengal.",
      metric: "Live Wikipedia",
      icon: BookOpen,
    },
    {
      view: "trove",
      title: "Treasure Trove",
      section: "PPT & Site Quiz Box",
      summary: "Upload .pptx decks or add website URLs to frame reveal-to-answer quiz cards.",
      metric: `${counts.trove} Q&A cards`,
      icon: FileUp,
    },
    {
      view: "games",
      title: "Video Games",
      section: "GOTY & AAA",
      summary: "TGA Game of the Year winners, 2026 blockbusters, and enduring classics.",
      metric: `${counts.games} titles`,
      icon: Sparkles,
    },
    {
      view: "worldcups",
      title: "World Cup Archive",
      section: "FIFA · ODI · T20",
      summary: "Every Football and Cricket World Cup with point-wise articles and 30–40 trivias.",
      metric: `${counts.worldCups} editions`,
      icon: Trophy,
    },
    {
      view: "worldmap",
      title: "World Map Explorer",
      section: "Global Atlas",
      summary: "Click any nation for 100 trivias and 20 facts each across 10 cultural categories.",
      metric: `${counts.countriesExplored} countries saved`,
      icon: Globe,
    },
  ];
  const desks: DeskEntry[] = [...deskEntries].sort((a, b) => a.title.localeCompare(b.title));

  return (
    <div className="space-y-10">
      <section className="border-b border-stone-200 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-800 mb-3">
            Editorial Reference &amp; Quiz Reader
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 leading-[1.12] tracking-tight">
            {userProfile
              ? `Welcome back, ${userProfile.name}.`
              : "Every archive, headline, and deck organized for quiet study."}
          </h2>
          <p className="font-reading text-stone-600 text-[15px] leading-relaxed mt-3">
            Browse alphabetically across literature, world cups, European football clubs, Indian states, regional food etymology, live news, or drop in your own PowerPoint decks to build hidden-answer quiz cards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate("trove")}
            className="px-4 py-2.5 bg-stone-900 text-stone-50 text-sm font-medium rounded-sm hover:bg-stone-800 transition cursor-pointer inline-flex items-center gap-2"
          >
            <FileUp className="w-4 h-4" />
            Open Treasure Trove
          </button>
          <button
            type="button"
            onClick={() => onNavigate("quiz")}
            className="px-4 py-2.5 border border-stone-300 bg-white text-stone-900 text-sm font-medium rounded-sm hover:border-stone-500 transition cursor-pointer"
          >
            Daily 10-Q
          </button>
          {!userProfile && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2.5 border border-amber-700/40 text-amber-900 bg-amber-50/70 text-sm font-medium rounded-sm hover:bg-amber-100/80 transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <User className="w-4 h-4" />
              Sign Up (Optional)
            </button>
          )}
        </div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 border-b border-stone-200 pb-8">
        <button
          type="button"
          onClick={onOpenReadTicker}
          className="text-left p-4 bg-white border border-stone-200 hover:border-stone-400 transition cursor-pointer"
        >
          <p className="text-[11px] uppercase tracking-[0.16em] text-stone-500 font-semibold">
            Articles Read Today
          </p>
          <p className="font-display text-3xl font-semibold text-stone-900 mt-1 tabular-nums">
            {dailyReadState.urls.length}
          </p>
          <p className="text-xs text-stone-500 mt-1">Click to view reading log</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("quiz")}
          className="text-left p-4 bg-white border border-stone-200 hover:border-stone-400 transition cursor-pointer"
        >
          <p className="text-[11px] uppercase tracking-[0.16em] text-stone-500 font-semibold">
            Today&apos;s Quiz Score
          </p>
          <p className="font-display text-3xl font-semibold text-stone-900 mt-1 tabular-nums">
            {dailyQuizState.correct}/{dailyQuizState.played}
          </p>
          <p className="text-xs text-stone-500 mt-1">Same-topic hard mode</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("trove")}
          className="text-left p-4 bg-white border border-stone-200 hover:border-stone-400 transition cursor-pointer"
        >
          <p className="text-[11px] uppercase tracking-[0.16em] text-stone-500 font-semibold">
            Treasure Trove
          </p>
          <p className="font-display text-3xl font-semibold text-stone-900 mt-1 tabular-nums">
            {counts.trove}
          </p>
          <p className="text-xs text-stone-500 mt-1">Hidden-answer Q&amp;A deck</p>
        </button>

        <div className="p-4 bg-white border border-stone-200">
          <p className="text-[11px] uppercase tracking-[0.16em] text-stone-500 font-semibold">
            Saved Bank
          </p>
          <p className="font-display text-3xl font-semibold text-stone-900 mt-1 tabular-nums">
            {counts.saved}
          </p>
          <p className="text-xs text-stone-500 mt-1">Ready for .MD export</p>
        </div>
      </section>

      <section>
        <div className="flex items-baseline justify-between mb-5">
          <h3 className="font-display text-2xl font-semibold text-stone-900">
            All Reference Desks (A–Z)
          </h3>
          <span className="text-xs text-stone-500">
            {desks.length} separate sections · alphabetical order
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
          {desks.map((desk) => {
            const Icon = desk.icon;
            return (
              <button
                key={desk.view}
                type="button"
                onClick={() => onNavigate(desk.view)}
                className="group text-left bg-white border border-stone-200 p-5 hover:border-stone-500 transition flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-stone-500 mb-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
                      <Icon className="w-3.5 h-3.5" />
                      {desk.section}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-stone-400 group-hover:text-stone-900 transition" />
                  </div>
                  <h4 className="font-display text-xl font-semibold text-stone-900 group-hover:text-amber-900 transition">
                    {desk.title}
                  </h4>
                  <p className="font-reading text-sm text-stone-600 leading-relaxed mt-2">
                    {desk.summary}
                  </p>
                </div>
                <p className="text-xs font-medium text-stone-500 mt-4 pt-3 border-t border-stone-100">
                  {desk.metric}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
