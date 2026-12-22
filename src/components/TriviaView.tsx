import { useState, type FormEvent } from "react";
import { Bookmark, BookOpen, ExternalLink, Eye, Loader2, Plus, RefreshCw, Search, Sparkles } from "lucide-react";
import { TOPIC_WIKI_PAGES, TRIVIA_TOPICS } from "../data/seedData";
import { generateDeepTopicPack } from "../lib/aiClient";
import { extendedUrlFor, sortAlpha, wikiUrlFor } from "../lib/quizpulseUtils";
import type { DeepTopicPackData, SavedBankItem, TriviaItem } from "../types/quizpulse";

interface TriviaViewProps {
  triviaItems: TriviaItem[];
  deepPacks: Record<string, DeepTopicPackData>;
  savedOnly: boolean;
  isSaved: (key: string) => boolean;
  onToggleSave: (item: SavedBankItem) => void;
  onExpandTopic: (topicName: string) => Promise<void>;
  onSaveDeepPack: (key: string, pack: DeepTopicPackData, topic: string, label: string) => void;
  onAddCustomTrivia: (query: string, topic: string) => Promise<void>;
  onOpenStudyNote: (topic: string) => void;
}

export function TriviaView({
  triviaItems,
  deepPacks,
  savedOnly,
  isSaved,
  onToggleSave,
  onExpandTopic,
  onSaveDeepPack,
  onAddCustomTrivia,
  onOpenStudyNote,
}: TriviaViewProps) {
  const [activeTopic, setActiveTopic] = useState("All");
  const [search, setSearch] = useState("");
  const [wikiInput, setWikiInput] = useState("");
  const [expandingTopic, setExpandingTopic] = useState<string | null>(null);
  const [deepLoadingTopic, setDeepLoadingTopic] = useState<string | null>(null);
  const [deepError, setDeepError] = useState<string | null>(null);
  const [openPackTopic, setOpenPackTopic] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const counts: Record<string, number> = {};
  for (const tp of TRIVIA_TOPICS) counts[tp] = 0;
  for (const t of triviaItems) {
    if (counts[t.topic] !== undefined) counts[t.topic] += 1;
  }

  const q = search.trim().toLowerCase();
  const sortedTopics = sortAlpha(TRIVIA_TOPICS.slice(1), (s) => s);
  const topicsToShow = activeTopic === "All" ? sortedTopics : [activeTopic];

  const handleExpand = async (tp: string) => {
    setExpandingTopic(tp);
    try {
      await onExpandTopic(tp);
    } finally {
      setExpandingTopic(null);
    }
  };

  const handleGenerate50 = async (tp: string) => {
    const key = `trivia::${tp}`;
    setOpenPackTopic(tp);
    setDeepError(null);
    if (deepPacks[key]) return;
    setDeepLoadingTopic(tp);
    try {
      const pack = await generateDeepTopicPack({
        subject: tp,
        category: "Master Trivia Hub",
        includeWriteup: true,
        triviaCount: 50,
      });
      onSaveDeepPack(key, pack, tp, tp);
    } catch (err) {
      setDeepError(err instanceof Error ? err.message : `Could not generate 50 trivias for ${tp}.`);
    } finally {
      setDeepLoadingTopic(null);
    }
  };

  const handleCustomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const val = wikiInput.trim();
    if (!val) return;
    const tp = activeTopic === "All" ? "Personalities" : activeTopic;
    await onAddCustomTrivia(val, tp);
    setWikiInput("");
  };

  const visibleSections = topicsToShow
    .map((tp) => {
      const list = sortAlpha(
        triviaItems.filter(
          (t) =>
            t.topic === tp &&
            (!savedOnly || isSaved(`triv::${t.topic}::${t.title}`)) &&
            (!q || `${t.title} ${t.trivia} ${t.sub || ""}`.toLowerCase().includes(q))
        ),
        (t) => t.title
      );
      return { tp, list };
    })
    .filter((s) => s.list.length > 0 || activeTopic !== "All");

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-stone-900 text-stone-50 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-semibold">
              Master Trivia Hub (A–Z)
            </h2>
            <p className="text-sm text-stone-300">
              {triviaItems.length} trivia entries indexed alphabetically with Wikipedia links, extended articles, 500+ word notes, and 50-trivia deep packs per field.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleExpand(activeTopic)}
              disabled={expandingTopic !== null}
              className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-stone-950 text-xs font-semibold px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${expandingTopic ? "animate-spin" : ""}`}
              />
              {expandingTopic ? "Loading..." : "Load 100+ Lesser-Known"}
            </button>
            <button
              type="button"
              onClick={() => onOpenStudyNote(activeTopic === "All" ? "Cricket" : activeTopic)}
              className="inline-flex items-center gap-1.5 bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-100 text-xs font-semibold px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Read 500+ Word Notes
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["All", ...sortedTopics].map((tp) => {
            const count = tp === "All" ? triviaItems.length : counts[tp] || 0;
            const active = activeTopic === tp;
            return (
              <button
                key={tp}
                type="button"
                onClick={() => setActiveTopic(tp)}
                className={`px-2.5 py-1.5 rounded-lg text-xs border transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  active
                    ? "bg-amber-400 text-stone-950 border-amber-400 font-semibold"
                    : "bg-stone-800 text-stone-200 border-stone-700 hover:bg-stone-700"
                }`}
              >
                {tp} ({count})
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rules, lesser-known facts, names, dates..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <form onSubmit={(e) => void handleCustomSubmit(e)} className="md:col-span-6 flex gap-2">
            <input
              type="text"
              value={wikiInput}
              onChange={(e) => setWikiInput(e.target.value)}
              required
              placeholder="Pull Wikipedia trivia on any subject (e.g. 'G. B. Shaw', 'O. Henry')..."
              className="flex-1 px-3.5 py-2.5 rounded-lg text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-semibold px-4 py-2.5 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Trivia
            </button>
          </form>
        </div>
      </div>

      {deepError && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900">
          {deepError}
        </div>
      )}

      {visibleSections.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-xl border border-stone-200 text-stone-600 text-sm">
          No trivia entries match this view. Click <strong>Load 100+ Lesser-Known</strong> above to populate this topic from Wikipedia.
        </div>
      ) : (
        <div className="space-y-8">
          {visibleSections.map(({ tp, list }) => {
            const limit = activeTopic === "All" ? 12 : 250;
            const topicWiki = TOPIC_WIKI_PAGES[tp] || wikiUrlFor(tp);
            const topicExt = extendedUrlFor(tp, "comprehensive guide");
            const packKey = `trivia::${tp}`;
            const pack = deepPacks[packKey];
            const isPackOpen = openPackTopic === tp;

            return (
              <section key={tp} className="space-y-4">
                <div className="bg-white border border-stone-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-xl font-semibold text-stone-900">
                      {tp}{" "}
                      <span className="font-sans text-xs font-normal text-stone-500 tabular-nums">
                        ({list.length} entries)
                      </span>
                    </h3>
                    <span className="text-stone-300" aria-hidden="true">·</span>
                    <a
                      href={topicWiki}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-emerald-800 hover:underline inline-flex items-center gap-1"
                    >
                      Wikipedia
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <span className="text-stone-300" aria-hidden="true">·</span>
                    <a
                      href={topicExt}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-blue-900 hover:underline"
                    >
                      Extended Articles
                    </a>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleGenerate50(tp)}
                      disabled={deepLoadingTopic === tp}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-50 bg-stone-900 hover:bg-stone-800 disabled:opacity-60 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {deepLoadingTopic === tp ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      {pack ? (isPackOpen ? "50-Trivia Pack Open" : "Open 50-Trivia Pack") : "Generate 50 Trivias"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenStudyNote(tp)}
                      className="text-xs font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      500+ Word Note
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExpand(tp)}
                      disabled={expandingTopic !== null}
                      className="text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {expandingTopic === tp ? "Loading..." : "Wiki 100+"}
                    </button>
                  </div>
                </div>

                {/* Expandable 50-Trivia Deep Pack */}
                {isPackOpen && (
                  <div className="bg-white border-2 border-stone-800 rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                      <h4 className="font-display text-lg font-semibold text-stone-900">
                        {tp} — 50-Trivia Deep Pack
                      </h4>
                      <button
                        type="button"
                        onClick={() => setOpenPackTopic(null)}
                        className="text-xs font-semibold text-stone-600 hover:text-stone-900 cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    {deepLoadingTopic === tp ? (
                      <div className="py-8 text-center text-sm text-stone-600">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-amber-800" />
                        Generating 50 distinct trivias and research essay for {tp}...
                      </div>
                    ) : pack ? (
                      <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
                        {pack.sections.map((s, i) => (
                          <div key={i}>
                            <h5 className="font-display text-base font-semibold text-stone-900">{s.heading}</h5>
                            <p className="font-reading text-xs text-stone-700 leading-relaxed mt-1">{s.body}</p>
                          </div>
                        ))}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-stone-200">
                          {pack.trivias.map((tr, idx) => {
                            const rKey = `${tp}::${idx}`;
                            const isOpen = revealed.has(rKey);
                            return (
                              <div key={rKey} className="border border-stone-200 bg-[#f7f5f0]/70 p-3.5 space-y-1.5">
                                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-900">
                                  #{idx + 1} · {tr.title}
                                </p>
                                <p className="font-display text-sm font-medium text-stone-900">{tr.question}</p>
                                {isOpen ? (
                                  <div className="pt-1.5 border-t border-stone-200">
                                    <p className="text-xs font-semibold text-emerald-900">Answer: {tr.answer}</p>
                                    <p className="font-reading text-xs text-stone-700 mt-0.5">{tr.fact}</p>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealed((prev) => {
                                        const next = new Set(prev);
                                        next.add(rKey);
                                        return next;
                                      })
                                    }
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-800 border border-stone-300 bg-white px-2 py-0.5 cursor-pointer"
                                  >
                                    <Eye className="w-3 h-3" /> Reveal
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {list.slice(0, limit).map((t) => {
                    const key = `triv::${t.topic}::${t.title}`;
                    const saved = isSaved(key);
                    const cardWiki = t.url || wikiUrlFor(t.title, t.topic);
                    const cardExt = extendedUrlFor(t.title, t.topic);
                    const cleanTitle = t.title.replace(/\s*\(\d{4}[^)]*\)/g, "");

                    return (
                      <div
                        key={key}
                        className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-emerald-800">
                            {t.sub || t.topic}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenStudyNote(cleanTitle)}
                            className="font-semibold text-blue-900 hover:underline whitespace-nowrap cursor-pointer"
                          >
                            500+ Note
                          </button>
                        </div>
                        <h4 className="font-display font-semibold text-base text-stone-900">
                          {t.title}
                        </h4>
                        <p className="text-sm text-stone-700 leading-relaxed flex-1">
                          {t.trivia}
                        </p>
                        <div className="pt-3 mt-1 border-t border-stone-100 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onToggleSave({
                                key,
                                title: t.title,
                                section: `Trivia · ${t.topic}`,
                                detail: t.trivia,
                                url: cardWiki,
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
                          <div className="flex items-center gap-3 text-xs font-semibold">
                            <a
                              href={cardWiki}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-emerald-800 hover:underline"
                            >
                              Wiki
                            </a>
                            <a
                              href={cardExt}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-900 hover:underline"
                            >
                              Extended
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
