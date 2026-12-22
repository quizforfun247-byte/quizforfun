import React, { useMemo, useRef, useState } from "react";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import {
  Bookmark,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import countriesAtlas from "world-atlas/countries-110m.json";
import { generateCountryAtlasBatch } from "../lib/aiClient";
import { extendedUrlFor, normalizeTextKey, sortAlpha, wikiUrlFor } from "../lib/quizpulseUtils";
import {
  COUNTRY_CATEGORIES,
  type CountryAtlasData,
  type CountryCategory,
  type CountryTriviaItem,
  type SavedBankItem,
} from "../types/quizpulse";

interface WorldMapViewProps {
  countryAtlas: Record<string, CountryAtlasData>;
  savedKeys: Set<string>;
  onSaveCountryAtlas: (country: string, data: CountryAtlasData) => void;
  onToggleSave: (item: SavedBankItem) => void;
}

interface CountryFeature {
  id: string;
  name: string;
  pathD: string;
  centroid: [number, number];
}

const NAME_OVERRIDES: Record<string, string> = {
  "W. Sahara": "Western Sahara",
  "Dem. Rep. Congo": "Democratic Republic of the Congo",
  "Dominican Rep.": "Dominican Republic",
  "Central African Rep.": "Central African Republic",
  "Eq. Guinea": "Equatorial Guinea",
  "Bosnia and Herz.": "Bosnia and Herzegovina",
  "S. Sudan": "South Sudan",
  "Falkland Is.": "Falkland Islands",
  "Solomon Is.": "Solomon Islands",
  "Fr. S. Antarctic Lands": "French Southern and Antarctic Lands",
  "N. Cyprus": "Northern Cyprus",
  "S. Geo. and the Is.": "South Georgia and the South Sandwich Islands",
  "eSwatini": "Eswatini",
  "Macedonia": "North Macedonia",
  "Swaziland": "Eswatini",
  "Congo": "Republic of the Congo",
};

const MAP_WIDTH = 960;
const MAP_HEIGHT = 480;

type TabKey = "General" | CountryCategory;

const ALL_TABS: TabKey[] = ["General", ...COUNTRY_CATEGORIES];

function dedupeItems(items: CountryTriviaItem[]): CountryTriviaItem[] {
  const seen = new Set<string>();
  const out: CountryTriviaItem[] = [];
  for (const item of items) {
    const key = normalizeTextKey(item.title || item.question);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  countryAtlas,
  savedKeys,
  onSaveCountryAtlas,
  onToggleSave,
}) => {
  const { countries, spherePath, countryNames } = useMemo(() => {
    const topology = countriesAtlas as unknown as Topology<{
      countries: GeometryCollection<{ name?: string }>;
    }>;
    const geo = feature(topology, topology.objects.countries);
    const projection = geoNaturalEarth1().fitExtent(
      [
        [10, 10],
        [MAP_WIDTH - 10, MAP_HEIGHT - 10],
      ],
      { type: "Sphere" }
    );
    const pathGen = geoPath(projection);
    const list: CountryFeature[] = [];
    const seenNames = new Set<string>();

    for (const f of geo.features) {
      const rawName = f.properties?.name?.trim();
      if (!rawName || rawName === "Antarctica") continue;
      const name = NAME_OVERRIDES[rawName] || rawName;
      const pathD = pathGen(f) || "";
      if (!pathD) continue;
      const rawCentroid = pathGen.centroid(f);
      const centroid: [number, number] =
        Number.isFinite(rawCentroid[0]) && Number.isFinite(rawCentroid[1])
          ? rawCentroid
          : [MAP_WIDTH / 2, MAP_HEIGHT / 2];
      list.push({
        id: String(f.id ?? name),
        name,
        pathD,
        centroid,
      });
      seenNames.add(name);
    }

    return {
      countries: list,
      spherePath: pathGen({ type: "Sphere" }) || "",
      countryNames: sortAlpha(Array.from(seenNames), (n) => n),
    };
  }, []);

  const [selectedCountry, setSelectedCountry] = useState<string>("India");
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("General");
  const [countrySearch, setCountrySearch] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [sortMode, setSortMode] = useState<"alpha" | "original">("alpha");
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [revealAll, setRevealAll] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragState = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const [loadingLabel, setLoadingLabel] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dossierRef = useRef<HTMLDivElement | null>(null);

  const filteredCountryNames = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return countryNames;
    return countryNames.filter((n) => n.toLowerCase().includes(q));
  }, [countryNames, countrySearch]);

  const currentData: CountryAtlasData | undefined = countryAtlas[selectedCountry];

  const getTabCount = (country: string, tab: TabKey): number => {
    const data = countryAtlas[country];
    if (!data) return 0;
    if (tab === "General") return data.generalTrivias.length;
    return data.categories[tab]?.length || 0;
  };

  const getTotalLoadedFor = (country: string): number => {
    const data = countryAtlas[country];
    if (!data) return 0;
    let total = data.generalTrivias.length;
    for (const cat of COUNTRY_CATEGORIES) {
      total += data.categories[cat]?.length || 0;
    }
    return total;
  };

  const selectCountry = (name: string, scroll = false) => {
    setSelectedCountry(name);
    setError(null);
    setRevealed(new Set());
    setRevealAll(false);
    setItemSearch("");
    if (scroll) {
      window.setTimeout(() => {
        dossierRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const mergeAndSave = (
    country: string,
    base: CountryAtlasData | undefined,
    patch: {
      overview?: string;
      capital?: string;
      region?: string;
      generalAppend?: CountryTriviaItem[];
      category?: CountryCategory;
      categoryItems?: CountryTriviaItem[];
    }
  ): CountryAtlasData => {
    const next: CountryAtlasData = {
      country,
      overview: patch.overview || base?.overview || "",
      capital: patch.capital || base?.capital || "",
      region: patch.region || base?.region || "",
      generalTrivias: patch.generalAppend
        ? dedupeItems([...(base?.generalTrivias || []), ...patch.generalAppend]).slice(0, 100)
        : base?.generalTrivias || [],
      categories: { ...(base?.categories || {}) },
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    if (patch.category && patch.categoryItems) {
      next.categories[patch.category] = dedupeItems(patch.categoryItems).slice(0, 20);
    }
    onSaveCountryAtlas(country, next);
    return next;
  };

  const handleLoadGeneral100 = async (country: string) => {
    setLoadingLabel(`Loading 100 general trivias for ${country}...`);
    setProgress({ done: 0, total: 2 });
    setError(null);
    try {
      let working = countryAtlas[country];
      const b1 = await generateCountryAtlasBatch({
        country,
        mode: "general",
        batch: 1,
      });
      working = mergeAndSave(country, working, {
        overview: b1.overview,
        capital: b1.capital,
        region: b1.region,
        generalAppend: b1.items,
      });
      setProgress({ done: 1, total: 2 });

      const avoid = b1.items.map((x) => x.title);
      const b2 = await generateCountryAtlasBatch({
        country,
        mode: "general",
        batch: 2,
        avoidTitles: avoid,
      });
      mergeAndSave(country, working, {
        generalAppend: b2.items,
      });
      setProgress({ done: 2, total: 2 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load country trivias.");
    } finally {
      setLoadingLabel(null);
      window.setTimeout(() => setProgress(null), 900);
    }
  };

  const handleLoadCategory = async (country: string, cat: CountryCategory) => {
    setLoadingLabel(`Loading 20 ${cat} facts for ${country}...`);
    setError(null);
    try {
      const res = await generateCountryAtlasBatch({
        country,
        mode: "category",
        category: cat,
      });
      mergeAndSave(country, countryAtlas[country], {
        category: cat,
        categoryItems: res.items,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not load ${cat} facts.`);
    } finally {
      setLoadingLabel(null);
    }
  };

  const handleLoadCompletePack = async (country: string) => {
    setError(null);
    const totalTasks = 12; // 2 general batches + 10 category batches
    let done = 0;
    setProgress({ done: 0, total: totalTasks });
    setLoadingLabel(`Building complete ${country} atlas (100 trivias + 10×20)...`);

    try {
      let working = countryAtlas[country];

      // Step 1: General batch 1 (also gets capital, region, overview)
      if ((working?.generalTrivias.length || 0) < 50) {
        const b1 = await generateCountryAtlasBatch({
          country,
          mode: "general",
          batch: 1,
        });
        working = mergeAndSave(country, working, {
          overview: b1.overview,
          capital: b1.capital,
          region: b1.region,
          generalAppend: b1.items,
        });
      }
      done += 1;
      setProgress({ done, total: totalTasks });

      // Step 2: General batch 2 (avoid duplicates from batch 1)
      if ((working?.generalTrivias.length || 0) < 95) {
        const avoid = (working?.generalTrivias || []).map((x) => x.title);
        const b2 = await generateCountryAtlasBatch({
          country,
          mode: "general",
          batch: 2,
          avoidTitles: avoid,
        });
        working = mergeAndSave(country, working, {
          generalAppend: b2.items,
        });
      }
      done += 1;
      setProgress({ done, total: totalTasks });

      // Step 3: Load all 10 categories in small parallel chunks (2 at a time)
      const missingCats = COUNTRY_CATEGORIES.filter(
        (cat) => (working?.categories[cat]?.length || 0) < 15
      );
      done += COUNTRY_CATEGORIES.length - missingCats.length;
      setProgress({ done, total: totalTasks });

      for (let i = 0; i < missingCats.length; i += 2) {
        const chunk = missingCats.slice(i, i + 2);
        setLoadingLabel(`Loading ${chunk.join(" & ")} for ${country}...`);
        const results = await Promise.allSettled(
          chunk.map((cat) =>
            generateCountryAtlasBatch({
              country,
              mode: "category",
              category: cat,
            }).then((res) => ({ cat, items: res.items }))
          )
        );
        for (const r of results) {
          if (r.status === "fulfilled") {
            working = mergeAndSave(country, working, {
              category: r.value.cat,
              categoryItems: r.value.items,
            });
          } else {
            const msg = r.reason instanceof Error ? r.reason.message : "A category failed to load.";
            setError(msg);
          }
          done += 1;
          setProgress({ done, total: totalTasks });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete country pack.");
    } finally {
      setLoadingLabel(null);
      window.setTimeout(() => setProgress(null), 1200);
    }
  };

  const activeItemsRaw: CountryTriviaItem[] = useMemo(() => {
    if (!currentData) return [];
    if (activeTab === "General") return currentData.generalTrivias;
    return currentData.categories[activeTab] || [];
  }, [currentData, activeTab]);

  const activeItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    const filtered = q
      ? activeItemsRaw.filter((it) =>
          `${it.title} ${it.fact} ${it.question} ${it.answer}`.toLowerCase().includes(q)
        )
      : activeItemsRaw;
    return sortMode === "alpha" ? sortAlpha(filtered, (x) => x.title) : filtered;
  }, [activeItemsRaw, itemSearch, sortMode]);

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (zoom <= 1) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setPan({ x: dragState.current.origX + dx, y: dragState.current.origY + dy });
  };

  const handleMouseUp = () => {
    dragState.current.active = false;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const toggleRevealKey = (key: string) => {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const cachedCountriesCount = Object.keys(countryAtlas).length;
  const totalSelectedCount = getTotalLoadedFor(selectedCountry);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-stone-200 pb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-800 mb-2">
            Interactive Global Atlas · 100 Trivias + 10 × 20 Category Facts
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900">
            World Map Explorer
          </h2>
          <p className="font-reading text-sm text-stone-600 mt-1.5 max-w-2xl">
            Click any country on the map — or pick from the alphabetical directory — to unlock 100 country trivias plus 20 facts each across Culture, Dress, Fashion, Films, Food, Geography, Literature, Music, Politics, and Sports.
          </p>
        </div>

        <div className="text-xs text-stone-600 shrink-0">
          {countries.length} countries on map · {cachedCountriesCount} saved locally
        </div>
      </div>

      {/* Interactive SVG Map + Country Index */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-9 bg-white border border-stone-200 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-stone-200 bg-[#f7f5f0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs text-stone-700">
              <span className="font-semibold text-stone-900">
                {hoveredCountry || selectedCountry}
              </span>
              <span className="text-stone-400">·</span>
              <span>
                {getTotalLoadedFor(hoveredCountry || selectedCountry) > 0
                  ? `${getTotalLoadedFor(hoveredCountry || selectedCountry)} cached items`
                  : "Click to explore & generate"}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(z + 0.5, 4))}
                className="p-1.5 bg-white border border-stone-300 text-stone-700 hover:border-stone-600 cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom((z) => {
                    const next = Math.max(z - 0.5, 1);
                    if (next === 1) setPan({ x: 0, y: 0 });
                    return next;
                  });
                }}
                className="p-1.5 bg-white border border-stone-300 text-stone-700 hover:border-stone-600 cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={resetView}
                className="p-1.5 bg-white border border-stone-300 text-stone-700 hover:border-stone-600 cursor-pointer"
                aria-label="Reset map view"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="relative bg-[#edf3f5] select-none overflow-hidden">
            <svg
              viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
              className={`w-full h-auto block ${zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
              role="img"
              aria-label="Interactive world map. Click a country to explore trivias and facts."
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={() => {
                handleMouseUp();
                setHoveredCountry(null);
              }}
            >
              <g
                transform={`translate(${pan.x}, ${pan.y}) translate(${MAP_WIDTH / 2}, ${MAP_HEIGHT / 2}) scale(${zoom}) translate(${-MAP_WIDTH / 2}, ${-MAP_HEIGHT / 2})`}
              >
                <path d={spherePath} fill="#e4edf0" stroke="#cbd5d8" strokeWidth={0.8} />
                {countries.map((c) => {
                  const isSelected = c.name === selectedCountry;
                  const isHovered = c.name === hoveredCountry;
                  const isCached = getTotalLoadedFor(c.name) > 0;

                  let fill = "#ede6d6";
                  if (isCached) fill = "#cde1d3";
                  if (isHovered && !isSelected) fill = "#d9c29c";
                  if (isSelected) fill = "#9a4a1a";

                  return (
                    <path
                      key={c.id}
                      d={c.pathD}
                      fill={fill}
                      stroke={isSelected ? "#431407" : "#a8a29e"}
                      strokeWidth={isSelected ? 1.1 / zoom : 0.45 / zoom}
                      className="transition-colors duration-150"
                      onMouseEnter={() => setHoveredCountry(c.name)}
                      onClick={() => selectCountry(c.name, true)}
                    >
                      <title>{c.name}</title>
                    </path>
                  );
                })}
              </g>
            </svg>

            <div className="px-4 py-2 border-t border-stone-200 bg-white/95 flex flex-wrap items-center justify-between gap-3 text-[11px] text-stone-600">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-[#9a4a1a] border border-stone-700 inline-block" />
                  Selected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-[#cde1d3] border border-stone-400 inline-block" />
                  Cached locally
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-[#ede6d6] border border-stone-400 inline-block" />
                  Unexplored
                </span>
              </div>
              <span>Drag to pan when zoomed · Click any nation</span>
            </div>
          </div>
        </div>

        {/* Alphabetical Country Directory */}
        <aside className="lg:col-span-3 bg-white border border-stone-200 flex flex-col max-h-[540px]">
          <div className="p-3 border-b border-stone-200 bg-[#f7f5f0] space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-600">
              Countries (A–Z)
            </p>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder="Find any country..."
                className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-stone-700"
              />
            </div>
          </div>
          <div className="overflow-y-auto divide-y divide-stone-100 flex-1">
            {filteredCountryNames.map((name) => {
              const isSelected = name === selectedCountry;
              const count = getTotalLoadedFor(name);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => selectCountry(name, true)}
                  className={`w-full text-left px-3.5 py-2 flex items-center justify-between gap-2 text-xs transition cursor-pointer ${
                    isSelected
                      ? "bg-stone-900 text-stone-50 font-semibold"
                      : "text-stone-800 hover:bg-amber-50/70"
                  }`}
                >
                  <span className="truncate">{name}</span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] tabular-nums shrink-0 ${
                        isSelected ? "text-amber-300" : "text-emerald-800 font-semibold"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Selected Country Dossier */}
      <section ref={dossierRef} className="bg-white border border-stone-200 p-6 space-y-6">
        <div className="border-b border-stone-200 pb-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-800">
              {currentData?.region ? `${currentData.region} · ` : ""}
              {currentData?.capital ? `Capital: ${currentData.capital} · ` : ""}
              Country Dossier ({totalSelectedCount}/300 loaded)
            </p>
            <h3 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900">
              {selectedCountry}
            </h3>
            {currentData?.overview ? (
              <p className="font-reading text-sm text-stone-700 leading-relaxed">
                {currentData.overview}
              </p>
            ) : (
              <p className="font-reading text-sm text-stone-600 leading-relaxed">
                Generate 100 general trivias and 20 specialized facts &amp; quiz questions each for Culture, Dress, Fashion, Films, Food, Geography, Literature, Music, Politics, and Sports.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-amber-900">
              <a
                href={wikiUrlFor(selectedCountry)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                Wikipedia <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={extendedUrlFor(selectedCountry, "history culture trivia")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                Extended Reading <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
            <button
              type="button"
              disabled={Boolean(loadingLabel)}
              onClick={() => void handleLoadCompletePack(selectedCountry)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-stone-900 text-stone-50 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-stone-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {loadingLabel ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Load Full 300-Item Pack
            </button>
            <button
              type="button"
              disabled={Boolean(loadingLabel)}
              onClick={() =>
                activeTab === "General"
                  ? void handleLoadGeneral100(selectedCountry)
                  : void handleLoadCategory(selectedCountry, activeTab)
              }
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-stone-300 bg-[#f7f5f0] text-stone-900 text-xs font-medium hover:border-stone-600 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              {activeTab === "General"
                ? `Generate 100 General Trivias`
                : `Generate 20 ${activeTab} Facts`}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        {(loadingLabel || progress) && (
          <div className="bg-amber-50/70 border border-amber-200 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-stone-800">
              <span className="inline-flex items-center gap-2 font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-800" />
                {loadingLabel || "Completed"}
              </span>
              {progress && (
                <span className="tabular-nums font-semibold">
                  {progress.done} / {progress.total} batches
                </span>
              )}
            </div>
            {progress && (
              <div className="w-full h-1.5 bg-amber-100 overflow-hidden">
                <div
                  className="h-full bg-amber-800 transition-all duration-300"
                  style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
                />
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="px-4 py-3 bg-red-50 border border-red-200 text-xs text-red-900">
            {error}
          </div>
        )}

        {/* Sub-Headers: General (100) + 10 Categories (20 each, A–Z) */}
        <div className="flex flex-wrap gap-2">
          {ALL_TABS.map((tab) => {
            const count = getTabCount(selectedCountry, tab);
            const target = tab === "General" ? 100 : 20;
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab);
                  setItemSearch("");
                  setRevealed(new Set());
                  setRevealAll(false);
                }}
                className={`px-3 py-1.5 text-xs font-medium border transition cursor-pointer whitespace-nowrap tabular-nums ${
                  active
                    ? "bg-stone-900 text-stone-50 border-stone-900 font-semibold"
                    : count > 0
                    ? "bg-emerald-50/70 text-emerald-950 border-emerald-200 hover:border-emerald-400"
                    : "bg-white text-stone-700 border-stone-300 hover:border-stone-500"
                }`}
              >
                {tab === "General" ? "General Trivias" : tab} ({count}/{target})
              </button>
            );
          })}
        </div>

        {/* Filter / Sort / Reveal Toolbar */}
        {activeItemsRaw.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-stone-100">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  placeholder={`Search ${activeTab}...`}
                  className="pl-8 pr-3 py-1.5 bg-[#f7f5f0] border border-stone-300 text-xs text-stone-900 w-52 focus:outline-none focus:border-stone-700"
                />
              </div>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as "alpha" | "original")}
                className="px-2.5 py-1.5 bg-white border border-stone-300 text-xs text-stone-800"
              >
                <option value="alpha">Sort: A–Z</option>
                <option value="original">Sort: Original</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setRevealAll((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 bg-white text-xs font-medium text-stone-800 hover:border-stone-600 cursor-pointer"
            >
              {revealAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {revealAll ? "Hide All Answers" : "Reveal All Answers"}
            </button>
          </div>
        )}

        {/* Items Grid */}
        {activeItems.length === 0 ? (
          <div className="bg-[#f7f5f0] border border-stone-200 p-10 text-center space-y-2">
            <p className="font-display text-xl text-stone-800">
              {activeItemsRaw.length > 0
                ? "No entries match your search."
                : `${selectedCountry} — ${activeTab === "General" ? "100 General Trivias" : `20 ${activeTab} Facts`}`}
            </p>
            {activeItemsRaw.length === 0 && (
              <p className="font-reading text-xs text-stone-600 max-w-md mx-auto">
                Click <strong>Generate {activeTab === "General" ? "100 General Trivias" : `20 ${activeTab} Facts`}</strong> above, or use <strong>Load Full 300-Item Pack</strong> to fetch all 100 trivias and every category in one pass.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeItems.map((item, idx) => {
              const itemKey = `atlas::${selectedCountry}::${activeTab}::${item.title}`;
              const isOpen = revealAll || revealed.has(itemKey);
              const saved = savedKeys.has(itemKey);
              const wUrl = wikiUrlFor(item.wikiTopic || `${item.title} ${selectedCountry}`);
              const extUrl = extendedUrlFor(item.title, `${selectedCountry} ${activeTab}`);

              return (
                <article
                  key={`${itemKey}::${idx}`}
                  className="bg-[#f7f5f0]/65 border border-stone-200 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-900">
                        #{idx + 1} · {item.title}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleSave({
                            key: itemKey,
                            title: `${selectedCountry}: ${item.title}`,
                            section: `World Map · ${activeTab}`,
                            detail: `${item.fact} — Q: ${item.question} A: ${item.answer}`,
                            url: wUrl,
                          })
                        }
                        className={`p-1 cursor-pointer shrink-0 ${
                          saved ? "text-amber-800" : "text-stone-400 hover:text-stone-800"
                        }`}
                        aria-label="Save item"
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-current" : ""}`} />
                      </button>
                    </div>

                    <p className="font-reading text-xs text-stone-700 leading-relaxed">
                      {item.fact}
                    </p>

                    <p className="font-display text-[15px] font-medium text-stone-900 leading-snug pt-1">
                      {item.question}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-stone-200/80 space-y-2.5">
                    {isOpen ? (
                      <div className="bg-white border border-stone-200 px-3 py-2 flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-emerald-900">
                          Answer: {item.answer}
                        </p>
                        {!revealAll && (
                          <button
                            type="button"
                            onClick={() => toggleRevealKey(itemKey)}
                            className="text-[11px] text-stone-500 hover:text-stone-900 cursor-pointer shrink-0"
                          >
                            Hide
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleRevealKey(itemKey)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800 border border-stone-300 bg-white px-2.5 py-1 hover:border-stone-600 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        Reveal Answer
                      </button>
                    )}

                    <div className="flex items-center gap-4 text-[11px] font-medium text-amber-900">
                      <a
                        href={wUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        Wikipedia <ExternalLink className="w-3 h-3" />
                      </a>
                      <a
                        href={extUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        Extended <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
