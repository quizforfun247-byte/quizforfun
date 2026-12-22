import { useMemo, useState } from "react";
import { Bookmark, Check, ExternalLink, Loader2, RefreshCw, Search, Sparkles } from "lucide-react";
import { NEWS_TOPICS, TOPIC_WIKI_PAGES } from "../data/seedData";
import { extendedUrlFor, sortAlpha, wikiUrlFor } from "../lib/quizpulseUtils";
import type { NewsItem, SavedBankItem } from "../types/quizpulse";

interface NewsViewProps {
  newsItems: NewsItem[];
  savedOnly: boolean;
  readUrls: Set<string>;
  isSaved: (key: string) => boolean;
  onToggleSave: (item: SavedBankItem) => void;
  onMarkRead: (item: NewsItem) => void;
  onRefreshNews: () => Promise<void>;
  onFrameNews: (articles: NewsItem[]) => Promise<void>;
  isRefreshing: boolean;
}

export function NewsView({
  newsItems,
  savedOnly,
  readUrls,
  isSaved,
  onToggleSave,
  onMarkRead,
  onRefreshNews,
  onFrameNews,
  isRefreshing,
}: NewsViewProps) {
  const [activeTopic, setActiveTopic] = useState("All News");
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState<"latest" | "alpha">("latest");
  const [isFraming, setIsFraming] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const counts: Record<string, number> = {
    Bengal: 0,
    Geography: 0,
    History: 0,
    India: 0,
    Music: 0,
    Politics: 0,
    Sport: 0,
  };
  for (const n of newsItems) {
    for (const c of n.categories) {
      if (counts[c] !== undefined) counts[c] += 1;
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = newsItems.filter((n) => {
      if (savedOnly && !isSaved(`news::${n.url}`)) return false;
      if (activeTopic !== "All News" && !n.categories.includes(activeTopic)) return false;
      if (q && !`${n.title} ${n.summary} ${n.source_name}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return sortMode === "alpha" ? sortAlpha(list, (n) => n.title) : list;
  }, [newsItems, savedOnly, isSaved, activeTopic, search, sortMode]);

  const handleFrameTopNews = async (subset: NewsItem[]) => {
    if (!subset.length) return;
    setIsFraming(true);
    try {
      await onFrameNews(subset.slice(0, 8));
    } finally {
      setIsFraming(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <aside className="lg:col-span-3 bg-white border border-stone-200 rounded-xl p-5 lg:sticky lg:top-28">
        <div className="pb-3 mb-3 border-b border-stone-200">
          <h2 className="text-base font-semibold text-stone-900">News Topics (A–Z)</h2>
          <p className="text-xs text-stone-500 mt-0.5">Live dispatches and informative essays</p>
        </div>
        <div className="flex flex-col gap-1">
          {NEWS_TOPICS.map((topic) => {
            const count = topic === "All News" ? newsItems.length : counts[topic] || 0;
            const active = activeTopic === topic;
            return (
              <button
                key={topic}
                type="button"
                onClick={() => setActiveTopic(topic)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                  active
                    ? "bg-stone-900 text-stone-50 font-semibold"
                    : "text-stone-700 hover:bg-stone-100"
                }`}
              >
                <span className="whitespace-nowrap">{topic}</span>
                <span className={`text-xs tabular-nums ${active ? "text-stone-300" : "text-stone-500"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="lg:col-span-9 space-y-6">
        <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-stone-900">
                Updated News &amp; Informative Blogs
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                The Hindu · BBC · Scroll · Aeon · Public Domain Review · Literary Hub · Smithsonian · Atlas Obscura · Open Culture
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleFrameTopNews(filtered)}
                disabled={isFraming || filtered.length === 0}
                className="inline-flex items-center gap-1.5 bg-amber-800 hover:bg-amber-900 disabled:opacity-60 text-white text-xs font-semibold px-3.5 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isFraming ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {isFraming ? "Framing..." : "Frame Daily News Quiz"}
              </button>
              <button
                type="button"
                onClick={() => void onRefreshNews()}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-stone-50 text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                {isRefreshing ? "Fetching feeds..." : "Refresh All Feeds"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] md:max-w-sm">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search news & essays..."
                className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-800"
              />
            </div>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as "latest" | "alpha")}
              className="px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs text-stone-800"
            >
              <option value="latest">Sort: Newest First</option>
              <option value="alpha">Sort: A–Z</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl py-16 px-6 text-center space-y-2">
            <p className="text-sm font-medium text-stone-700">
              {isRefreshing
                ? "Fetching fresh news & essays from 19 feeds..."
                : savedOnly
                ? "No saved news articles match this filter."
                : "No articles loaded yet for this selection."}
            </p>
            {!isRefreshing && !savedOnly && (
              <p className="text-xs text-stone-500">
                Click <strong>Refresh All Feeds</strong> to pull the latest dispatches.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.slice(0, 90).map((n) => {
              const key = `news::${n.url}`;
              const saved = isSaved(key);
              const isRead = readUrls.has(n.url);
              const primaryCat = n.categories[0] || "General";
              const topicWiki = TOPIC_WIKI_PAGES[primaryCat] || wikiUrlFor(n.title);
              const showImg = Boolean(n.image_url && !brokenImages[n.url]);

              return (
                <article
                  key={n.url}
                  className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col"
                >
                  {showImg && (
                    <img
                      src={n.image_url!}
                      alt={n.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-40 object-cover bg-stone-100 border-b border-stone-200"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [n.url]: true }))
                      }
                    />
                  )}
                  <div className="p-4 flex-1 flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                      <span className="font-medium text-amber-800">
                        {n.categories.join(" · ")}
                      </span>
                      <span className="truncate max-w-[160px] inline-flex items-center gap-1">
                        {isRead && <Check className="w-3 h-3 text-emerald-700" />}
                        {n.source_name}
                      </span>
                    </div>
                    <h3 className="font-display font-semibold text-lg leading-snug text-stone-900">
                      <a
                        href={n.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onMarkRead(n)}
                        className="hover:text-amber-800 transition-colors"
                      >
                        {n.title}
                      </a>
                    </h3>
                    <p className="text-sm text-stone-600 line-clamp-3 flex-1 leading-relaxed">
                      {n.summary}
                    </p>
                    <div className="pt-3 mt-1 border-t border-stone-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleSave({
                              key,
                              title: n.title,
                              section: `News · ${primaryCat}`,
                              detail: n.summary,
                              url: n.url,
                            })
                          }
                          className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                            saved
                              ? "bg-amber-50 border-amber-300 text-amber-900"
                              : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" fill={saved ? "currentColor" : "none"} />
                          {saved ? "Saved" : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleFrameTopNews([n])}
                          disabled={isFraming}
                          className="text-xs font-medium px-2 py-1.5 rounded-lg border border-amber-200 bg-amber-50/70 text-amber-900 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                          title="Frame quiz questions from this article into Treasure Trove"
                        >
                          Quiz
                        </button>
                      </div>
                      <div className="flex items-center gap-2.5 text-xs font-semibold">
                        <a
                          href={topicWiki}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-800 hover:underline whitespace-nowrap"
                        >
                          Wiki
                        </a>
                        <a
                          href={extendedUrlFor(n.title)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-900 hover:underline whitespace-nowrap"
                        >
                          Extended
                        </a>
                        <a
                          href={n.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onMarkRead(n)}
                          className="inline-flex items-center gap-1 text-stone-900 hover:text-amber-800 whitespace-nowrap"
                        >
                          {isRead ? "Read again" : "Read"}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
