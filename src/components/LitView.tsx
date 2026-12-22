import { useMemo, useState } from "react";
import { Bookmark, BookOpen, ExternalLink, Eye, Loader2, Search, Sparkles, X } from "lucide-react";
import { EXPANDED_WRITERS_CATALOG } from "../data/literatureExpandedData";
import { BENGALI_THEATRE, JNANPITH_TRIVIA, SAHITYA_BENGALI } from "../data/seedData";
import { generateAuthorPack } from "../lib/aiClient";
import { extendedUrlFor, sortAlpha, wikiUrlFor } from "../lib/quizpulseUtils";
import type { AuthorPackData, SavedBankItem, WriterItem } from "../types/quizpulse";

interface LitViewProps {
  savedOnly: boolean;
  authorPacks: Record<string, AuthorPackData>;
  onSaveAuthorPack: (authorName: string, pack: AuthorPackData, writer: WriterItem) => void;
  isSaved: (key: string) => boolean;
  onToggleSave: (item: SavedBankItem) => void;
  onOpenStudyNote: (topic: string) => void;
}

export function LitView({
  savedOnly,
  authorPacks,
  onSaveAuthorPack,
  isSaved,
  onToggleSave,
  onOpenStudyNote,
}: LitViewProps) {
  const [groupFilter, setGroupFilter] = useState<"All" | "Bengali" | "English">("All");
  const [country, setCountry] = useState("All");
  const [century, setCentury] = useState("All");
  const [search, setSearch] = useState("");
  const [activeAuthor, setActiveAuthor] = useState<WriterItem | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<"books" | "questions">("books");
  const [loadingAuthor, setLoadingAuthor] = useState<string | null>(null);
  const [packError, setPackError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  const countries = useMemo(() => {
    const uniq = Array.from(new Set(EXPANDED_WRITERS_CATALOG.map((w) => w.country)));
    return ["All", ...sortAlpha(uniq, (c) => c)];
  }, []);

  const centuries = useMemo(() => {
    const uniq = Array.from(new Set(EXPANDED_WRITERS_CATALOG.map((w) => w.century)));
    return ["All", ...sortAlpha(uniq, (c) => c)];
  }, []);

  const bengaliCount = useMemo(
    () => EXPANDED_WRITERS_CATALOG.filter((w) => w.isBengali).length,
    []
  );
  const englishCount = useMemo(
    () => EXPANDED_WRITERS_CATALOG.filter((w) => w.english && !w.isBengali).length,
    []
  );

  const q = search.trim().toLowerCase();

  const writers = useMemo(() => {
    const filtered = EXPANDED_WRITERS_CATALOG.filter((w) => {
      if (savedOnly && !isSaved(`wr::${w.author}`)) return false;
      if (groupFilter === "Bengali" && !w.isBengali) return false;
      if (groupFilter === "English" && !w.english) return false;
      if (country !== "All" && w.country !== country) return false;
      if (century !== "All" && w.century !== century) return false;
      if (
        q &&
        !`${w.author} ${w.country} ${w.century} ${w.language} ${w.works} ${w.trivia}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
    return sortAlpha(filtered, (w) => w.author);
  }, [savedOnly, isSaved, groupFilter, country, century, q]);

  const jnanpith = useMemo(
    () =>
      sortAlpha(
        JNANPITH_TRIVIA.filter(
          (j) =>
            (!savedOnly || isSaved(`jn::${j.winner}`)) &&
            (!q || `${j.badge} ${j.winner} ${j.work} ${j.trivia}`.toLowerCase().includes(q))
        ),
        (j) => j.winner
      ),
    [savedOnly, isSaved, q]
  );

  const theatre = useMemo(
    () =>
      sortAlpha(
        BENGALI_THEATRE.filter(
          (t) =>
            (!savedOnly || isSaved(`th::${t.play}`)) &&
            (!q || `${t.year} ${t.play} ${t.trivia}`.toLowerCase().includes(q))
        ),
        (t) => t.play
      ),
    [savedOnly, isSaved, q]
  );

  const sahitya = useMemo(
    () =>
      sortAlpha(
        SAHITYA_BENGALI.filter(
          (s) =>
            (!savedOnly || isSaved(`sa::${s.year}::${s.author}`)) &&
            (!q || `${s.year} ${s.author} ${s.book} ${s.trivia}`.toLowerCase().includes(q))
        ),
        (s) => s.author
      ),
    [savedOnly, isSaved, q]
  );

  const handleLoadAuthorPack = async (writer: WriterItem) => {
    setActiveAuthor(writer);
    setPackError(null);
    setRevealed(new Set());
    if (authorPacks[writer.author]) return;
    setLoadingAuthor(writer.author);
    try {
      const pack = await generateAuthorPack({
        author: writer.author,
        country: writer.country,
        century: writer.century,
        language: writer.language,
      });
      onSaveAuthorPack(writer.author, pack, writer);
    } catch (err) {
      setPackError(err instanceof Error ? err.message : "Could not load author pack.");
    } finally {
      setLoadingAuthor(null);
    }
  };

  const activePack = activeAuthor ? authorPacks[activeAuthor.author] : undefined;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-stone-900 text-stone-50 rounded-xl p-6 space-y-4">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.2em] text-amber-300 font-semibold">
            {bengaliCount} Bengali Authors · {englishCount}+ English Authors · Books + 50 Questions Each
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold">
            Literature, Literary Awards &amp; Bengali Theatre
          </h2>
          <p className="text-sm text-stone-300">
            Sorted alphabetically by author, country, century, and language. Open any author to load their bibliography with book summaries, extended links, and 50 quiz questions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] md:max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search authors, books, plays, awards..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["All", "Bengali", "English"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroupFilter(g)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  groupFilter === g
                    ? "bg-amber-400 text-stone-950"
                    : "bg-stone-800 text-stone-200 border border-stone-700 hover:bg-stone-700"
                }`}
              >
                {g === "All"
                  ? `All (${EXPANDED_WRITERS_CATALOG.length})`
                  : g === "Bengali"
                  ? `Bengali (${bengaliCount})`
                  : `English (${EXPANDED_WRITERS_CATALOG.filter((w) => w.english).length})`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Author Pack Modal / Panel */}
      {activeAuthor && (
        <section className="bg-white border-2 border-stone-800 rounded-xl p-6 space-y-5 shadow-md">
          <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800">
                {activeAuthor.country} · {activeAuthor.century} · {activeAuthor.language}
              </p>
              <h3 className="font-display text-3xl font-semibold text-stone-900 mt-1">
                {activeAuthor.author}
              </h3>
              <div className="flex flex-wrap gap-4 mt-2 text-xs font-semibold">
                <a
                  href={wikiUrlFor(activeAuthor.author)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-800 hover:underline inline-flex items-center gap-1"
                >
                  Wikipedia <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={extendedUrlFor(activeAuthor.author, "literature academia essays")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-900 hover:underline inline-flex items-center gap-1"
                >
                  Extended &amp; Academia <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => onOpenStudyNote(activeAuthor.author)}
                  className="text-stone-700 hover:underline cursor-pointer"
                >
                  Open 500+ Word Bio
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveAuthor(null)}
              className="p-1.5 text-stone-500 hover:text-stone-900 cursor-pointer"
              aria-label="Close author pack"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {loadingAuthor === activeAuthor.author && (
            <div className="py-10 text-center space-y-2 text-sm text-stone-700">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-amber-800" />
              <p>
                Compiling {activeAuthor.author}&apos;s bibliography, book summaries, and 50 distinct questions...
              </p>
            </div>
          )}

          {packError && (
            <div className="px-4 py-3 bg-red-50 border border-red-200 text-xs text-red-900">
              {packError}
            </div>
          )}

          {activePack && (
            <div className="space-y-5">
              <p className="font-reading text-sm text-stone-700 leading-relaxed whitespace-pre-line bg-[#f7f5f0] border border-stone-200 p-4">
                {activePack.biography}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSubTab("books")}
                    className={`px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                      activeSubTab === "books"
                        ? "bg-stone-900 text-stone-50 border-stone-900"
                        : "bg-white text-stone-700 border-stone-300"
                    }`}
                  >
                    Books by {activeAuthor.author} ({activePack.books.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab("questions")}
                    className={`px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                      activeSubTab === "questions"
                        ? "bg-stone-900 text-stone-50 border-stone-900"
                        : "bg-white text-stone-700 border-stone-300"
                    }`}
                  >
                    50 Questions &amp; Trivias ({activePack.questions.length})
                  </button>
                </div>

                {activeSubTab === "questions" && (
                  <button
                    type="button"
                    onClick={() =>
                      setRevealed(
                        revealed.size === activePack.questions.length
                          ? new Set()
                          : new Set(activePack.questions.map((_, i) => i))
                      )
                    }
                    className="text-xs font-semibold text-amber-900 hover:underline cursor-pointer"
                  >
                    {revealed.size === activePack.questions.length ? "Hide all" : "Reveal all"}
                  </button>
                )}
              </div>

              {activeSubTab === "books" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sortAlpha(activePack.books, (b) => b.title).map((b) => (
                    <div key={b.title} className="border border-stone-200 bg-[#f7f5f0]/60 p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display text-base font-semibold text-stone-900">
                          {b.title}
                        </h4>
                        <span className="text-xs text-stone-500 tabular-nums shrink-0">{b.year}</span>
                      </div>
                      <p className="font-reading text-xs text-stone-700 leading-relaxed">{b.summary}</p>
                      <div className="flex gap-3 pt-1 text-[11px] font-semibold">
                        <a
                          href={wikiUrlFor(b.title, activeAuthor.author)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-800 hover:underline"
                        >
                          Wiki
                        </a>
                        <a
                          href={extendedUrlFor(b.title, `${activeAuthor.author} summary analysis`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-900 hover:underline"
                        >
                          Extended Summary
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                  {activePack.questions.map((item, idx) => {
                    const isOpen = revealed.has(idx);
                    return (
                      <div key={idx} className="border border-stone-200 bg-[#f7f5f0]/60 p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500">
                          Q{idx + 1} · {item.title}
                        </p>
                        <p className="font-display text-[15px] font-medium text-stone-900 mt-1">
                          {item.question}
                        </p>
                        {isOpen ? (
                          <div className="mt-2 pt-2 border-t border-stone-200 space-y-1">
                            <p className="text-sm font-semibold text-emerald-900">
                              Answer: {item.answer}
                            </p>
                            <p className="font-reading text-xs text-stone-700">{item.fact}</p>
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
              )}
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
              <h3 className="text-xl font-semibold text-stone-900">
                Authors Index A–Z ({writers.length})
              </h3>
              <select
                value={century}
                onChange={(e) => setCentury(e.target.value)}
                className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs text-stone-900"
              >
                {centuries.map((c) => (
                  <option key={c} value={c}>
                    {c === "All" ? "All Centuries (A–Z)" : c}
                  </option>
                ))}
              </select>
            </div>

            {/* Country Sub-Headers */}
            <div className="flex flex-wrap gap-1.5">
              {countries.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCountry(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    country === c
                      ? "bg-stone-900 text-stone-50 border-stone-900"
                      : "bg-white text-stone-700 border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {writers.map((w) => {
                const key = `wr::${w.author}`;
                const saved = isSaved(key);
                const wUrl = wikiUrlFor(w.author);
                const hasPack = Boolean(authorPacks[w.author]);

                return (
                  <div
                    key={`${w.author}::${w.country}`}
                    className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-emerald-800">
                        {w.country} · {w.language}
                      </span>
                      <span className="text-stone-500">{w.century}</span>
                    </div>
                    <h4 className="font-display font-semibold text-base text-stone-900">
                      {w.author}
                    </h4>
                    <p className="text-xs italic text-stone-600 font-reading">
                      Books: {w.works}
                    </p>
                    <p className="text-xs leading-relaxed text-stone-700 flex-1">{w.trivia}</p>
                    <div className="pt-2.5 mt-1 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleSave({
                              key,
                              title: w.author,
                              section: `Literature · ${w.country}`,
                              detail: `${w.works} — ${w.trivia}`,
                              url: wUrl,
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer ${
                            saved
                              ? "bg-amber-50 border-amber-300 text-amber-900"
                              : "bg-white border-stone-200 text-stone-600"
                          }`}
                        >
                          <Bookmark className="w-3 h-3" fill={saved ? "currentColor" : "none"} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleLoadAuthorPack(w)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 text-stone-50 hover:bg-stone-800 font-semibold cursor-pointer whitespace-nowrap"
                        >
                          {hasPack ? <BookOpen className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                          {hasPack ? "Open 50 Qs" : "Books + 50 Qs"}
                        </button>
                      </div>
                      <div className="flex items-center gap-2.5 font-semibold">
                        <button
                          type="button"
                          onClick={() => onOpenStudyNote(w.author)}
                          className="text-stone-800 hover:underline cursor-pointer"
                        >
                          Bio
                        </button>
                        <a
                          href={wUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-800 hover:underline"
                        >
                          Wiki
                        </a>
                        <a
                          href={extendedUrlFor(w.author, "literature academia")}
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

          <section className="space-y-4">
            <h3 className="text-xl font-semibold text-stone-900 pb-3 border-b border-stone-200">
              Jnanpith Award Winners &amp; Trivia (A–Z)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {jnanpith.map((j) => {
                const key = `jn::${j.winner}`;
                const saved = isSaved(key);
                const wUrl = wikiUrlFor(j.winner.split(",")[0].split("&")[0].trim());
                return (
                  <div
                    key={j.badge}
                    className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col gap-2"
                  >
                    <span className="text-xs font-semibold text-amber-800">{j.badge}</span>
                    <h4 className="font-display font-semibold text-base text-stone-900">
                      {j.winner}
                    </h4>
                    <p className="text-xs italic text-stone-600 font-reading">{j.work}</p>
                    <p className="text-xs leading-relaxed text-stone-700 flex-1">{j.trivia}</p>
                    <div className="pt-2.5 mt-1 border-t border-stone-100 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleSave({
                            key,
                            title: `Jnanpith: ${j.winner}`,
                            section: "Jnanpith Award",
                            detail: `${j.work} — ${j.trivia}`,
                            url: wUrl,
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer ${
                          saved
                            ? "bg-amber-50 border-amber-300 text-amber-900"
                            : "bg-white border-stone-200 text-stone-600"
                        }`}
                      >
                        <Bookmark className="w-3 h-3" fill={saved ? "currentColor" : "none"} />
                      </button>
                      <div className="flex items-center gap-3 font-semibold">
                        <a
                          href={wUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-800 hover:underline"
                        >
                          Wiki
                        </a>
                        <a
                          href={extendedUrlFor(j.winner, "Jnanpith Award")}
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

          <section className="space-y-4">
            <h3 className="text-xl font-semibold text-stone-900 pb-3 border-b border-stone-200">
              Famous Bengali Theatre, Plays &amp; Trivia (A–Z)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {theatre.map((t) => {
                const key = `th::${t.play}`;
                const saved = isSaved(key);
                const wUrl = wikiUrlFor(`${t.play.split("—")[0].trim()} Bengali theatre`);
                return (
                  <div
                    key={t.play}
                    className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col gap-2"
                  >
                    <span className="text-xs font-semibold text-stone-500 tabular-nums">
                      {t.year}
                    </span>
                    <h4 className="font-display font-semibold text-base text-stone-900">
                      {t.play}
                    </h4>
                    <p className="text-xs leading-relaxed text-stone-700 flex-1">{t.trivia}</p>
                    <div className="pt-2.5 mt-1 border-t border-stone-100 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleSave({
                            key,
                            title: `${t.play} (${t.year})`,
                            section: "Bengali Theatre",
                            detail: t.trivia,
                            url: wUrl,
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border cursor-pointer ${
                          saved
                            ? "bg-amber-50 border-amber-300 text-amber-900"
                            : "bg-white border-stone-200 text-stone-600"
                        }`}
                      >
                        <Bookmark className="w-3 h-3" fill={saved ? "currentColor" : "none"} />
                      </button>
                      <div className="flex items-center gap-3 font-semibold">
                        <a
                          href={wUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-800 hover:underline"
                        >
                          Wiki
                        </a>
                        <a
                          href={extendedUrlFor(t.play, "Bengali theatre")}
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
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-28 space-y-4">
          <div className="bg-stone-900 text-stone-50 rounded-xl p-5">
            <p className="text-xs text-amber-300 font-medium">Sahitya Akademi · Bengali (A–Z)</p>
            <h3 className="text-xl font-semibold mt-1">
              Bengali Laureates
            </h3>
          </div>
          <div className="space-y-3 lg:max-h-[75vh] lg:overflow-y-auto lg:pr-1">
            {sahitya.map((s) => {
              const key = `sa::${s.year}::${s.author}`;
              const saved = isSaved(key);
              const wUrl = wikiUrlFor(s.author);
              return (
                <div
                  key={key}
                  className="bg-white border border-stone-200 rounded-xl p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-800 tabular-nums">
                      {s.year}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleSave({
                          key,
                          title: `${s.author} (${s.year})`,
                          section: "Sahitya Akademi Bengali",
                          detail: `${s.book} — ${s.trivia}`,
                          url: wUrl,
                        })
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border cursor-pointer ${
                        saved
                          ? "bg-amber-50 border-amber-300 text-amber-900"
                          : "bg-white border-stone-200 text-stone-600"
                      }`}
                    >
                      <Bookmark className="w-3 h-3" fill={saved ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <h4 className="font-display font-semibold text-sm text-stone-900">
                    {s.author}
                  </h4>
                  <p className="text-xs italic text-stone-600 font-reading">{s.book}</p>
                  <p className="text-xs text-stone-700 leading-relaxed">{s.trivia}</p>
                  <div className="flex items-center gap-3 text-xs font-semibold pt-1">
                    <a
                      href={wUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-800 hover:underline"
                    >
                      Wiki
                    </a>
                    <a
                      href={extendedUrlFor(s.author, "Sahitya Akademi Bengali")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-900 hover:underline"
                    >
                      Extended
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
