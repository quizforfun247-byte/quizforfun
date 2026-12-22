import React, { useMemo, useState } from "react";
import { Bookmark, ExternalLink, Eye, EyeOff, Loader2, Search, Sparkles } from "lucide-react";
import { MYTHOLOGY_GODS_DATA } from "../data/mythologyData";
import { generateMythologyDossier } from "../lib/aiClient";
import { extendedUrlFor, sortAlpha, wikiUrlFor } from "../lib/quizpulseUtils";
import {
  MYTHOLOGY_TRADITIONS,
  type MythologyDossier,
  type MythologyGodEntry,
  type MythologyTradition,
  type SavedBankItem,
} from "../types/quizpulse";

interface MythologyViewProps {
  dossiers: Record<string, MythologyDossier>;
  savedKeys: Set<string>;
  onSaveDossier: (id: string, dossier: MythologyDossier, god: MythologyGodEntry) => void;
  onToggleSave: (item: SavedBankItem) => void;
}

const TRADITION_SUBTITLES: Record<MythologyTradition, string> = {
  Greek: "Olympians, Titans & Primordials of Mount Olympus",
  Roman: "Deities of the Capitoline Triad, Hearth & Empire",
  Egyptian: "Netjeru of the Nile, Sun Barque & Afterlife",
  Indian: "Vedic Devas, Trimurti, Devi & Sacred Avatars",
};

export const MythologyView: React.FC<MythologyViewProps> = ({
  dossiers,
  savedKeys,
  onSaveDossier,
  onToggleSave,
}) => {
  const [tradition, setTradition] = useState<MythologyTradition>("Greek");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [revealAll, setRevealAll] = useState(false);

  const traditionCounts = useMemo(() => {
    const counts: Record<MythologyTradition, number> = {
      Greek: 0,
      Roman: 0,
      Egyptian: 0,
      Indian: 0,
    };
    for (const g of MYTHOLOGY_GODS_DATA) {
      counts[g.tradition] += 1;
    }
    return counts;
  }, []);

  const filteredGods = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = MYTHOLOGY_GODS_DATA.filter((g) => {
      if (g.tradition !== tradition) return false;
      if (!q) return true;
      return `${g.name} ${g.title} ${g.powers.join(" ")} ${g.symbols.join(" ")} ${g.overview}`
        .toLowerCase()
        .includes(q);
    });
    return sortAlpha(list, (g) => g.name);
  }, [tradition, search]);

  const active = useMemo(
    () => filteredGods.find((g) => g.id === selectedId) || filteredGods[0] || null,
    [filteredGods, selectedId]
  );

  const activeDossier = active ? dossiers[active.id] : undefined;

  const actualWordCount = useMemo(() => {
    if (!activeDossier) return 0;
    const text = [
      activeDossier.powersSummary,
      ...activeDossier.sections.map((s) => `${s.heading} ${s.body}`),
    ].join(" ");
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return words || activeDossier.wordCountEstimate;
  }, [activeDossier]);

  const handleGenerate = async (god: MythologyGodEntry) => {
    setLoadingId(god.id);
    setError(null);
    setRevealed(new Set());
    setRevealAll(false);
    try {
      const data = await generateMythologyDossier({
        name: god.name,
        tradition: god.tradition,
        title: god.title,
        powers: god.powers,
        context: god.overview,
      });
      onSaveDossier(god.id, data, god);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate 1,000-word mythology dossier."
      );
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-5 space-y-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800 mb-2">
            Greek · Roman · Egyptian · Indian · Alphabetical Deities &amp; 1,000-Word Dossiers
          </p>
          <h2 className="font-display text-3xl font-semibold text-stone-900">
            Mythology Archive
          </h2>
          <p className="font-reading text-sm text-stone-600 mt-1.5 max-w-2xl">
            Explore major gods and goddesses arranged alphabetically under Greek, Roman, Egyptian, and Indian mythology — with powers, sacred symbols, 1,000-word lore write-ups, and answer-hidden quiz trivias.
          </p>
        </div>

        {/* 4 Tradition Sub-Heading Tabs */}
        <div className="flex flex-wrap items-center gap-2.5">
          {MYTHOLOGY_TRADITIONS.map((tr) => {
            const isSelected = tradition === tr;
            return (
              <button
                key={tr}
                type="button"
                onClick={() => {
                  setTradition(tr);
                  setSelectedId("");
                  setSearch("");
                  setError(null);
                  setRevealed(new Set());
                  setRevealAll(false);
                }}
                className={`px-3.5 py-2 text-xs font-semibold border transition cursor-pointer ${
                  isSelected
                    ? "bg-stone-900 text-stone-50 border-stone-900"
                    : "bg-white text-stone-700 border-stone-300 hover:border-stone-500"
                }`}
              >
                {tr} Mythology ({traditionCounts[tr]})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-xs font-medium text-stone-600">
            <span className="font-semibold text-stone-900">{tradition} Mythology:</span>{" "}
            {TRADITION_SUBTITLES[tradition]}
          </p>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${tradition} gods or powers...`}
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-stone-700"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Alphabetical Deity Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-stone-200 max-h-[72vh] overflow-y-auto divide-y divide-stone-100">
          {filteredGods.length === 0 ? (
            <p className="p-5 text-xs text-stone-500">
              No {tradition} deities match &ldquo;{search}&rdquo;.
            </p>
          ) : (
            filteredGods.map((god) => {
              const isSelected = active?.id === god.id;
              const hasDossier = Boolean(dossiers[god.id]);
              return (
                <button
                  key={god.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(god.id);
                    setError(null);
                    setRevealed(new Set());
                    setRevealAll(false);
                  }}
                  className={`w-full text-left px-4 py-3 transition cursor-pointer ${
                    isSelected
                      ? "bg-amber-50/80 border-l-2 border-amber-800"
                      : "hover:bg-stone-50"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-stone-500">
                    <span className="font-semibold text-amber-900">{god.tradition}</span>
                    <span>{hasDossier ? "1,000w Ready" : god.powers[0]}</span>
                  </div>
                  <p className="font-display text-[16px] font-semibold text-stone-900 mt-0.5">
                    {god.name}
                  </p>
                  <p className="text-xs text-stone-600 truncate mt-0.5">{god.title}</p>
                </button>
              );
            })
          )}
        </aside>

        {/* Deity Dossier Panel */}
        <section className="lg:col-span-8 bg-white border border-stone-200 p-6 space-y-6">
          {!active ? (
            <p className="text-sm text-stone-500">Select a deity from the alphabetical list.</p>
          ) : (
            <>
              <div className="border-b border-stone-200 pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800">
                    {active.tradition} Mythology · Alphabetical Entry
                  </p>
                  <h3 className="font-display text-3xl font-semibold text-stone-900 mt-1">
                    {active.name}
                  </h3>
                  <p className="font-reading italic text-sm text-stone-600 mt-1">
                    {active.title}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                    <div className="p-3.5 bg-[#f7f5f0] border border-stone-200">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-900 mb-1.5">
                        Powers &amp; Domains
                      </p>
                      <ul className="space-y-1 text-xs text-stone-800 list-disc list-inside">
                        {active.powers.map((pw) => (
                          <li key={pw}>{pw}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3.5 bg-[#f7f5f0] border border-stone-200">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-900 mb-1.5">
                        Sacred Symbols &amp; Attributes
                      </p>
                      <ul className="space-y-1 text-xs text-stone-800 list-disc list-inside">
                        {active.symbols.map((sym) => (
                          <li key={sym}>{sym}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {active.kin && (
                    <p className="text-xs text-stone-600 mt-3">
                      <span className="font-semibold text-stone-800">Lineage:</span> {active.kin}
                    </p>
                  )}

                  <p className="font-reading text-sm text-stone-700 mt-2.5 leading-relaxed">
                    {active.overview}
                  </p>

                  <div className="flex flex-wrap gap-4 mt-3 text-xs font-medium text-amber-900">
                    <a
                      href={wikiUrlFor(active.name, `${active.tradition} mythology`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      Wikipedia <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={extendedUrlFor(active.name, `${active.tradition} mythology powers trivia`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      Extended Reading <ExternalLink className="w-3 h-3" />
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
                    {activeDossier ? "Regenerate 1,000-Word Dossier" : "Generate 1,000-Word Essay"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleSave({
                        key: `myth::${active.id}`,
                        title: `${active.name} (${active.tradition})`,
                        section: `Mythology · ${active.tradition}`,
                        detail: `${active.title}. Powers: ${active.powers.join(", ")}. ${active.overview}`,
                        url: wikiUrlFor(active.name, `${active.tradition} mythology`),
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-stone-300 text-xs font-medium text-stone-800 hover:border-stone-600 cursor-pointer"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${
                        savedKeys.has(`myth::${active.id}`) ? "fill-current text-amber-800" : ""
                      }`}
                    />
                    {savedKeys.has(`myth::${active.id}`) ? "Saved" : "Save Deity"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="px-4 py-3 bg-red-50 border border-red-200 text-xs text-red-900">
                  {error}
                </div>
              )}

              {activeDossier ? (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
                      Full Essay · ~{actualWordCount.toLocaleString()} words
                    </p>
                    <span className="text-xs text-emerald-800 font-medium">
                      {activeDossier.trivias.length} trivias synced to Trivia Hub
                    </span>
                  </div>

                  {activeDossier.powersSummary && (
                    <div className="p-4 bg-amber-50/60 border border-amber-200">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-900 mb-1">
                        Summary of Powers
                      </p>
                      <p className="font-reading text-sm text-stone-800 leading-relaxed">
                        {activeDossier.powersSummary}
                      </p>
                    </div>
                  )}

                  {activeDossier.sections.map((sec, idx) => (
                    <article key={idx}>
                      <h4 className="font-display text-xl font-semibold text-stone-900 mb-1.5">
                        {sec.heading}
                      </h4>
                      <p className="font-reading text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                        {sec.body}
                      </p>
                    </article>
                  ))}

                  <div className="border-t border-stone-200 pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-display text-xl font-semibold text-stone-900">
                        Trivia Around {active.name} ({activeDossier.trivias.length})
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          if (revealAll) {
                            setRevealAll(false);
                            setRevealed(new Set());
                          } else {
                            setRevealAll(true);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-900 hover:underline cursor-pointer"
                      >
                        {revealAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {revealAll ? "Hide All" : "Reveal All"}
                      </button>
                    </div>

                    <div className="space-y-3">
                      {activeDossier.trivias.map((tr, idx) => {
                        const isOpen = revealAll || revealed.has(idx);
                        return (
                          <div key={idx} className="border border-stone-200 bg-[#f7f5f0]/60 p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500">
                              #{idx + 1} · {tr.title}
                            </p>
                            <p className="font-display text-[15px] font-medium text-stone-900 mt-1">
                              {tr.question}
                            </p>
                            {isOpen ? (
                              <div className="mt-2.5 pt-2.5 border-t border-stone-200 space-y-1">
                                <p className="text-sm font-semibold text-emerald-900">
                                  Answer: {tr.answer}
                                </p>
                                <p className="font-reading text-xs text-stone-700 leading-relaxed">
                                  {tr.fact}
                                </p>
                                {!revealAll && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealed((prev) => {
                                        const next = new Set(prev);
                                        next.delete(idx);
                                        return next;
                                      })
                                    }
                                    className="text-[11px] text-stone-500 hover:text-stone-900 pt-1 cursor-pointer"
                                  >
                                    Hide Answer
                                  </button>
                                )}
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
                                className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-50 bg-stone-900 hover:bg-stone-800 px-3 py-1.5 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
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
                    Load {active.name}&apos;s 1,000-word lore essay &amp; trivias
                  </p>
                  <p className="font-reading text-xs text-stone-600 mt-1.5 max-w-md mx-auto">
                    Generates origins, powers, defining myths, temple worship, literary legacy, and 25 answer-hidden quiz trivias saved locally in your browser.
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
