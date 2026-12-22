import React, { useMemo, useState } from "react";
import { Bookmark, ExternalLink, Eye, Loader2, Sparkles } from "lucide-react";
import { CULTURE_FOOD_DATA } from "../data/sportsAndAtlasData";
import { generateDeepTopicPack } from "../lib/aiClient";
import { extendedUrlFor, sortAlpha, wikiUrlFor } from "../lib/quizpulseUtils";
import type { CultureFoodEntry, DeepTopicPackData, SavedBankItem } from "../types/quizpulse";

interface CultureFoodViewProps {
  deepPacks: Record<string, DeepTopicPackData>;
  savedKeys: Set<string>;
  onSaveDeepPack: (key: string, pack: DeepTopicPackData, topic: string, label: string) => void;
  onToggleSave: (item: SavedBankItem) => void;
}

const CATEGORIES: Array<"All" | CultureFoodEntry["category"]> = [
  "All",
  "Business & Brands",
  "Pop Culture",
  "Regional Food",
];

export const CultureFoodView: React.FC<CultureFoodViewProps> = ({
  deepPacks,
  savedKeys,
  onSaveDeepPack,
  onToggleSave,
}) => {
  const [category, setCategory] = useState<"All" | CultureFoodEntry["category"]>("All");
  const [region, setRegion] = useState("All");
  const [selectedId, setSelectedId] = useState<string>("");
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  const regions = useMemo(() => {
    const uniq = Array.from(
      new Set(
        CULTURE_FOOD_DATA.filter((e) => category === "All" || e.category === category).map(
          (e) => e.region
        )
      )
    );
    return ["All", ...sortAlpha(uniq, (r) => r)];
  }, [category]);

  const filtered = useMemo(() => {
    const list = CULTURE_FOOD_DATA.filter((e) => {
      if (category !== "All" && e.category !== category) return false;
      if (region !== "All" && e.region !== region) return false;
      return true;
    });
    return sortAlpha(list, (e) => e.name);
  }, [category, region]);

  const active = useMemo(
    () => filtered.find((e) => e.id === selectedId) || filtered[0] || null,
    [filtered, selectedId]
  );

  const packKey = active ? `culture::${active.id}` : "";
  const activePack = packKey ? deepPacks[packKey] : undefined;

  const triviaTopicFor = (cat: CultureFoodEntry["category"]) => {
    if (cat === "Regional Food") return "Food & Etymology";
    return cat;
  };

  const handleGenerate = async (entry: CultureFoodEntry) => {
    const key = `culture::${entry.id}`;
    setLoadingKey(key);
    setError(null);
    setRevealed(new Set());
    try {
      const data = await generateDeepTopicPack({
        subject: `${entry.name} (${entry.region})`,
        category: `${entry.category} — including Theory Behind the Name`,
        includeWriteup: true,
        triviaCount: 50,
        context: `${entry.nameTheory}. ${entry.overview}`,
      });
      onSaveDeepPack(key, data, triviaTopicFor(entry.category), entry.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate dossier.");
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-5 space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800 mb-2">
            Theory Behind Every Name · 1,500-Word Write-Up + 50 Trivias
          </p>
          <h2 className="font-display text-3xl font-semibold text-stone-900">
            Business, Pop Culture &amp; Regional Food
          </h2>
          <p className="font-reading text-sm text-stone-600 mt-1.5 max-w-2xl">
            Explore global business &amp; brand origins, pop-culture milestones, and regional dishes of India and the world — every entry highlights the etymology and theory behind its name.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCategory(c);
                setRegion("All");
                setSelectedId("");
                setRevealed(new Set());
              }}
              className={`px-3 py-1.5 text-xs font-medium border transition cursor-pointer ${
                category === c
                  ? "bg-stone-900 text-stone-50 border-stone-900"
                  : "bg-white text-stone-700 border-stone-300 hover:border-stone-500"
              }`}
            >
              {c}
            </button>
          ))}
          <select
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              setSelectedId("");
            }}
            className="px-3 py-1.5 bg-white border border-stone-300 text-xs text-stone-900"
          >
            {regions.map((r) => (
              <option key={r} value={r}>
                {r === "All" ? "All Regions (A–Z)" : r}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 bg-white border border-stone-200 max-h-[72vh] overflow-y-auto divide-y divide-stone-100">
          {filtered.map((entry) => {
            const isSelected = active?.id === entry.id;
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
                    {entry.category}
                  </span>
                  <span>{deepPacks[`culture::${entry.id}`] ? "50 Qs" : entry.region}</span>
                </div>
                <p className="font-display text-[15px] font-semibold text-stone-900 mt-0.5">
                  {entry.name}
                </p>
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-8 bg-white border border-stone-200 p-6 space-y-6">
          {!active ? (
            <p className="text-sm text-stone-500">Select an entry.</p>
          ) : (
            <>
              <div className="border-b border-stone-200 pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800">
                    {active.category} · {active.region}
                  </p>
                  <h3 className="font-display text-3xl font-semibold text-stone-900 mt-1">
                    {active.name}
                  </h3>
                  <div className="mt-3 p-3.5 bg-[#f7f5f0] border border-stone-200">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-900">
                      Theory Behind the Name
                    </p>
                    <p className="font-reading text-sm text-stone-800 mt-1 leading-relaxed">
                      {activePack?.nameTheory || active.nameTheory}
                    </p>
                  </div>
                  <p className="font-reading text-sm text-stone-700 mt-3 leading-relaxed">
                    {active.overview}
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
                      href={extendedUrlFor(active.name, "origin etymology history")}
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
                    disabled={loadingKey === packKey}
                    onClick={() => void handleGenerate(active)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-stone-900 text-stone-50 text-xs font-semibold uppercase tracking-[0.12em] rounded-sm hover:bg-stone-800 disabled:opacity-60 cursor-pointer"
                  >
                    {loadingKey === packKey ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {activePack ? "Regenerate Dossier" : "1,500-Word Write-Up + 50 Trivias"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleSave({
                        key: packKey,
                        title: active.name,
                        section: active.category,
                        detail: `Name theory: ${active.nameTheory} ${active.overview}`,
                        url: wikiUrlFor(active.name),
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-stone-300 text-xs font-medium text-stone-800 cursor-pointer"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${savedKeys.has(packKey) ? "fill-current text-amber-800" : ""}`}
                    />
                    {savedKeys.has(packKey) ? "Saved" : "Save Entry"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="px-4 py-3 bg-red-50 border border-red-200 text-xs text-red-900">
                  {error}
                </div>
              )}

              {activePack ? (
                <div className="space-y-6">
                  {activePack.sections.map((sec, i) => (
                    <div key={i}>
                      <h4 className="font-display text-lg font-semibold text-stone-900 mb-1">
                        {sec.heading}
                      </h4>
                      <p className="font-reading text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                        {sec.body}
                      </p>
                    </div>
                  ))}

                  <div className="border-t border-stone-200 pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-xl font-semibold text-stone-900">
                        50 Trivias ({activePack.trivias.length})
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
              ) : (
                <div className="bg-[#f7f5f0] border border-stone-200 p-8 text-center">
                  <p className="font-display text-lg text-stone-800">
                    Load {active.name}&apos;s full write-up &amp; 50 trivias
                  </p>
                  <p className="font-reading text-xs text-stone-600 mt-1.5 max-w-md mx-auto">
                    Generates a 1,000–1,500 word deep-dive covering etymology, history, and 50 distinct quiz trivias.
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
