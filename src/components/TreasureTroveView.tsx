import React, { useMemo, useRef, useState } from "react";
import {
  Bookmark,
  ExternalLink,
  Eye,
  EyeOff,
  FileUp,
  Globe,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import { analyzePptDeck, frameWebsiteUrl, type FramedQuestionRaw } from "../lib/aiClient";
import { parsePresentationFile } from "../lib/pptParser";
import { safeExternalUrl, sortAlpha } from "../lib/quizpulseUtils";
import type { SavedBankItem, TreasureTroveItem } from "../types/quizpulse";

interface TreasureTroveViewProps {
  items: TreasureTroveItem[];
  savedSites: string[];
  existingTitles: string[];
  savedKeys: Set<string>;
  onAddFramedQuestions: (
    rawItems: FramedQuestionRaw[],
    sourceLabel: string,
    defaultSourceUrl?: string
  ) => { added: number; skipped: number };
  onDeleteItem: (id: string) => void;
  onAddSavedSite: (url: string) => void;
  onRemoveSavedSite: (url: string) => void;
  onToggleSave: (item: SavedBankItem) => void;
}

export const TreasureTroveView: React.FC<TreasureTroveViewProps> = ({
  items,
  savedSites,
  existingTitles,
  savedKeys,
  onAddFramedQuestions,
  onDeleteItem,
  onAddSavedSite,
  onRemoveSavedSite,
  onToggleSave,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [siteUrl, setSiteUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [framingUrl, setFramingUrl] = useState(false);
  const [status, setStatus] = useState<{ text: string; tone: "info" | "error" } | null>(null);

  const [topicFilter, setTopicFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [revealAll, setRevealAll] = useState(false);

  const topics = useMemo(() => {
    const uniq = Array.from(new Set(items.map((x) => x.topic).filter(Boolean)));
    return ["All", ...sortAlpha(uniq, (s) => s)];
  }, [items]);

  const sources = useMemo(() => {
    const uniq = Array.from(new Set(items.map((x) => x.sourceLabel).filter(Boolean)));
    return ["All", ...sortAlpha(uniq, (s) => s)];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (topicFilter !== "All" && item.topic !== topicFilter) return false;
      if (sourceFilter !== "All" && item.sourceLabel !== sourceFilter) return false;
      if (
        q &&
        !`${item.question} ${item.answer} ${item.topic} ${item.explanation} ${item.sourceLabel}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
    return sortAlpha(list, (x) => `${x.topic}::${x.question}`);
  }, [items, topicFilter, sourceFilter, search]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setUploading(true);
    setStatus({ text: `Reading "${file.name}" slides and filtering overlaps...`, tone: "info" });
    try {
      const parsed = await parsePresentationFile(file);
      const res = await analyzePptDeck({
        fileName: parsed.fileName,
        slidesText: parsed.text,
        existingTitles,
      });
      if (!res.items.length) {
        setStatus({
          text: `No new non-overlapping quiz questions were found in "${parsed.fileName}".`,
          tone: "info",
        });
      } else {
        const result = onAddFramedQuestions(
          res.items,
          `PPT: ${parsed.fileName}`,
          undefined
        );
        setStatus({
          text: `Analyzed ${parsed.slideCount} slides from "${parsed.fileName}": added ${result.added} unique questions to Treasure Trove & Trivia Hub (${result.skipped} duplicates skipped).`,
          tone: "info",
        });
      }
    } catch (err) {
      setStatus({
        text: err instanceof Error ? err.message : "Could not analyze this presentation.",
        tone: "error",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleFrameSite = async (rawTarget?: string) => {
    const target = (rawTarget ?? siteUrl).trim();
    const safe = safeExternalUrl(target.startsWith("http") ? target : `https://${target}`);
    if (!safe) {
      setStatus({ text: "Please enter a valid http:// or https:// website URL.", tone: "error" });
      return;
    }
    setFramingUrl(true);
    setStatus({ text: `Fetching article from ${safe} and framing questions...`, tone: "info" });
    try {
      const res = await frameWebsiteUrl({ url: safe, existingTitles });
      onAddSavedSite(safe);
      if (!rawTarget) setSiteUrl("");
      if (!res.items.length) {
        setStatus({
          text: `Fetched "${res.articleTitle}" but no fresh non-overlapping questions could be extracted.`,
          tone: "info",
        });
      } else {
        const result = onAddFramedQuestions(
          res.items,
          `Site: ${res.articleTitle || new URL(safe).hostname}`,
          res.sourceUrl || safe
        );
        setStatus({
          text: `Framed "${res.articleTitle}": added ${result.added} questions (${result.skipped} duplicates skipped).`,
          tone: "info",
        });
      }
    } catch (err) {
      setStatus({
        text: err instanceof Error ? err.message : "Failed to frame questions from website.",
        tone: "error",
      });
    } finally {
      setFramingUrl(false);
    }
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-stone-200 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800 mb-2">
          Dedicated Quiz Box · Reveal-to-Answer
        </p>
        <h2 className="font-display text-3xl font-semibold text-stone-900">
          Treasure Trove
        </h2>
        <p className="font-reading text-sm text-stone-600 max-w-2xl mt-2">
          Upload PowerPoint decks (.pptx) or paste any public article URL to extract quizzical questions. Every item is checked for overlap before saving, segregated into its trivia topic with Wikipedia &amp; extended links, and kept answer-hidden until you click Reveal.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PPT Upload Card */}
        <div className="bg-white border border-stone-200 p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500 mb-1.5">
              PowerPoint &amp; Deck Import
            </p>
            <h3 className="font-display text-xl font-semibold text-stone-900">
              Analyze PPTX Quiz Deck
            </h3>
            <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
              Extracts slide text and speaker notes in order (.pptx, plus .txt / .md / .csv quiz sheets), avoids overlapping trivia already in your bank, and routes each question into its designated column.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pptx,.ppt,.txt,.md,.csv,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-stone-900 text-stone-50 text-sm font-medium rounded-sm hover:bg-stone-800 disabled:opacity-60 transition cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileUp className="w-4 h-4" />
              )}
              {uploading ? "Analyzing Deck..." : "Upload PPTX / Quiz File"}
            </button>
            <span className="text-xs text-stone-500">
              Legacy .ppt? Save as .pptx first.
            </span>
          </div>
        </div>

        {/* Custom Site URL Card */}
        <div className="bg-white border border-stone-200 p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500 mb-1.5">
              Custom Website Framer
            </p>
            <h3 className="font-display text-xl font-semibold text-stone-900">
              Add Site &amp; Frame Questions
            </h3>
            <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">
              Paste any public article URL (news, museum, encyclopedia, academic essay). QuizPulse reads the key facts and frames quizzical questions under the right trivia column.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleFrameSite();
            }}
            className="space-y-3"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                placeholder="https://en.wikipedia.org/wiki/..."
                className="flex-1 min-w-0 px-3 py-2 bg-[#f7f5f0] border border-stone-300 text-sm text-stone-900 focus:outline-none focus:border-stone-700"
              />
              <button
                type="submit"
                disabled={framingUrl}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-800 text-white text-sm font-medium rounded-sm hover:bg-amber-900 disabled:opacity-60 transition cursor-pointer shrink-0"
              >
                {framingUrl ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Globe className="w-4 h-4" />
                )}
                Frame
              </button>
            </div>

            {savedSites.length > 0 && (
              <div className="pt-1">
                <p className="text-[11px] uppercase tracking-[0.12em] text-stone-500 font-semibold mb-1.5">
                  Saved Sites ({savedSites.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {sortAlpha(savedSites, (u) => u).map((u) => {
                    let host = u;
                    try {
                      host = new URL(u).hostname.replace(/^www\./, "");
                    } catch {
                      // keep raw
                    }
                    return (
                      <div
                        key={u}
                        className="inline-flex items-center gap-1.5 border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => void handleFrameSite(u)}
                          disabled={framingUrl}
                          className="text-stone-800 hover:text-amber-800 font-medium cursor-pointer"
                          title={`Re-frame questions from ${u}`}
                        >
                          {host}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveSavedSite(u)}
                          className="text-stone-400 hover:text-red-700 cursor-pointer"
                          aria-label={`Remove ${host}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </form>
        </div>
      </div>

      {status && (
        <div
          className={`px-4 py-3 text-sm border ${
            status.tone === "error"
              ? "bg-red-50 border-red-200 text-red-900"
              : "bg-amber-50/70 border-amber-200 text-stone-800"
          }`}
        >
          {status.text}
        </div>
      )}

      {/* Filter & Reveal Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Treasure Trove..."
              className="pl-8 pr-3 py-1.5 bg-white border border-stone-300 text-sm text-stone-900 focus:outline-none focus:border-stone-700 w-56"
            />
          </div>

          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="px-3 py-1.5 bg-white border border-stone-300 text-sm text-stone-900"
          >
            {topics.map((t) => (
              <option key={t} value={t}>
                {t === "All" ? "All Topics (A–Z)" : t}
              </option>
            ))}
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-1.5 bg-white border border-stone-300 text-sm text-stone-900 max-w-[220px]"
          >
            {sources.map((s) => (
              <option key={s} value={s}>
                {s === "All" ? "All Sources" : s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-stone-500">
            {filteredItems.length} cards
          </span>
          <button
            type="button"
            onClick={() => setRevealAll((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 bg-white text-xs font-medium text-stone-800 hover:border-stone-600 cursor-pointer"
          >
            {revealAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {revealAll ? "Hide All Answers" : "Reveal All"}
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white border border-stone-200 p-10 text-center">
          <p className="font-display text-xl text-stone-800">
            Your Treasure Trove is ready.
          </p>
          <p className="font-reading text-sm text-stone-600 mt-2 max-w-md mx-auto">
            Upload a .pptx presentation, frame any website URL above, or click &ldquo;Frame Quiz&rdquo; on headlines inside the News Feed. Every answer stays hidden under a Reveal button.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredItems.map((item) => {
            const isRevealed = revealAll || revealedIds.has(item.id);
            const saveKey = `trove::${item.id}`;
            const isSaved = savedKeys.has(saveKey);
            const safeWiki = safeExternalUrl(item.wikiUrl);
            const safeExt = safeExternalUrl(item.extendedUrl);
            const safeSrc = safeExternalUrl(item.sourceUrl);

            return (
              <article
                key={item.id}
                className="bg-white border border-stone-200 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-800">
                      {item.topic}
                      {item.slideRef ? ` · ${item.slideRef}` : ""}
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleSave({
                            key: saveKey,
                            title: item.answer,
                            section: `Treasure Trove · ${item.topic}`,
                            detail: `${item.question} — Answer: ${item.answer}. ${item.explanation}`,
                            url: item.wikiUrl || item.sourceUrl,
                          })
                        }
                        className={`p-1 cursor-pointer ${
                          isSaved ? "text-amber-800" : "text-stone-400 hover:text-stone-800"
                        }`}
                        aria-label="Save question"
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1 text-stone-400 hover:text-red-700 cursor-pointer"
                        aria-label="Delete question"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="font-display text-[17px] font-medium text-stone-900 leading-snug">
                    {item.question}
                  </p>
                  <p className="text-[11px] text-stone-500 mt-1.5">
                    {item.sourceLabel}
                    {safeSrc && (
                      <>
                        {" · "}
                        <a
                          href={safeSrc}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-stone-800"
                        >
                          Source
                        </a>
                      </>
                    )}
                  </p>
                </div>

                {/* Hidden Answer Reveal Box */}
                <div className="pt-3 border-t border-stone-100 space-y-3">
                  {isRevealed ? (
                    <div className="bg-[#f7f5f0] border border-stone-300 p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-800">
                          Answer Revealed
                        </span>
                        {!revealAll && (
                          <button
                            type="button"
                            onClick={() => toggleReveal(item.id)}
                            className="text-xs text-stone-500 hover:text-stone-900 cursor-pointer"
                          >
                            Hide
                          </button>
                        )}
                      </div>
                      <p className="font-display text-lg font-semibold text-stone-900">
                        {item.answer}
                      </p>
                      {item.explanation && (
                        <p className="font-reading text-xs text-stone-700 leading-relaxed">
                          {item.explanation}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-amber-900">
                        {safeWiki && (
                          <a
                            href={safeWiki}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            Wikipedia <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {safeExt && (
                          <a
                            href={safeExt}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            Extended Reading <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleReveal(item.id)}
                      className="w-full py-2.5 border border-stone-800 bg-stone-900 text-stone-50 text-xs font-semibold uppercase tracking-[0.16em] hover:bg-stone-800 transition inline-flex items-center justify-center gap-2 cursor-pointer"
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
      )}
    </div>
  );
};
