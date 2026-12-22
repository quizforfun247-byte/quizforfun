import { useState } from "react";
import { Check, X } from "lucide-react";
import { QUIZ_TOPICS } from "../data/seedData";
import { buildGroupedQuestions } from "../lib/quizpulseUtils";
import type {
  DailyQuizState,
  FilmItem,
  GameItem,
  MemoriamItem,
  QuizSession,
  TriviaItem,
} from "../types/quizpulse";

interface QuizViewProps {
  dailyState: DailyQuizState;
  onUpdateDailyState: (st: DailyQuizState) => void;
  filmItems: FilmItem[];
  gameItems: GameItem[];
  memItems: MemoriamItem[];
  triviaItems: TriviaItem[];
  onNotify: (text: string, type?: "info" | "error") => void;
}

export function QuizView({
  dailyState,
  onUpdateDailyState,
  filmItems,
  gameItems,
  memItems,
  triviaItems,
  onNotify,
}: QuizViewProps) {
  const [selectedTopic, setSelectedTopic] = useState(QUIZ_TOPICS[0]);
  const [session, setSession] = useState<QuizSession | null>(null);

  const startQuiz = () => {
    if (dailyState.played >= 10) return;
    let pool = buildGroupedQuestions(selectedTopic, {
      filmItems,
      gameItems,
      memItems,
      triviaItems,
    });
    if (pool.length < 4) {
      onNotify(
        `Need at least 4 entries in "${selectedTopic}" — load more in Trivia Hub or play Mixed All Topics.`,
        "error"
      );
      pool = buildGroupedQuestions("Mixed All Topics", {
        filmItems,
        gameItems,
        memItems,
        triviaItems,
      });
    }
    const remaining = Math.max(0, 10 - dailyState.played);
    const questions = [...pool].sort(() => 0.5 - Math.random()).slice(0, remaining);
    setSession({
      topic: selectedTopic,
      index: 0,
      questions,
      answeredCurrent: false,
      chosenIdx: null,
    });
  };

  const answerQuestion = (chosenIdx: number) => {
    if (!session || session.answeredCurrent) return;
    const qObj = session.questions[session.index];
    const isRight = chosenIdx === qObj.correctIdx;
    const nextState: DailyQuizState = {
      ...dailyState,
      played: dailyState.played + 1,
      correct: dailyState.correct + (isRight ? 1 : 0),
    };
    onUpdateDailyState(nextState);
    setSession({
      ...session,
      answeredCurrent: true,
      chosenIdx,
    });
  };

  const nextQuestion = () => {
    if (!session) return;
    if (dailyState.played >= 10 || session.index + 1 >= session.questions.length) {
      setSession(null);
      return;
    }
    setSession({
      ...session,
      index: session.index + 1,
      answeredCurrent: false,
      chosenIdx: null,
    });
  };

  const currentQ = session ? session.questions[session.index] : null;
  const isComplete = dailyState.played >= 10;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-stone-900 text-stone-50 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-emerald-300">
              Hard Mode · Same-Topic Options
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold">
              Daily 10-Question Challenge
            </h2>
            <p className="text-sm text-stone-300 max-w-xl">
              All four options A–D come strictly from the same topic and category so every choice is plausible.
            </p>
          </div>
          <div className="bg-stone-800 border border-stone-700 rounded-lg px-5 py-3 text-center">
            <div className="text-xs text-stone-400">Today&apos;s Progress</div>
            <div className="text-2xl font-bold tabular-nums text-stone-50 mt-0.5">
              {dailyState.played} / 10
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            className="flex-1 min-w-[240px] px-3.5 py-2.5 rounded-lg text-sm text-stone-900 bg-white font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
          >
            {QUIZ_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <button
            onClick={startQuiz}
            disabled={isComplete}
            className="bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-stone-950 font-semibold text-sm px-6 py-2.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Start Today&apos;s Quiz
          </button>
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
        {isComplete && !session?.answeredCurrent ? (
          <div className="text-center py-10 space-y-3">
            <h3 className="text-2xl font-semibold text-stone-900">
              Today&apos;s 10 Questions Complete
            </h3>
            <p className="text-base text-stone-700 tabular-nums">
              Final Score:{" "}
              <strong className="text-emerald-800">{dailyState.correct} / 10</strong>{" "}
              <span className="text-stone-400">·</span> {dailyState.date}
            </p>
            <p className="text-xs text-stone-500">
              Return tomorrow for your next set of 10 daily questions.
            </p>
          </div>
        ) : !currentQ || !session ? (
          <div className="text-center py-10 space-y-2">
            <p className="text-base font-medium text-stone-800">
              Pick any topic above and click <strong>Start Today&apos;s Quiz</strong>.
            </p>
            <p className="text-xs text-stone-500 tabular-nums">
              Every option A–D comes strictly from the same exact topic ·{" "}
              <strong>{10 - dailyState.played}</strong> questions remaining today.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 pb-3 border-b border-stone-200">
              <span>
                Topic: <strong className="text-stone-900">{session.topic}</strong>
              </span>
              <span className="tabular-nums">
                Question {session.answeredCurrent ? dailyState.played : dailyState.played + 1} of 10
                <span className="mx-1.5" aria-hidden="true">·</span>
                Score: <strong className="text-emerald-800">{dailyState.correct}</strong>
              </span>
            </div>

            <h3 className="font-reading text-lg sm:text-xl leading-relaxed text-stone-900">
              {currentQ.prompt}
            </h3>

            <div className="grid grid-cols-1 gap-2.5">
              {currentQ.options.map((opt, idx) => {
                const isRightOpt = idx === currentQ.correctIdx;
                const isChosen = idx === session.chosenIdx;
                let cls =
                  "w-full text-left px-4 py-3.5 rounded-lg border text-sm font-medium transition-colors flex items-center justify-between gap-3 ";
                if (!session.answeredCurrent) {
                  cls +=
                    "border-stone-300 bg-white hover:border-stone-900 hover:bg-stone-50 text-stone-800 cursor-pointer";
                } else if (isRightOpt) {
                  cls += "border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold";
                } else if (isChosen) {
                  cls += "border-red-500 bg-red-50 text-red-950";
                } else {
                  cls += "border-stone-200 bg-stone-50 text-stone-500";
                }

                return (
                  <button
                    key={`${idx}-${opt}`}
                    disabled={session.answeredCurrent}
                    onClick={() => answerQuestion(idx)}
                    className={cls}
                  >
                    <span>
                      <span className="font-semibold mr-2.5 text-stone-500 tabular-nums">
                        {["A", "B", "C", "D"][idx]}.
                      </span>
                      {opt}
                    </span>
                    {session.answeredCurrent && isRightOpt && (
                      <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                    )}
                    {session.answeredCurrent && isChosen && !isRightOpt && (
                      <X className="w-4 h-4 text-red-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {session.answeredCurrent && (
              <div
                className={`rounded-lg p-4 border space-y-2.5 ${
                  session.chosenIdx === currentQ.correctIdx
                    ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                    : "bg-rose-50 border-rose-200 text-rose-950"
                }`}
              >
                <p className="text-sm font-semibold">
                  {session.chosenIdx === currentQ.correctIdx
                    ? "Correct"
                    : `Correct Answer: ${currentQ.answer}`}
                </p>
                <p className="text-xs leading-relaxed opacity-90">{currentQ.info}</p>
                <button
                  onClick={nextQuestion}
                  className="bg-stone-900 hover:bg-stone-800 text-stone-50 text-xs font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
                >
                  {dailyState.played >= 10 ? "Finish Today's Quiz" : "Next Question"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
