import React, { useMemo, useState } from "react";
import { Bookmark, ExternalLink, Eye, Loader2, Sparkles } from "lucide-react";
import { WORLD_CUPS_DATA } from "../data/worldCupsData";
import { generateWorldCupDossier } from "../lib/aiClient";
import { extendedUrlFor, sortAlpha, wikiUrlFor } from "../lib/quizpulseUtils";
import type { SavedBankItem, WorldCupDossier, WorldCupEntry } from "../types/quizpulse";

interface WorldCupsViewProps {
  dossiers: Record<string, WorldCupDossier>;
  savedKeys: Set<string>;
  onSaveDossier: (id: string, dossier: WorldCupDossier, entry: WorldCupEntry) => void;
  onToggleSave: (item: SavedBankItem) => void;
}

const SPORTS_TABS: Array<"All" | WorldCupEntry["sport"]> = [
  "All",
  "Cricket ODI",
  "Cricket T20",
  "Football FIFA",
];

export const WorldCupsView: React.FC<WorldCupsViewProps> = ({
  dossiers,
  savedKeys,
  onSaveDossier,
  onToggleSave,
}) => {
  const [sportFilter, setSportFilter] = useState<"All" | WorldCupEntry["sport"]>("All");
  const [sortMode, setSortMode] = useState<"alpha" | "yearDesc" | "yearAsc">("alpha");
  const [selectedId, setSelectedId] = useState<string>(WORLD_CUPS_DATA[0]?.id || "");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  const filtered = useMemo(() => {
    const list = WORLD_CUPS_DATA.filter((w) => sportFilter === "All" || w.sport === sportFilter);
    if (sortMode === "alpha") return sortAlpha(list, (w) => w.name);
    if (sortMode === "yearAsc") return [...list].sort((a, b) => a.year - b.year || a.name.localeCompare(b.name));
    return [...list].sort((a, b) => b.year - a.year || a.name.localeCompare(b.name));
  }, [sportFilter, sortMode]);

  const active = useMemo(
    () => filtered.find((w) => w.id === selectedId) || filtered[0] || null,
    [filtered, selectedId]
  );

  const activeDossier = active ? dossiers[active.id] : undefined;

  const handleGenerate = async (entry: WorldCupEntry) => {
    setLoadingId(entry.id);
    setError(null);
    setRevealed(new Set());
    try {
      const data = await generateWorldCupDossier({
        name: entry.name,
        sport: entry.sport,
        year: entry.year,
      });
      onSaveDossier(entry.id, data, entry);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate World Cup dossier.");
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800 mb-2">
            Football &amp; Cricket · 30–40 Trivias Each
          </p>
          <h2 className="font-display text-3xl font-semibold text-stone-900">
            World Cup Archive
          </h2>
          <p className="font-reading text-sm text-stone-600 mt-1.5 max-w-2xl">
            Every FIFA Football, Cricket ODI, and Cricket T20 World Cup edition. Select any tournament to load its point-wise 300–1,200 word article and 30–40 quiz trivias.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SPORTS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setSportFilter(tab);
                setRevealed(new Set());
              }}
              className={`px-3 py-1.5 text-xs font-medium border transition cursor-pointer ${
                sportFilter === tab
                  ? "bg-stone-900 text-stone-50 border-stone-900"
                  : "bg-white text-stone-700 border-stone-300 hover:border-stone-500"
              }`}
            >
              {tab}
            </button>
          ))}
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as "alpha" | "yearDesc" | "yearAsc")}
            className="px-2.5 py-1.5 bg-white border border-stone-300 text-xs text-stone-800"
          >
            <option value="alpha">Sort: A–Z</option>
            <option value="yearDesc">Sort: Newest First</option>
            <option value="yearAsc">Sort: Oldest First</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <aside className="lg:col-span-4 bg-white border border-stone-200 max-h-[72vh] overflow-y-auto divide-y divide-stone-100">
          {filtered.map((entry) => {
            const isSelected = active?.id === entry.id;
            const hasDossier = Boolean(dossiers[entry.id]);
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setSelectedId(entry.id);
                  setError(null);
                  setRevealed(new Set());
                }}
                className={`w-full text-left px-4 py-3 transition cursor-pointer ${
                  isSelected ? "bg-amber-50/80 border-l-2 border-amber-800" : "hover:bg-stone-50"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-stone-500">
                  <span className="font-semibold text-amber-900 uppercase tracking-[0.1em]">
                    {entry.sport}
                  </span>
                  <span>{hasDossier ? "Dossier ready" : entry.year}</span>
                </div>
                <p className="font-display text-[15px] font-semibold text-stone-900 mt-0.5">
                  {entry.name}
                </p>
                <p className="text-xs text-stone-600 mt-0.5 truncate">
                  {entry.host} · Winner: {entry.winner}
                </p>
              </button>
            );
          })}
        </aside>

        {/* Right Detail Pane */}
        <section className="lg:col-span-8 bg-white border border-stone-200 p-6 space-y-6">
          {!active ? (
            <p className="text-sm text-stone-500">Select a World Cup edition.</p>
          ) : (
            <>
              <div className="border-b border-stone-200 pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-800">
                    {active.sport} · {active.year} · Host: {active.host}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mt-1">
                    {active.name}
                  </h3>
                  <p className="font-reading text-sm text-stone-700 mt-2 leading-relaxed">
                    {active.overview}
                  </p>
                  <p className="text-xs text-stone-600 mt-2">
                    Champion: <strong className="text-stone-900">{active.winner}</strong> · Runner-up:{" "}
                    <strong className="text-stone-900">{active.runnerUp}</strong>
                  </p>
                  <div className="flex flex-wrap gap-4 mt-3 text-xs font-medium text-amber-900">
                    <a
                      href={wikiUrlFor(active.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      Wikipedia <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={extendedUrlFor(active.name, active.sport)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      Extended Article <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={loadingId === active.id}
                    onClick={() => void handleGenerate(active)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-stone-900 text-stone-50 text-xs font-semibold uppercase tracking-[0.12em] rounded-sm hover:bg-stone-800 disabled:opacity-60 cursor-pointer"
                  >
                    {loadingId === active.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {activeDossier ? "Regenerate Dossier" : "Generate Article + 35 Trivias"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleSave({
                        key: `wc::${active.id}`,
                        title: active.name,
                        section: `World Cup · ${active.sport}`,
                        detail: `${active.overview} Winner: ${active.winner}; Runner-up: ${active.runnerUp}.`,
                        url: wikiUrlFor(active.name),
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-stone-300 text-xs font-medium text-stone-800 hover:border-stone-500 cursor-pointer"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${savedKeys.has(`wc::${active.id}`) ? "fill-current text-amber-800" : ""}`}
                    />
                    {savedKeys.has(`wc::${active.id}`) ? "Saved" : "Save Edition"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="px-4 py-3 bg-red-50 border border-red-200 text-xs text-red-900">
                  {error}
                </div>
              )}

              {activeDossier ? (
                <div className="space-y-8">
                  <div>
                    <div className="flex items-baseline justify-between mb-3">
                      <h4 className="font-display text-xl font-semibold text-stone-900">
                        Point-Wise Tournament Article
                      </h4>
                      {activeDossier.wordCountEstimate > 0 && (
                        <span className="text-xs text-stone-500">
                          ~{activeDossier.wordCountEstimate} words
                        </span>
                      )}
                    </div>
                    <div className="space-y-5">
                      {activeDossier.summaryPoints.map((sec, i) => (
                        <div key={i}>
                          <h5 className="font-display text-base font-semibold text-stone-900 mb-1.5">
                            {sec.heading}
                          </h5>
                          <ul className="list-disc pl-5 space-y-1.5 font-reading text-sm text-stone-700 leading-relaxed">
                            {sec.bullets.map((b, bi) => (
                              <li key={bi}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-stone-200 pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-xl font-semibold text-stone-900">
                        Tournament Trivias ({activeDossier.trivias.length})
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          setRevealed(
                            revealed.size === activeDossier.trivias.length
                              ? new Set()
                              : new Set(activeDossier.trivias.map((_, idx) => idx))
                          )
                        }
                        className="text-xs font-medium text-amber-900 hover:underline cursor-pointer"
                      >
                        {revealed.size === activeDossier.trivias.length
                          ? "Hide all answers"
                          : "Reveal all answers"}
                      </button>
                    </div>

                    <div className="space-y-3">
                      {activeDossier.trivias.map((t, idx) => {
                        const isOpen = revealed.has(idx);
                        return (
                          <div key={idx} className="border border-stone-200 bg-[#f7f5f0]/60 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500">
                              Trivia {idx + 1} · {t.title}
                            </p>
                            <p className="font-display text-[15px] font-medium text-stone-900 mt-1">
                              {t.question}
                            </p>
                            {isOpen ? (
                              <div className="mt-2.5 pt-2.5 border-t border-stone-200 space-y-1">
                                <p className="text-sm font-semibold text-emerald-900">
                                  Answer: {t.answer}
                                </p>
                                <p className="font-reading text-xs text-stone-700 leading-relaxed">
                                  {t.fact}
                                </p>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealed((prev) => {
                                    const next = new Set(prev);
                                    next.add(idx);
                                    return next;
                                  })
                                }
                                className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800 border border-stone-300 bg-white px-2.5 py-1 hover:border-stone-600 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                Reveal Answer
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-[#f7f5f0] border border-stone-200 p-8 text-center">
                  <p className="font-display text-lg text-stone-800">
                    Load the complete {active.name} dossier
                  </p>
                  <p className="font-reading text-xs text-stone-600 mt-1.5 max-w-md mx-auto">
                    Generates a point-wise 600–1,050 word historical article and 35 distinct, answer-hidden quiz trivias saved locally in your browser.
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
