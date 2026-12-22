import React from "react";
import { ExternalLink, RotateCcw, X } from "lucide-react";
import { safeExternalUrl } from "../lib/quizpulseUtils";
import type { DailyReadState } from "../types/quizpulse";

interface ReadTickerModalProps {
  open: boolean;
  readState: DailyReadState;
  onClose: () => void;
  onReset: () => void;
}

export const ReadTickerModal: React.FC<ReadTickerModalProps> = ({
  open,
  readState,
  onClose,
  onReset,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="read-ticker-title"
    >
      <div className="bg-[#f7f5f0] border border-stone-300 w-full max-w-lg max-h-[82vh] flex flex-col shadow-xl">
        <div className="flex items-start justify-between p-5 border-b border-stone-200">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-amber-800 font-semibold">
              Daily Reading Ticker · {readState.date}
            </p>
            <h2
              id="read-ticker-title"
              className="font-display text-2xl font-semibold text-stone-900 mt-1"
            >
              {readState.urls.length} {readState.urls.length === 1 ? "Article" : "Articles"} Read Today
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-stone-500 hover:text-stone-900 p-1 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 space-y-3">
          {readState.entries.length === 0 ? (
            <p className="font-reading text-sm text-stone-600 py-6 text-center">
              Click any headline&apos;s &ldquo;Read article&rdquo; link in the News Feed to increment your daily reading ticker.
            </p>
          ) : (
            readState.entries.map((entry, idx) => {
              const safeUrl = safeExternalUrl(entry.url);
              return (
                <div
                  key={`${entry.url}-${idx}`}
                  className="bg-white border border-stone-200 p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-stone-500 mb-1">
                      {entry.source} · {entry.readAt}
                    </p>
                    <p className="font-display text-[15px] font-medium text-stone-900 leading-snug">
                      {entry.title}
                    </p>
                  </div>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-stone-500 hover:text-stone-900 shrink-0 p-1"
                      aria-label="Open article"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-stone-200 flex items-center justify-between bg-stone-100/70">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Today&apos;s Count
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-stone-900 text-stone-50 text-xs font-medium rounded-sm hover:bg-stone-800 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
