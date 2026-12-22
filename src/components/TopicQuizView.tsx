import React, { useMemo, useState } from "react";
import {
  Bookmark,
  Calendar,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { generateTopicDailyQuiz } from "../lib/aiClient";
import { extendedUrlFor, getTodayStr, wikiUrlFor } from "../lib/quizpulseUtils";
import type { SavedBankItem, TopicDailySet } from "../types/quizpulse";

interface TopicQuizViewProps {
  sets: TopicDailySet[];
  savedKeys: Set<string>;
  onSaveSet: (set: TopicDailySet) => void;
  onDeleteSet: (id: string) => void;
  onToggleSave: (item: SavedBankItem) => void;
}

const SUGGESTIONS = [
  "1969",
  "1947",
  "1991",
  "2024",
  "Greek Mythology",
  "Indian Cinema",
  "Chess",
  "Bengal Renaissance",
  "Renaissance Art",
  "Space Exploration",
  "World War II",
  "Shakespeare",
];

export const TopicQuizView: React.FC<TopicQuizViewProps> = ({
  sets,
  savedKeys,
  onSaveSet,
  onDeleteSet,
  onToggleSave,
}) => {
  const today = getTodayStr();
  const [queryInput, setQueryInput] = useState("");
  const [activeSetId, setActiveSetId] = useState<string>(() => {
    const todaySet = sets.find((s) => s.date === today);
    return todaySet?.id || sets[0]?.id || "";
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [revealAll, setRevealAll] = useState(false);

  const activeSet = useMemo(
    () => sets.find((s) => s.id === activeSetId) || sets[0] || null,
    [sets, activeSetId]
  );

  const todaySetsCount = useMemo(
    () => sets.filter((s) => s.date === today).length,
    [sets, today]
  );

  const revealedCount = useMemo(() => {
    if (!activeSet) return 0;
    return revealAll ? activeSet.questions.length : revealed.size;
  }, [activeSet, revealAll, revealed]);

  const sortedHistory = useMemo(
    () =>
      [...sets].sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          b.setNumber - a.setNumber ||
          b.createdAt.localeCompare(a.createdAt)
      ),
    [sets]
  );

  const runGenerate = async (rawQuery: string, forceNewSet = false) => {
    const clean = rawQuery.trim();
    if (clean.length < 2) {
      setError("Please enter a topic or year (for example: 1971, Chess, or Space Exploration).");
      return;
    }

    const norm = clean.toLowerCase();
    const existingForToday = sets.filter(
      (s) => s.query.toLowerCase() === norm && s.date === today
    );

    // If not forcing a fresh set and today's set already exists for this topic/year, open it immediately
    if (!forceNewSet && existingForToday.length > 0) {
      const latest = existingForToday[0];
      setActiveSetId(latest.id);
      setQueryInput(clean);
      setRevealed(new Set());
      setRevealAll(false);
      setError(null);
      return;
    }

    // Gather all past questions/answers for this topic/year across ALL days so every new day is genuinely new
    const pastForQuery = sets.filter((s) => s.query.toLowerCase() === norm);
    const avoidQuestions = pastForQuery.flatMap((s) =>
      s.questions.map((q) => `${q.question} — ${q.answer}`)
    );
    const nextSetNumber = existingForToday.length + 1;

    setLoading(true);
    setError(null);
    setRevealed(new Set());
    setRevealAll(false);

    try {
      const res = await generateTopicDailyQuiz({
        query: clean,
        date: today,
        setNumber: nextSetNumber,
        avoidQuestions,
      });

      if (!res.questions.length) {
        setError("Could not generate questions for that topic or year. Try a more specific phrase.");
        return;
      }

      const newSet: TopicDailySet = {
        id: `${today}__${norm.replace(/[^a-z0-9]+/g, "-")}__${nextSetNumber}_${Date.now()}`,
        query: clean,
        date: today,
        setNumber: nextSetNumber,
        questions: res.questions,
        createdAt: new Date().toISOString(),
      };

      onSaveSet(newSet);
      setActiveSetId(newSet.id);
      setQueryInput(clean);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate daily questions.");
    } finally {
      setLoading(false);
    }
  };

  const toggleReveal = (idx: number) => {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-200 pb-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800 mb-2">
              10 New Questions Every Day · Answer-Hidden Reveal Box
            </p>
            <h2 className="font-display text-3xl font-semibold text-stone-900">
              Topic &amp; Year Questions
            </h2>
            <p className="font-reading text-sm text-stone-600 max-w-2xl mt-1.5">
              Enter any topic or year below to play a fresh daily set of 10 questions. Every answer stays hidden under a Reveal box until you click it — and each new day avoids previous questions automatically.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-stone-600 shrink-0">
            <div className="px-3.5 py-2 bg-white border border-stone-200 inline-flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-amber-800" />
              <span className="font-semibold text-stone-900 tabular-nums">{today}</span>
            </div>
            <div className="px-3.5 py-2 bg-white border border-stone-200 tabular-nums">
              Sets today: <span className="font-semibold text-stone-900">{todaySetsCount}</span>
            </div>
          </div>
        </div>

        {/* Input Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runGenerate(queryInput, false);
          }}
          className="flex flex-col sm:flex-row gap-2.5 max-w-2xl"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Enter any topic or year (e.g., 1969, Egyptian Gods, Football, 2008)..."
              className="w-full pl-9 pr-3 py-2.5 bg-white border border-stone-300 text-sm text-stone-900 focus:outline-none focus:border-stone-800"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-stone-50 text-xs font-semibold uppercase tracking-[0.14em] transition cursor-pointer shrink-0"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {loading ? "Preparing 10 Qs..." : "Play 10 Questions"}
          </button>
        </form>

        {/* Quick Suggestions */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] uppercase tracking-[0.14em] text-stone-500 font-semibold mr-1">
            Try:
          </span>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={loading}
              onClick={() => {
                setQueryInput(s);
                void runGenerate(s, false);
              }}
              className="px-2.5 py-1 bg-white border border-stone-200 hover:border-stone-500 text-xs text-stone-700 hover:text-stone-900 transition cursor-pointer disabled:opacity-60"
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Active 10-Question Set */}
      {activeSet ? (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800">
                {activeSet.date} · Daily Set #{activeSet.setNumber}
                {activeSet.date === today ? " · Today's Set" : " · Archive"}
              </p>
              <h3 className="font-display text-2xl font-semibold text-stone-900 mt-0.5">
                {activeSet.query} — 10 Questions
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs text-stone-600 tabular-nums px-2.5 py-1.5 bg-white border border-stone-200">
                {revealedCount}/{activeSet.questions.length} revealed
              </span>
              <button
                type="button"
                disabled={loading}
                onClick={() => void runGenerate(activeSet.query, true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-800 hover:bg-amber-900 disabled:opacity-60 text-white text-xs font-semibold transition cursor-pointer"
                title="Generate another fresh set of 10 non-overlapping questions for this topic or year"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                New Set of 10
              </button>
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 bg-white hover:border-stone-600 text-xs font-medium text-stone-800 cursor-pointer"
              >
                {revealAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {revealAll ? "Hide All Answers" : "Reveal All"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {activeSet.questions.map((q, idx) => {
              const isOpen = revealAll || revealed.has(idx);
              const saveKey = `topicq::${activeSet.id}::${idx}`;
              const isSaved = savedKeys.has(saveKey);
              return (
                <article
                  key={`${activeSet.id}-${idx}`}
                  className="bg-white border border-stone-200 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-800">
                        Q{idx + 1} · {q.category || activeSet.query}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleSave({
                            key: saveKey,
                            title: q.answer,
                            section: `Topic Questions · ${activeSet.query}`,
                            detail: `${q.question} — Answer: ${q.answer}. ${q.explanation}`,
                            url: wikiUrlFor(q.wikiTopic || q.answer),
                          })
                        }
                        className={`p-1 cursor-pointer ${
                          isSaved ? "text-amber-800" : "text-stone-400 hover:text-stone-800"
                        }`}
                        aria-label="Save question"
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
                      </button>
                    </div>

                    <p className="font-display text-[17px] font-medium text-stone-900 leading-snug">
                      {q.question}
                    </p>
                  </div>

                  {/* Answer Hidden Under Reveal Box */}
                  <div className="pt-3 border-t border-stone-100">
                    {isOpen ? (
                      <div className="bg-[#f7f5f0] border border-stone-300 p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-800">
                            Answer Revealed
                          </span>
                          {!revealAll && (
                            <button
                              type="button"
                              onClick={() => toggleReveal(idx)}
                              className="text-xs text-stone-500 hover:text-stone-900 cursor-pointer"
                            >
                              Hide
                            </button>
                          )}
                        </div>
                        <p className="font-display text-lg font-semibold text-stone-900">
                          {q.answer}
                        </p>
                        {q.explanation && (
                          <p className="font-reading text-xs text-stone-700 leading-relaxed">
                            {q.explanation}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-amber-900">
                          <a
                            href={wikiUrlFor(q.wikiTopic || q.answer, activeSet.query)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            Wikipedia <ExternalLink className="w-3 h-3" />
                          </a>
                          <a
                            href={extendedUrlFor(q.wikiTopic || q.answer, activeSet.query)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            Extended Reading <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleReveal(idx)}
                        className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-stone-50 text-xs font-semibold uppercase tracking-[0.16em] transition inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Reveal Answer
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="bg-white border border-stone-200 p-10 text-center">
          <p className="font-display text-xl text-stone-800">
            Enter a topic or year to begin today&apos;s 10 questions.
          </p>
          <p className="font-reading text-sm text-stone-600 mt-2 max-w-md mx-auto">
            Try a year like <strong>1969</strong> or <strong>1947</strong>, or any subject like <strong>Egyptian Mythology</strong>, <strong>Cricket</strong>, or <strong>World Cinema</strong>. Every answer stays tucked under a Reveal button.
          </p>
        </div>
      )}

      {/* Daily Archive / History */}
      {sortedHistory.length > 0 && (
        <section className="border-t border-stone-200 pt-6 space-y-3">
          <div className="flex items-baseline justify-between">
            <h4 className="font-display text-xl font-semibold text-stone-900">
              Saved Daily Sets ({sortedHistory.length})
            </h4>
            <span className="text-xs text-stone-500">
              Each new calendar day generates 10 fresh questions
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sortedHistory.map((st) => {
              const selected = activeSet?.id === st.id;
              return (
                <div
                  key={st.id}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 border transition ${
                    selected
                      ? "bg-amber-50/80 border-amber-400"
                      : "bg-white border-stone-200 hover:border-stone-400"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSetId(st.id);
                      setRevealed(new Set());
                      setRevealAll(false);
                    }}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-stone-900 truncate">
                      {st.query} · Set #{st.setNumber}
                    </p>
                    <p className="text-[11px] text-stone-500 tabular-nums">
                      {st.date} · {st.questions.length} Qs
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSet(st.id)}
                    className="p-1 text-stone-400 hover:text-red-700 cursor-pointer shrink-0"
                    aria-label={`Delete ${st.query} set`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
