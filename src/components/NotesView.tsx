import { useState, type FormEvent } from "react";
import { Bookmark, BookOpen, ExternalLink } from "lucide-react";
import {
  FEATURED_NOTE_AUTHORS,
  TOPIC_WIKI_PAGES,
  TRIVIA_TOPICS,
} from "../data/seedData";
import {
  extendedUrlFor,
  parseWikiNoteBlocks,
  wikiUrlFor,
} from "../lib/quizpulseUtils";
import type { SavedBankItem, StudyNote } from "../types/quizpulse";

interface NotesViewProps {
  activeNote: StudyNote | null;
  isLoading: boolean;
  error: string | null;
  onLoadNote: (topicOrQuery: string) => void;
  isSaved: (key: string) => boolean;
  onToggleSave: (item: SavedBankItem) => void;
}

export function NotesView({
  activeNote,
  isLoading,
  error,
  onLoadNote,
  isSaved,
  onToggleSave,
}: NotesViewProps) {
  const [customQuery, setCustomQuery] = useState("");
  const allTopics = [...TRIVIA_TOPICS.slice(1), ...FEATURED_NOTE_AUTHORS];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const val = customQuery.trim();
    if (!val) return;
    onLoadNote(val);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-stone-900 text-stone-50 rounded-xl p-6 space-y-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-amber-300">
            Comprehensive Study Guides · 500–1,200+ Words
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold">
            In-Depth Topic Notes
          </h2>
          <p className="text-sm text-stone-300 max-w-2xl">
            Select any topic or author below, or enter any subject to generate a structured study guide with Wikipedia and extended reading links.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {allTopics.map((tp) => {
            const active = activeNote?.topic === tp;
            return (
              <button
                key={tp}
                onClick={() => onLoadNote(tp)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-amber-400 text-stone-950 font-semibold"
                    : "bg-stone-800 hover:bg-stone-700 text-stone-100 border border-stone-700"
                }`}
              >
                {tp}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-wrap gap-2.5">
          <input
            type="text"
            value={customQuery}
            onChange={(e) => setCustomQuery(e.target.value)}
            required
            placeholder="Type any topic or author (e.g. 'George Bernard Shaw', 'O. Henry', 'Laws of Cricket')..."
            className="flex-1 min-w-[240px] px-3.5 py-2.5 rounded-lg text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
          <button
            type="submit"
            className="bg-amber-400 hover:bg-amber-300 text-stone-950 font-semibold text-xs px-5 py-2.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Generate Note
          </button>
        </form>
      </div>

      <article className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-6">
        {isLoading ? (
          <div className="py-12 text-center text-sm text-stone-500">
            Fetching comprehensive Wikipedia study notes...
          </div>
        ) : error ? (
          <p className="text-sm text-red-700">{error}</p>
        ) : !activeNote ? (
          <div className="py-12 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-stone-300 mx-auto" />
            <p className="text-sm text-stone-600">
              Select a topic above to load its comprehensive 500+ word study guide.
            </p>
          </div>
        ) : (
          <>
            <header className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-stone-200">
              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900">
                  {activeNote.topic} — Study Guide
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
                  <span className="font-semibold text-emerald-800 tabular-nums">
                    {activeNote.wordCount} words
                  </span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={TOPIC_WIKI_PAGES[activeNote.topic] || wikiUrlFor(activeNote.topic)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-blue-900 hover:underline inline-flex items-center gap-1"
                  >
                    Main Wikipedia
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={extendedUrlFor(activeNote.topic)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-amber-800 hover:underline"
                  >
                    Extended Articles
                  </a>
                </div>
              </div>

              {(() => {
                const key = `note::${activeNote.topic}`;
                const saved = isSaved(key);
                return (
                  <button
                    onClick={() =>
                      onToggleSave({
                        key,
                        title: `Study Note: ${activeNote.topic} (${activeNote.wordCount} words)`,
                        section: "500+ Word Notes",
                        detail: activeNote.sections
                          .map((s) => s.text.slice(0, 900))
                          .join("\n\n"),
                        url: activeNote.sections[0]?.url || "",
                      })
                    }
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      saved
                        ? "bg-amber-50 border-amber-300 text-amber-900"
                        : "bg-white border-stone-300 text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" fill={saved ? "currentColor" : "none"} />
                    {saved ? "Saved to Bank" : "Save Note"}
                  </button>
                );
              })()}
            </header>

            <div className="space-y-8">
              {activeNote.sections.map((sec, idx) => {
                const blocks = parseWikiNoteBlocks(sec.text);
                return (
                  <section
                    key={sec.title}
                    className={idx > 0 ? "pt-6 border-t border-stone-200 space-y-4" : "space-y-4"}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-100">
                      <h3 className="text-xl font-semibold text-stone-900">
                        {sec.title}
                      </h3>
                      <div className="flex items-center gap-4 text-xs font-semibold">
                        <a
                          href={sec.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-800 hover:underline"
                        >
                          Wikipedia Source
                        </a>
                        <a
                          href={extendedUrlFor(sec.title)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-900 hover:underline"
                        >
                          Extended Reading
                        </a>
                      </div>
                    </div>

                    <div className="max-w-3xl space-y-3 font-reading">
                      {blocks.map((b, bIdx) => {
                        if (b.type === "h3") {
                          return (
                            <h4
                              key={bIdx}
                              className="font-display text-lg font-semibold text-stone-900 pt-3 border-b border-stone-100 pb-1"
                            >
                              {b.text}
                            </h4>
                          );
                        }
                        if (b.type === "h4") {
                          return (
                            <h5
                              key={bIdx}
                              className="font-sans text-sm font-semibold text-stone-800 pt-2"
                            >
                              {b.text}
                            </h5>
                          );
                        }
                        return (
                          <p key={bIdx} className="text-[15.5px] leading-[1.8] text-stone-800">
                            {b.text}
                          </p>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>

            {activeNote.matchingTrivias.length > 0 && (
              <section className="pt-6 border-t border-stone-200 space-y-3">
                <h4 className="font-display text-lg font-semibold text-stone-900">
                  Key Quiz Points &amp; Rules to Remember
                </h4>
                <ul className="space-y-2 text-sm text-stone-700 list-disc pl-5 max-w-3xl">
                  {activeNote.matchingTrivias.map((m) => (
                    <li key={`${m.topic}::${m.title}`} className="leading-relaxed">
                      <strong className="text-stone-900">{m.title}:</strong> {m.trivia}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </article>
    </div>
  );
}
