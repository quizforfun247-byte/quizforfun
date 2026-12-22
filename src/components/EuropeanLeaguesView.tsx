import React, { useMemo, useState } from "react";
import { Bookmark, ExternalLink, Eye, Loader2, Sparkles } from "lucide-react";
import { EUROPEAN_CLUBS_DATA, EUROPEAN_LEAGUES } from "../data/europeanLeaguesData";
import { generateClubDossier } from "../lib/aiClient";
import { extendedUrlFor, sortAlpha, wikiUrlFor } from "../lib/quizpulseUtils";
import type { ClubDossier, EuropeanClubEntry, SavedBankItem } from "../types/quizpulse";

interface EuropeanLeaguesViewProps {
  dossiers: Record<string, ClubDossier>;
  savedKeys: Set<string>;
  onSaveDossier: (id: string, dossier: ClubDossier, club: EuropeanClubEntry) => void;
  onToggleSave: (item: SavedBankItem) => void;
}

export const EuropeanLeaguesView: React.FC<EuropeanLeaguesViewProps> = ({
  dossiers,
  savedKeys,
  onSaveDossier,
  onToggleSave,
}) => {
  const [leagueFilter, setLeagueFilter] = useState<string>("Premier League");
  const [selectedId, setSelectedId] = useState<string>("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  const leagueList = useMemo(() => sortAlpha([...EUROPEAN_LEAGUES], (l) => l), []);

  const clubs = useMemo(
    () =>
      sortAlpha(
        EUROPEAN_CLUBS_DATA.filter((c) => leagueFilter === "All" || c.league === leagueFilter),
        (c) => c.name
      ),
    [leagueFilter]
  );

  const active = useMemo(
    () => clubs.find((c) => c.id === selectedId) || clubs[0] || null,
    [clubs, selectedId]
  );

  const activeDossier = active ? dossiers[active.id] : undefined;

  const handleGenerate = async (club: EuropeanClubEntry) => {
    setLoadingId(club.id);
    setError(null);
    setRevealed(new Set());
    try {
      const data = await generateClubDossier({
        clubName: club.name,
        league: club.league,
        country: club.country,
      });
      onSaveDossier(club.id, data, club);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate club history.");
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800 mb-2">
          Top 5 European Leagues · 50 Clubs Alphabetized
        </p>
        <h2 className="font-display text-3xl font-semibold text-stone-900">
          European Top 5 Leagues
        </h2>
        <p className="font-reading text-sm text-stone-600 mt-1.5 max-w-2xl">
          The 10 greatest clubs from each of Europe&apos;s top 5 leagues — flag, club colors, name origin theory, 500–1,500 word history, and 30 quiz trivias per club.
        </p>

        <div className="flex flex-wrap gap-2 mt-4">
          {["All", ...leagueList].map((lg) => (
            <button
              key={lg}
              type="button"
              onClick={() => {
                setLeagueFilter(lg);
                setSelectedId("");
                setRevealed(new Set());
              }}
              className={`px-3 py-1.5 text-xs font-medium border transition cursor-pointer ${
                leagueFilter === lg
                  ? "bg-stone-900 text-stone-50 border-stone-900"
                  : "bg-white text-stone-700 border-stone-300 hover:border-stone-500"
              }`}
            >
              {lg}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 bg-white border border-stone-200 max-h-[72vh] overflow-y-auto divide-y divide-stone-100">
          {clubs.map((club) => {
            const isSelected = active?.id === club.id;
            return (
              <button
                key={club.id}
                type="button"
                onClick={() => {
                  setSelectedId(club.id);
                  setError(null);
                  setRevealed(new Set());
                }}
                className={`w-full text-left px-4 py-3 transition cursor-pointer ${
                  isSelected ? "bg-amber-50/80 border-l-2 border-amber-800" : "hover:bg-stone-50"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-stone-500">
                  <span>
                    {club.flag} {club.league}
                  </span>
                  <span>{dossiers[club.id] ? "Full dossier" : `Est. ${club.founded}`}</span>
                </div>
                <p className="font-display text-[15px] font-semibold text-stone-900 mt-0.5">
                  {club.name}
                </p>
                <p className="text-xs text-stone-600 mt-0.5 truncate">
                  {club.city} · {club.nickname}
                </p>
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-8 bg-white border border-stone-200 p-6 space-y-6">
          {!active ? (
            <p className="text-sm text-stone-500">Select a club to read its history.</p>
          ) : (
            <>
              <div className="border-b border-stone-200 pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800">
                    {active.flag} {active.country} · {active.league} · Est. {active.founded}
                  </p>
                  <h3 className="font-display text-3xl font-semibold text-stone-900 mt-1">
                    {active.name}
                  </h3>
                  <p className="text-xs text-stone-600 mt-1.5">
                    Stadium: {active.stadium} · Colors: {active.colors} · Nickname: {active.nickname}
                  </p>
                  <div className="mt-3 p-3 bg-[#f7f5f0] border border-stone-200">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
                      Origin of the Name
                    </p>
                    <p className="font-reading text-sm text-stone-800 mt-1">
                      {activeDossier?.nameOrigin || active.nameOrigin}
                    </p>
                  </div>
                  <p className="font-reading text-sm text-stone-700 mt-3 leading-relaxed">
                    {active.summary}
                  </p>
                  <div className="flex flex-wrap gap-4 mt-3 text-xs font-medium text-amber-900">
                    <a
                      href={wikiUrlFor(active.name, "football club")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      Wikipedia <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={extendedUrlFor(active.name, `${active.league} history`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      Extended History <ExternalLink className="w-3 h-3" />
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
                    {activeDossier ? "Regenerate History" : "Full History + 30 Trivias"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleSave({
                        key: `club::${active.id}`,
                        title: active.name,
                        section: `European Football · ${active.league}`,
                        detail: `${active.nameOrigin} ${active.summary}`,
                        url: wikiUrlFor(active.name, "football club"),
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 border border-stone-300 text-xs font-medium text-stone-800 hover:border-stone-500 cursor-pointer"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${savedKeys.has(`club::${active.id}`) ? "fill-current text-amber-800" : ""}`}
                    />
                    {savedKeys.has(`club::${active.id}`) ? "Saved" : "Save Club"}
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
                  {activeDossier.flagSymbolism && (
                    <div className="bg-stone-50 border border-stone-200 p-4">
                      <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500 mb-1">
                        Flag, Crest &amp; Color Symbolism
                      </h4>
                      <p className="font-reading text-sm text-stone-800 leading-relaxed">
                        {activeDossier.flagSymbolism}
                      </p>
                    </div>
                  )}

                  <div className="space-y-4">
                    <h4 className="font-display text-xl font-semibold text-stone-900">
                      Club History
                    </h4>
                    {activeDossier.historySections.map((sec, i) => (
                      <div key={i}>
                        <h5 className="font-display text-base font-semibold text-stone-900 mb-1">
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
                        Club Trivias ({activeDossier.trivias.length})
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
                              #{idx + 1} · {t.title}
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
                    Load {active.name}&apos;s full archival dossier
                  </p>
                  <p className="font-reading text-xs text-stone-600 mt-1.5 max-w-md mx-auto">
                    Generates flag/crest symbolism, a 750–1,350 word club history, and 30 distinct answer-hidden quiz trivias.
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
