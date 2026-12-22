import { useState } from "react";
import { Bookmark, RefreshCw, Search } from "lucide-react";
import { DECADES } from "../data/seedData";
import { extendedUrlFor, wikiUrlFor } from "../lib/quizpulseUtils";
import type { FilmItem, SavedBankItem } from "../types/quizpulse";

interface FilmsViewProps {
  filmItems: FilmItem[];
  savedOnly: boolean;
  isSaved: (key: string) => boolean;
  onToggleSave: (item: SavedBankItem) => void;
  onFetchMoreFilms: (
    industry: "all" | "hollywood" | "bollywood",
    decade: string
  ) => Promise<void>;
}

export function FilmsView({
  filmItems,
  savedOnly,
  isSaved,
  onToggleSave,
  onFetchMoreFilms,
}: FilmsViewProps) {
  const [industry, setIndustry] = useState<"all" | "hollywood" | "bollywood">("all");
  const [decade, setDecade] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const q = search.trim().toLowerCase();
  const filtered = filmItems.filter((f) => {
    if (savedOnly && !isSaved(`film::${f.industry}::${f.title}`)) return false;
    if (industry !== "all" && f.industry !== industry) return false;
    if (decade !== "All" && f.decade !== decade) return false;
    if (q && !`${f.title} ${f.director} ${f.trivia} ${f.year}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const handleFetchMore = async () => {
    setLoading(true);
    try {
      await onFetchMoreFilms(industry, decade);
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
              Cinema Vault: Hollywood &amp; Bollywood (1930s–2020s)
            </h2>
            <p className="text-sm text-stone-300">
              Classics from every decade since 1930 with Wikipedia and extended reading links.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "hollywood", "bollywood"] as const).map((ind) => (
              <button
                key={ind}
                onClick={() => setIndustry(ind)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  industry === ind
                    ? "bg-amber-400 text-stone-950"
                    : "bg-stone-800 text-stone-200 border border-stone-700 hover:bg-stone-700"
                }`}
              >
                {ind === "all" ? "All Films" : ind === "hollywood" ? "Hollywood" : "Bollywood"}
              </button>
            ))}
            <button
              onClick={() => void handleFetchMore()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-white text-stone-900 disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              {loading ? "Loading..." : "More from Wiki"}
            </button>
          </div>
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
            placeholder="Search film, director, year, trivia..."
            className="w-full pl-9 pr-3 py-2.5 rounded-lg text-sm text-stone-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((f) => {
          const key = `film::${f.industry}::${f.title}`;
          const saved = isSaved(key);
          const wUrl = wikiUrlFor(`${f.title} ${f.year} film`);

          return (
            <div
              key={`${f.industry}::${f.title}::${f.year}`}
              className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span
                  className={`font-semibold ${
                    f.industry === "hollywood" ? "text-blue-900" : "text-amber-800"
                  }`}
                >
                  {f.industry === "hollywood" ? "Hollywood" : "Bollywood"} · {f.decade}
                </span>
                <span className="text-stone-500 tabular-nums">{f.year}</span>
              </div>
              <h4 className="font-display font-semibold text-base text-stone-900">
                {f.title}
              </h4>
              <p className="text-xs text-stone-500">Dir. {f.director}</p>
              <p className="text-xs leading-relaxed text-stone-700 flex-1 pt-1">
                {f.trivia}
              </p>
              <div className="pt-3 mt-1 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  onClick={() =>
                    onToggleSave({
                      key,
                      title: `${f.title} (${f.year})`,
                      section: `Films · ${f.decade}`,
                      detail: `Dir: ${f.director} — ${f.trivia}`,
                      url: wUrl,
                    })
                  }
                  className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg border transition-colors cursor-pointer ${
                    saved
                      ? "bg-amber-50 border-amber-300 text-amber-900"
                      : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" fill={saved ? "currentColor" : "none"} />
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
                    href={extendedUrlFor(`${f.title} ${f.year}`, "film review")}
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
