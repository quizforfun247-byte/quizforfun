import { useState } from "react";
import { Bookmark, Search } from "lucide-react";
import { DECADES, MUSIC_CATALOG } from "../data/seedData";
import { extendedUrlFor, wikiUrlFor } from "../lib/quizpulseUtils";
import type { SavedBankItem } from "../types/quizpulse";

interface MusicViewProps {
  savedOnly: boolean;
  isSaved: (key: string) => boolean;
  onToggleSave: (item: SavedBankItem) => void;
}

export function MusicView({ savedOnly, isSaved, onToggleSave }: MusicViewProps) {
  const [decade, setDecade] = useState("All");
  const [search, setSearch] = useState("");

  const q = search.trim().toLowerCase();
  const filtered = MUSIC_CATALOG.filter((m) => {
    if (savedOnly && !isSaved(`music::${m.title}`)) return false;
    if (decade !== "All" && m.decade !== decade) return false;
    if (q && !`${m.title} ${m.region} ${m.trivia}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-stone-900 text-stone-50 rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-semibold">
            Music &amp; Bands Across Decades (1930s–2020s)
          </h2>
          <p className="text-sm text-stone-300">
            Global bands, rock and jazz revolutions, Indian classical, and Bengal icons.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DECADES.map((d) => (
            <button
              key={d}
              onClick={() => setDecade(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                decade === d
                  ? "bg-amber-400 text-stone-950 border-amber-400 font-semibold"
                  : "bg-stone-800 text-stone-200 border-stone-700 hover:bg-stone-700"
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="relative md:w-1/2">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search band, singer, raga, trivia..."
            className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((m) => {
          const key = `music::${m.title}`;
          const saved = isSaved(key);
          const wUrl = wikiUrlFor(m.title);

          return (
            <div
              key={m.title}
              className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-800 tabular-nums">
                  {m.decade}
                </span>
                <span className="text-stone-500">{m.region}</span>
              </div>
              <h4 className="font-display font-semibold text-lg text-stone-900">
                {m.title}
              </h4>
              <p className="text-sm text-stone-700 leading-relaxed flex-1">
                {m.trivia}
              </p>
              <div className="pt-3 mt-1 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  onClick={() =>
                    onToggleSave({
                      key,
                      title: m.title,
                      section: `Music · ${m.decade}`,
                      detail: m.trivia,
                      url: wUrl,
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
                    href={wUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-800 hover:underline"
                  >
                    Wiki
                  </a>
                  <a
                    href={extendedUrlFor(m.title, "music history")}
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
