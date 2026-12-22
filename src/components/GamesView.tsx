import { useState, type FormEvent } from "react";
import { Bookmark, Plus, RefreshCw, Search } from "lucide-react";
import { GAME_FILTERS } from "../data/seedData";
import { extendedUrlFor, wikiUrlFor } from "../lib/quizpulseUtils";
import type { GameItem, SavedBankItem } from "../types/quizpulse";

interface GamesViewProps {
  gameItems: GameItem[];
  savedOnly: boolean;
  isSaved: (key: string) => boolean;
  onToggleSave: (item: SavedBankItem) => void;
  onRefreshGames: () => Promise<void>;
  onAddCustomGame: (title: string) => Promise<void>;
}

export function GamesView({
  gameItems,
  savedOnly,
  isSaved,
  onToggleSave,
  onRefreshGames,
  onAddCustomGame,
}: GamesViewProps) {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [gameInput, setGameInput] = useState("");
  const [loading, setLoading] = useState(false);

  const q = search.trim().toLowerCase();
  const filtered = gameItems.filter((g) => {
    if (savedOnly && !isSaved(`game::${g.title}`)) return false;
    if (filter === "GOTY Winners" && g.tier !== "GOTY") return false;
    if (filter === "AAA Blockbusters" && g.tier !== "AAA" && g.tier !== "GOTY") return false;
    if (filter === "2026 Releases" && g.era !== "2026 Releases") return false;
    if (filter === "Classics" && g.tier !== "Classic") return false;
    if (q && !`${g.title} ${g.studio} ${g.trivia} ${g.year} ${g.tier}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const handleRefresh = async () => {
    setLoading(true);
    try {
      await onRefreshGames();
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const val = gameInput.trim();
    if (!val) return;
    await onAddCustomGame(val);
    setGameInput("");
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="bg-stone-900 text-stone-50 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-amber-300">
              GOTY &amp; AAA Prioritized
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold">
              Famous Video Games
            </h2>
          </div>
          <button
            onClick={() => void handleRefresh()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-stone-950 text-xs font-semibold px-4 py-2 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Fetching..." : "Fetch New 2026 Games"}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {GAME_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                filter === f
                  ? "bg-amber-400 text-stone-950 border-amber-400 font-semibold"
                  : "bg-stone-800 text-stone-200 border-stone-700 hover:bg-stone-700"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search games, GOTY, studios..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <form onSubmit={(e) => void handleAdd(e)} className="md:col-span-6 flex gap-2">
            <input
              type="text"
              value={gameInput}
              onChange={(e) => setGameInput(e.target.value)}
              required
              placeholder="Add any game from Wikipedia..."
              className="flex-1 px-3.5 py-2.5 rounded-lg text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-semibold px-4 py-2.5 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Game
            </button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.slice(0, 90).map((g) => {
          const key = `game::${g.title}`;
          const saved = isSaved(key);
          const wUrl = g.url || wikiUrlFor(`${g.title} video game`);
          const tierLabel =
            g.tier === "GOTY"
              ? "GOTY Winner"
              : g.tier === "AAA"
              ? "AAA Title"
              : g.era;

          return (
            <div
              key={g.title}
              className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`font-semibold ${
                    g.tier === "GOTY"
                      ? "text-amber-800"
                      : g.tier === "AAA"
                      ? "text-blue-900"
                      : "text-stone-600"
                  }`}
                >
                  {tierLabel}
                </span>
                <span className="text-stone-500 tabular-nums">{g.year}</span>
              </div>
              <h4 className="font-display font-semibold text-lg text-stone-900">
                {g.title}
              </h4>
              <p className="text-xs text-stone-500">{g.studio}</p>
              <p className="text-sm text-stone-700 leading-relaxed flex-1 pt-1">
                {g.trivia}
              </p>
              <div className="pt-3 mt-1 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  onClick={() =>
                    onToggleSave({
                      key,
                      title: `${g.title} (${g.year})`,
                      section: "Video Games",
                      detail: g.trivia,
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
                    href={extendedUrlFor(g.title, "video game")}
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
