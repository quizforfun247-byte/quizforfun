import { useState } from "react";
import { Bookmark, RefreshCw, Search } from "lucide-react";
import { MEMORIAM_SECTIONS } from "../data/seedData";
import { extendedUrlFor } from "../lib/quizpulseUtils";
import type { MemoriamItem, SavedBankItem } from "../types/quizpulse";

interface MemoriamViewProps {
  memItems: MemoriamItem[];
  savedOnly: boolean;
  isSaved: (key: string) => boolean;
  onToggleSave: (item: SavedBankItem) => void;
  onRefreshMemoriam: () => Promise<void>;
}

export function MemoriamView({
  memItems,
  savedOnly,
  isSaved,
  onToggleSave,
  onRefreshMemoriam,
}: MemoriamViewProps) {
  const [activeCat, setActiveCat] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const counts: Record<string, number> = {
    Bengal: 0,
    History: 0,
    India: 0,
    Music: 0,
    Politics: 0,
    Sport: 0,
  };
  for (const m of memItems) {
    for (const c of m.categories) {
      if (counts[c] !== undefined) counts[c] += 1;
    }
  }

  const q = search.trim().toLowerCase();
  const filtered = memItems.filter((m) => {
    if (savedOnly && !isSaved(`mem::${m.url}`)) return false;
    if (activeCat !== "All" && !m.categories.includes(activeCat)) return false;
    if (q && !`${m.title} ${m.summary} ${m.meta_date || ""}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const handleRefresh = async () => {
    setLoading(true);
    try {
      await onRefreshMemoriam();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-stone-900 text-stone-50 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-semibold">
              In Memoriam — Died in 2026
            </h2>
            <p className="text-sm text-stone-300">
              Auto-updates from Wikipedia 2026 Deaths and obituary feeds.
            </p>
          </div>
          <button
            onClick={() => void handleRefresh()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-stone-950 text-xs font-semibold px-4 py-2 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Fetching..." : "Fetch Latest 2026 Deaths"}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MEMORIAM_SECTIONS.map((sec) => {
            const count = sec === "All" ? memItems.length : counts[sec] || 0;
            const active = activeCat === sec;
            return (
              <button
                key={sec}
                onClick={() => setActiveCat(sec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                  active
                    ? "bg-amber-400 text-stone-950 border-amber-400 font-semibold"
                    : "bg-stone-800 text-stone-200 border-stone-700 hover:bg-stone-700"
                }`}
              >
                {sec} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative md:w-1/2">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 2026 personalities..."
            className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.slice(0, 60).map((m) => {
          const key = `mem::${m.url}`;
          const saved = isSaved(key);

          return (
            <div
              key={m.url}
              className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                <span className="font-medium text-amber-800">
                  {m.categories.join(" · ")}
                </span>
                <span>{m.source_name}</span>
              </div>
              {m.meta_date && (
                <div className="text-xs text-stone-600 font-medium">
                  {m.meta_date}
                </div>
              )}
              <h4 className="font-display font-semibold text-lg text-stone-900">
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-amber-800 transition-colors"
                >
                  {m.title}
                </a>
              </h4>
              <p className="text-sm text-stone-600 leading-relaxed flex-1">
                {m.summary}
              </p>
              <div className="pt-3 mt-1 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  onClick={() =>
                    onToggleSave({
                      key,
                      title: m.title,
                      section: "Died in 2026",
                      detail: m.summary,
                      url: m.url,
                    })
                  }
                  className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                    saved
                      ? "bg-amber-50 border-amber-300 text-amber-900"
                      : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" fill={saved ? "currentColor" : "none"} />
                  {saved ? "Saved" : "Save"}
                </button>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-800 hover:underline"
                  >
                    Wiki / News
                  </a>
                  <a
                    href={extendedUrlFor(m.title, "biography 2026")}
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
    </div>
  );
}
