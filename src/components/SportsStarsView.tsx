import React, { useMemo, useState } from "react";
import { Bookmark, ExternalLink, Eye, Loader2, Search, Sparkles } from "lucide-react";
import { SPORTS_PLAYERS_DATA } from "../data/sportsAndAtlasData";
import { generateDeepTopicPack } from "../lib/aiClient";
import { extendedUrlFor, sortAlpha, wikiUrlFor } from "../lib/quizpulseUtils";
import type { DeepTopicPackData, SavedBankItem, SportsPlayerEntry } from "../types/quizpulse";

interface SportsStarsViewProps {
  deepPacks: Record<string, DeepTopicPackData>;
  savedKeys: Set<string>;
  onSaveDeepPack: (key: string, pack: DeepTopicPackData, topic: string, label: string) => void;
  onToggleSave: (item: SavedBankItem) => void;
}

const SPORT_TABS: Array<"All" | SportsPlayerEntry["sport"]> = [
  "All",
  "Chess",
  "Cricket",
  "Football",
];

export const SportsStarsView: React.FC<SportsStarsViewProps> = ({
  deepPacks,
  savedKeys,
  onSaveDeepPack,
  onToggleSave,
}) => {
  const [sportFilter, setSportFilter] = useState<"All" | SportsPlayerEntry["sport"]>("All");
  const [countryFilter, setCountryFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [selectedName, setSelectedName] = useState<string>("");
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  const countries = useMemo(() => {
    const uniq = Array.from(
      new Set(
        SPORTS_PLAYERS_DATA.filter((p) => sportFilter === "All" || p.sport === sportFilter).map(
          (p) => p.country
        )
      )
    );
    return ["All", ...sortAlpha(uniq, (c) => c)];
  }, [sportFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = SPORTS_PLAYERS_DATA.filter((p) => {
      if (sportFilter !== "All" && p.sport !== sportFilter) return false;
      if (countryFilter !== "All" && p.country !== countryFilter) return false;
      if (q && !`${p.name} ${p.country} ${p.sport} ${p.summary}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    return sortAlpha(list, (p) => p.name);
  }, [sportFilter, countryFilter, search]);

  const active = useMemo(
    () => filtered.find((p) => p.name === selectedName) || filtered[0] || null,
    [filtered, selectedName]
  );

  const packKey = active ? `player::${active.sport}::${active.name}` : "";
  const activePack = packKey ? deepPacks[packKey] : undefined;

  const handleGenerate = async (player: SportsPlayerEntry) => {
    const key = `player::${player.sport}::${player.name}`;
    setLoadingKey(key);
    setError(null);
    setRevealed(new Set());
    try {
      const data = await generateDeepTopicPack({
        subject: `${player.name} (${player.sport})`,
        category: `${player.sport} · ${player.country}`,
        includeWriteup: true,
        triviaCount: 50,
        context: `${player.era}. ${player.summary}`,
      });
      onSaveDeepPack(key, data, player.sport, player.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate player trivia pack.");
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-5 space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800 mb-2">
            Country-Wise Legends · 50 Trivias Per Icon
          </p>
          <h2 className="font-display text-3xl font-semibold text-stone-900">
            Sports Stars: Football, Cricket &amp; Chess
          </h2>
          <p className="font-reading text-sm text-stone-600 mt-1.5 max-w-2xl">
            Alphabetical index of {SPORTS_PLAYERS_DATA.length} legends segmented by sport and country. Open any player to read extended links and generate 50 distinct trivias with a full career essay.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {SPORT_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setSportFilter(tab);
                setCountryFilter("All");
                setSelectedName("");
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
            value={countryFilter}
            onChange={(e) => {
              setCountryFilter(e.target.value);
              setSelectedName("");
            }}
            className="px-3 py-1.5 bg-white border border-stone-300 text-xs text-stone-900"
          >
            {countries.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Countries (A–Z)" : c}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player..."
              className="pl-8 pr-3 py-1.5 bg-white border border-stone-300 text-xs text-stone-900 w-48"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 bg-white border border-stone-200 max-h-[72vh] overflow-y-auto divide-y divide-stone-100">
          {filtered.map((p) => {
            const key = `player::${p.sport}::${p.name}`;
            const isSelected = active?.name === p.name && active?.sport === p.sport;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSelectedName(p.name);
                  setError(null);
                  setRevealed(new Set());
                }}
                className={`w-full text-left px-4 py-3 transition cursor-pointer ${
                  isSelected ? "bg-amber-50/80 border-l-2 border-amber-800" : "hover:bg-stone-50"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-stone-500">
                  <span className="font-semibold text-amber-900 uppercase tracking-[0.1em]">
                    {p.sport} · {p.country}
                  </span>
                  <span>{deepPacks[key] ? "50 Qs" : p.era}</span>
                </div>
                <p className="font-display text-[15px] font-semibold text-stone-900 mt-0.5">
                  {p.name}
                </p>
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-8 bg-white border border-stone-200 p-6 space-y-6">
          {!active ? (
            <p className="text-sm text-stone-500">Select a player to inspect.</p>
          ) : (
            <>
              <div className="border-b border-stone-200 pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800">
                    {active.sport} · {active.country} · {active.era}
                  </p>
                  <h3 className="font-display text-3xl font-semibold text-stone-900 mt-1">
                    {active.name}
                  </h3>
                  <p className="font-reading text-sm text-stone-700 mt-2 leading-relaxed">
                    {active.summary}
                  </p>
                  <div className="flex flex-wrap gap-4 mt-3 text-xs font-medium text-amber-900">
                    <a
                      href={wikiUrlFor(active.name, active.sport)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      Wikipedia <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={extendedUrlFor(active.name, `${active.sport} career records`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      Extended Profile <ExternalLink className="w-3 h-3" />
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
                    {activePack ? "Regenerate 50 Trivias" : "Generate Essay + 50 Trivias"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleSave({
                        key: packKey,
                        title: active.name,
                        section: `Sports · ${active.sport}`,
                        detail: `${active.country} (${active.era}) — ${active.summary}`,
                        url: wikiUrlFor(active.name, active.sport),
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-stone-300 text-xs font-medium text-stone-800 cursor-pointer"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${savedKeys.has(packKey) ? "fill-current text-amber-800" : ""}`}
                    />
                    {savedKeys.has(packKey) ? "Saved" : "Save Player"}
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
                        50 Trivias &amp; Questions ({activePack.trivias.length})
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
                        {revealed.size === activePack.trivias.length
                          ? "Hide all"
                          : "Reveal all"}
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
                    Load {active.name}&apos;s 50-trivia pack
                  </p>
                  <p className="font-reading text-xs text-stone-600 mt-1.5 max-w-md mx-auto">
                    Generates a detailed career essay plus 50 answer-hidden trivia questions saved in your browser.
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
