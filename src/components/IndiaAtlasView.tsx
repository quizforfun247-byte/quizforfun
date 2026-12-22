import React, { useMemo, useState } from "react";
import { ExternalLink, Eye, Loader2, Sparkles } from "lucide-react";
import { INDIA_STATES_DATA } from "../data/sportsAndAtlasData";
import { generateDeepTopicPack } from "../lib/aiClient";
import { extendedUrlFor, sortAlpha, wikiUrlFor } from "../lib/quizpulseUtils";
import type { DeepTopicPackData, IndiaStateEntry } from "../types/quizpulse";

interface IndiaAtlasViewProps {
  deepPacks: Record<string, DeepTopicPackData>;
  onSaveDeepPack: (key: string, pack: DeepTopicPackData, topic: string, label: string) => void;
}

type AtlasCategoryKey =
  | "giItems"
  | "temples"
  | "tourism"
  | "science"
  | "politics"
  | "historicalSites";

const CATEGORY_TABS: Array<{ key: AtlasCategoryKey; label: string }> = [
  { key: "giItems", label: "GI-Tagged Items" },
  { key: "historicalSites", label: "Historical Sites" },
  { key: "politics", label: "Politics" },
  { key: "science", label: "Science" },
  { key: "temples", label: "Temples" },
  { key: "tourism", label: "Tourism" },
];

export const IndiaAtlasView: React.FC<IndiaAtlasViewProps> = ({
  deepPacks,
  onSaveDeepPack,
}) => {
  const statesSorted = useMemo(() => sortAlpha(INDIA_STATES_DATA, (s) => s.state), []);
  const [selectedState, setSelectedState] = useState<string>(statesSorted[0]?.state || "");
  const [activeCategory, setActiveCategory] = useState<AtlasCategoryKey>("giItems");
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  const current: IndiaStateEntry | undefined = useMemo(
    () => statesSorted.find((s) => s.state === selectedState) || statesSorted[0],
    [statesSorted, selectedState]
  );

  const categoryMeta = CATEGORY_TABS.find((c) => c.key === activeCategory)!;
  const packKey = current ? `india::${current.state}::${activeCategory}` : "";
  const activePack = packKey ? deepPacks[packKey] : undefined;

  const itemsList = useMemo(() => {
    if (!current) return [];
    return sortAlpha(current[activeCategory], (x) => x);
  }, [current, activeCategory]);

  const handleGenerate = async () => {
    if (!current) return;
    setLoadingKey(packKey);
    setError(null);
    setRevealed(new Set());
    try {
      const data = await generateDeepTopicPack({
        subject: `${current.state} — ${categoryMeta.label} in India`,
        category: "India Atlas",
        includeWriteup: true,
        triviaCount: 50,
        context: `Key items include: ${itemsList.join(", ")}`,
      });
      onSaveDeepPack(packKey, data, "India Atlas", `${current.state} · ${categoryMeta.label}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate India Atlas dossier.");
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800 mb-2">
          State-Wise Archive · 1,500-Word Write-Up + 50 Trivias
        </p>
        <h2 className="font-display text-3xl font-semibold text-stone-900">
          India State Atlas
        </h2>
        <p className="font-reading text-sm text-stone-600 mt-1.5 max-w-2xl">
          Alphabetical state-wise directory of India&apos;s GI-tagged items, temples, places of tourism, science institutions, politics, and historical sites.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white border border-stone-200 max-h-[72vh] overflow-y-auto divide-y divide-stone-100">
          {statesSorted.map((st) => {
            const isSelected = current?.state === st.state;
            return (
              <button
                key={st.state}
                type="button"
                onClick={() => {
                  setSelectedState(st.state);
                  setError(null);
                  setRevealed(new Set());
                }}
                className={`w-full text-left px-4 py-2.5 transition cursor-pointer ${
                  isSelected ? "bg-amber-50/80 border-l-2 border-amber-800" : "hover:bg-stone-50"
                }`}
              >
                <p className="font-display text-[15px] font-semibold text-stone-900">
                  {st.state}
                </p>
                <p className="text-[11px] text-stone-500">{st.region} India</p>
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-9 bg-white border border-stone-200 p-6 space-y-6">
          {!current ? (
            <p className="text-sm text-stone-500">Select a state.</p>
          ) : (
            <>
              <div className="border-b border-stone-200 pb-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800">
                      {current.region} India · State-Wise Dossier
                    </p>
                    <h3 className="font-display text-3xl font-semibold text-stone-900 mt-1">
                      {current.state}
                    </h3>
                    <div className="flex flex-wrap gap-4 mt-2 text-xs font-medium text-amber-900">
                      <a
                        href={wikiUrlFor(current.state, "India")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        State Wikipedia <ExternalLink className="w-3 h-3" />
                      </a>
                      <a
                        href={extendedUrlFor(`${current.state} ${categoryMeta.label}`, "India")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        Extended {categoryMeta.label} <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={loadingKey === packKey}
                    onClick={() => void handleGenerate()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-stone-900 text-stone-50 text-xs font-semibold uppercase tracking-[0.12em] rounded-sm hover:bg-stone-800 disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    {loadingKey === packKey ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {activePack ? "Regenerate Dossier" : "1,500-Word Write-Up + 50 Trivias"}
                  </button>
                </div>

                {/* Category Sub-Headers */}
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_TABS.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat.key);
                        setError(null);
                        setRevealed(new Set());
                      }}
                      className={`px-3 py-1.5 text-xs font-medium border transition cursor-pointer ${
                        activeCategory === cat.key
                          ? "bg-amber-800 text-white border-amber-800"
                          : "bg-[#f7f5f0] text-stone-800 border-stone-300 hover:border-stone-500"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Alphabetical Highlights Grid */}
              <div>
                <h4 className="font-display text-lg font-semibold text-stone-900 mb-3">
                  {categoryMeta.label} in {current.state} (A–Z)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {itemsList.map((entry) => (
                    <div
                      key={entry}
                      className="p-3.5 bg-[#f7f5f0] border border-stone-200 flex items-center justify-between gap-2"
                    >
                      <span className="font-reading text-sm font-medium text-stone-900">
                        {entry}
                      </span>
                      <a
                        href={wikiUrlFor(entry, current.state)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-900 hover:text-stone-900 shrink-0"
                        title={`Read about ${entry}`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div className="px-4 py-3 bg-red-50 border border-red-200 text-xs text-red-900">
                  {error}
                </div>
              )}

              {activePack && (
                <div className="space-y-6 border-t border-stone-200 pt-6">
                  {activePack.nameTheory && (
                    <div className="bg-amber-50/60 border border-amber-200 p-4">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-900">
                        Name Origin / Etymology Note
                      </p>
                      <p className="font-reading text-sm text-stone-800 mt-1">
                        {activePack.nameTheory}
                      </p>
                    </div>
                  )}

                  <div className="space-y-4">
                    {activePack.sections.map((sec, i) => (
                      <div key={i}>
                        <h5 className="font-display text-lg font-semibold text-stone-900 mb-1">
                          {sec.heading}
                        </h5>
                        <p className="font-reading text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                          {sec.body}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-stone-200 pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-xl font-semibold text-stone-900">
                        50 Trivias — {current.state} {categoryMeta.label} ({activePack.trivias.length})
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          setRevealed(
                            revealed.size === activePack.trivias.length
                              ? new Set()
                              : new Set(activePack.trivias.map((_, idx) => idx))
                          )
                        }
                        className="text-xs font-medium text-amber-900 hover:underline cursor-pointer"
                      >
                        {revealed.size === activePack.trivias.length ? "Hide all" : "Reveal all"}
                      </button>
                    </div>
                    <div className="space-y-3">
                      {activePack.trivias.map((t, idx) => {
                        const isOpen = revealed.has(idx);
                        return (
                          <div key={idx} className="border border-stone-200 bg-[#f7f5f0]/60 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500">
                              #{idx + 1} · {t.title}
                            </p>
                            <p className="font-display text-[15px] font-medium text-stone-900 mt-1">
                              {t.question}
                            </p>
                            {isOpen ? (
                              <div className="mt-2 pt-2 border-t border-stone-200 space-y-1">
                                <p className="text-sm font-semibold text-emerald-900">
                                  Answer: {t.answer}
                                </p>
                                <p className="font-reading text-xs text-stone-700">{t.fact}</p>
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
                                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800 border border-stone-300 bg-white px-2.5 py-1 cursor-pointer"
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
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
