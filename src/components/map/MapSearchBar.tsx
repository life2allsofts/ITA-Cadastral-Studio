import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Search,
  MapPin,
  X,
  Loader2,
  Navigation,
  Clock,
  ChevronRight,
  Compass,
} from 'lucide-react';
import {
  searchPlace,
  debounce,
  GeoSearchResult,
  GHANA_TOWNS,
} from '../../utils/geoSearch';

interface MapSearchBarProps {
  onLocationSelected: (
    lat: number,
    lon: number,
    name: string,
    boundingBox?: [number, number, number, number]
  ) => void;
  currentLocation?: { lat: number; lon: number };
  className?: string;
  placeholder?: string;
}

interface RecentSearch {
  name: string;
  lat: number;
  lon: number;
  timestamp: number;
}

const RECENT_SEARCHES_KEY = 'ita_cadastral_studio_recent_searches';
const MAX_RECENT = 5;

export const MapSearchBar: React.FC<MapSearchBarProps> = ({
  onLocationSelected,
  className = '',
  placeholder = 'Search town, city or locality in Ghana...',
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [geoLocating, setGeoLocating] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) {
        setRecentSearches(JSON.parse(stored));
      }
    } catch (err) {
      console.warn('Could not load recent searches', err);
    }
  }, []);

  // Save recent searches to localStorage
  const saveRecentSearch = useCallback((search: RecentSearch) => {
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s.name.toLowerCase() !== search.name.toLowerCase());
      const updated = [search, ...filtered].slice(0, MAX_RECENT);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch (err) {
        console.warn('Could not save recent search', err);
      }
      return updated;
    });
  }, []);

  // Debounced search
  const performSearch = useCallback(
    debounce(async (searchQuery: string) => {
      if (searchQuery.trim().length < 2) {
        setResults([]);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      const searchResults = await searchPlace(searchQuery);
      setResults(searchResults);
      setIsSearching(false);
      setSelectedIndex(-1);
    }, 350),
    []
  );

  // Trigger search on query change
  useEffect(() => {
    if (query.trim().length >= 2) {
      setIsSearching(true);
      performSearch(query);
    } else {
      setResults([]);
      setIsSearching(false);
    }
  }, [query, performSearch]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < results.length - 1 ? prev + 1 : prev
      );
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && results[selectedIndex]) {
        handleResultSelect(results[selectedIndex]);
      } else if (results.length > 0) {
        handleResultSelect(results[0]);
      }
    }
  };

  const handleResultSelect = (result: GeoSearchResult) => {
    onLocationSelected(
      result.lat,
      result.lon,
      result.name,
      result.boundingBox
    );

    saveRecentSearch({
      name: result.name,
      lat: result.lat,
      lon: result.lon,
      timestamp: Date.now(),
    });

    setQuery(result.name);
    setIsOpen(false);
    setSelectedIndex(-1);
  };

  const handleRecentSelect = (recent: RecentSearch) => {
    onLocationSelected(recent.lat, recent.lon, recent.name);
    setQuery(recent.name);
    setIsOpen(false);
  };

  const handleTownSelect = (town: { name: string; lat: number; lon: number }) => {
    const boundingBox: [number, number, number, number] = [
      town.lat - 0.04,
      town.lat + 0.04,
      town.lon - 0.04,
      town.lon + 0.04,
    ];
    onLocationSelected(town.lat, town.lon, town.name, boundingBox);
    saveRecentSearch({
      name: town.name,
      lat: town.lat,
      lon: town.lon,
      timestamp: Date.now(),
    });
    setQuery(town.name);
    setIsOpen(false);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setGeoLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoLocating(false);
        const { latitude, longitude } = position.coords;
        onLocationSelected(latitude, longitude, 'My Location');
        setQuery('My Location');
        setIsOpen(false);
      },
      (error) => {
        setGeoLocating(false);
        console.warn('Geolocation lookup notice:', error.message);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Popular Ghana towns to highlight as quick chips
  const popularTowns = [
    { name: 'Tema', lat: 5.6698, lon: -0.0166 },
    { name: 'Mankessim', lat: 5.2667, lon: -1.0167 },
    { name: 'Dawhenya', lat: 5.7833, lon: 0.0500 },
    { name: 'Dodowa', lat: 5.8833, lon: -0.0833 },
    { name: 'Accra', lat: 5.6037, lon: -0.1870 },
    { name: 'Kumasi', lat: 6.6885, lon: -1.6244 },
    { name: 'Prampram', lat: 5.7117, lon: 0.1231 },
    { name: 'Aburi', lat: 5.8478, lon: -0.1744 },
    { name: 'Kasoa', lat: 5.5345, lon: -0.4244 },
    { name: 'Cape Coast', lat: 5.1053, lon: -1.2466 },
    { name: 'Takoradi', lat: 4.8984, lon: -1.7603 },
    { name: 'Tamale', lat: 9.4008, lon: -0.8393 },
  ];

  return (
    <div
      ref={searchContainerRef}
      className={`relative w-full max-w-md ${className}`}
      id="map-town-search-container"
    >
      {/* Search Input Box */}
      <div className="relative group">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none flex items-center justify-center">
          {isSearching ? (
            <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
          ) : (
            <Search className="w-4 h-4 text-amber-400/90 group-focus-within:text-amber-400 transition-colors" />
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full pl-9 pr-20 py-2 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl text-xs sm:text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 transition-all shadow-xl font-medium"
        />

        {/* Right Action Icons */}
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={geoLocating}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-amber-400 disabled:opacity-50 transition-colors cursor-pointer"
            title="Locate my position on map"
          >
            {geoLocating ? (
              <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
            ) : (
              <Navigation className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Floating Dropdown Results Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1.5 bg-slate-900/98 backdrop-blur-md border border-slate-700/90 rounded-2xl shadow-2xl overflow-hidden z-[9999] max-h-[420px] overflow-y-auto search-dropdown animate-in fade-in zoom-in-95 duration-150 divide-y divide-slate-800/60">
          {/* Loading Indicator */}
          {isSearching && (
            <div className="px-4 py-3 flex items-center gap-2.5 text-xs text-amber-300 bg-amber-500/5">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400 shrink-0" />
              <span>Searching locations across Ghana...</span>
            </div>
          )}

          {/* Search Result Matches */}
          {!isSearching && results.length > 0 && (
            <div className="py-1">
              <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Matching Places ({results.length})</span>
                <span className="text-slate-500 font-normal">Press Enter ↵ to zoom</span>
              </div>
              {results.map((result, idx) => (
                <button
                  type="button"
                  key={result.placeId}
                  onClick={() => handleResultSelect(result)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full px-3.5 py-2 flex items-start gap-2.5 text-left transition-colors cursor-pointer ${
                    selectedIndex === idx
                      ? 'bg-amber-500/20 text-white'
                      : 'hover:bg-slate-800/70 text-slate-200'
                  }`}
                >
                  <div className={`mt-0.5 p-1 rounded-md shrink-0 ${selectedIndex === idx ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-amber-400'}`}>
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-100 truncate flex items-center gap-2">
                      <span>{result.name}</span>
                      {result.type && (
                        <span className="px-1.5 py-0.2 bg-slate-800 text-slate-400 text-[9px] rounded uppercase font-mono">
                          {result.type}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {result.displayName}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-mono mt-0.5 flex items-center gap-1.5">
                      <span>{result.lat.toFixed(4)}° N</span>
                      <span className="text-slate-600">•</span>
                      <span>{Math.abs(result.lon).toFixed(4)}° {result.lon < 0 ? 'W' : 'E'}</span>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 shrink-0 mt-1 transition-transform ${selectedIndex === idx ? 'text-amber-400 translate-x-0.5' : 'text-slate-600'}`} />
                </button>
              ))}
            </div>
          )}

          {/* Quick Town Selection & Recent Searches (shown when query is short) */}
          {query.trim().length < 2 && (
            <>
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <div className="py-1">
                  <div className="px-3.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-amber-400" />
                      <span>Recent Searches</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setRecentSearches([]);
                        try {
                          localStorage.removeItem(RECENT_SEARCHES_KEY);
                        } catch {
                          // ignore
                        }
                      }}
                      className="text-[10px] text-slate-500 hover:text-slate-300 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  {recentSearches.map((recent) => (
                    <button
                      type="button"
                      key={`${recent.name}-${recent.timestamp}`}
                      onClick={() => handleRecentSelect(recent)}
                      className="w-full px-3.5 py-1.5 flex items-center gap-2.5 text-left hover:bg-slate-800/60 transition-colors cursor-pointer text-slate-300 hover:text-white"
                    >
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="text-xs font-medium truncate flex-1">{recent.name}</span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {recent.lat.toFixed(3)}°, {recent.lon.toFixed(3)}°
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Quick Popular Ghana Towns Access */}
              <div className="py-2 px-3.5">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                  <Compass className="w-3 h-3 text-amber-400" />
                  <span>Popular Towns in Ghana</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {popularTowns.map((town) => (
                    <button
                      type="button"
                      key={town.name}
                      onClick={() => handleTownSelect(town)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-500/20 text-slate-300 hover:text-amber-300 border border-slate-700/80 hover:border-amber-500/50 text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 shadow-sm"
                    >
                      <span>{town.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* No Results Found */}
          {!isSearching && query.trim().length >= 2 && results.length === 0 && (
            <div className="px-4 py-6 text-center">
              <div className="w-10 h-10 rounded-full bg-slate-800/80 flex items-center justify-center mx-auto mb-2 text-slate-500">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="text-xs font-bold text-slate-200">No locations found for &ldquo;{query}&rdquo;</div>
              <div className="text-[11px] text-slate-400 mt-1 max-w-xs mx-auto">
                Check spelling or pick from the popular Ghana towns list below.
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 mt-3">
                {['Tema', 'Mankessim', 'Dawhenya', 'Dodowa'].map((tName) => {
                  const t = GHANA_TOWNS.find((gt) => gt.name.toLowerCase() === tName.toLowerCase());
                  if (!t) return null;
                  return (
                    <button
                      type="button"
                      key={tName}
                      onClick={() => handleTownSelect(t)}
                      className="px-2.5 py-0.5 rounded-md bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      {tName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MapSearchBar;
