import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
// IMPORTANT: This fixes the dark screen!
import { MapDataset, AppSettings, BasemapStyle, MapPoint } from '../types';
import { wgs84ToGhanaGrid } from '../utils/ghanaGrid';
import { 
  Layers, Compass, Crosshair, MapPin, Maximize2, Download, 
  Plus, Minus, RefreshCw, Eye, EyeOff 
} from 'lucide-react';

// Fix Leaflet default icon issue (optional but recommended)
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface InteractiveMapProps {
  dataset: MapDataset;
  settings: AppSettings;
  onSelectPoint?: (point: MapPoint) => void;
  selectedPointId?: string;
  onOpenExportModal?: () => void;
  className?: string;
}

const BASEMAP_TILES: Record<BasemapStyle, { url: string; attribution: string; subdomains?: string[] }> = {
  'carto-dark': {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: ['a', 'b', 'c', 'd'],
  },
  'carto-light': {
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: ['a', 'b', 'c', 'd'],
  },
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    subdomains: ['a', 'b', 'c'],
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
  },
  topo: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
    subdomains: ['a', 'b', 'c'],
  },
};

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  dataset,
  settings,
  onSelectPoint,
  selectedPointId,
  onOpenExportModal,
  className = '',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const linesGroupRef = useRef<L.LayerGroup | null>(null);
  const isInitializedRef = useRef<boolean>(false);

  // Live HUD Cursor state
  const [cursorPos, setCursorPos] = useState<{
    lat: number;
    lon: number;
    eastingFt: number;
    northingFt: number;
  } | null>(null);

  // Active basemap selection
  const [currentBasemap, setCurrentBasemap] = useState<BasemapStyle>(settings.defaultBasemap || 'carto-dark');
  const [controlsOpen, setControlsOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(true);
  const [isMapReady, setIsMapReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const MAP_STYLES = [
    { id: 'carto-dark' as BasemapStyle, label: 'Dark Mode', icon: '🌙' },
    { id: 'carto-light' as BasemapStyle, label: 'Light Mode', icon: '☀️' },
    { id: 'satellite' as BasemapStyle, label: 'Satellite', icon: '🛰️' },
    { id: 'osm' as BasemapStyle, label: 'Streets (OSM)', icon: '🗺️' },
    { id: 'topo' as BasemapStyle, label: 'Topographic', icon: '🏔️' },
  ];

  // Initialize Leaflet Map - with retry mechanism
  const initializeMap = useCallback(() => {
    if (!mapContainerRef.current) {
      console.warn('Map container not ready');
      return false;
    }

    if (isInitializedRef.current && mapInstanceRef.current) {
      return true;
    }

    try {
      // Check if container has dimensions
      const rect = mapContainerRef.current.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        console.warn('Map container has zero dimensions, retrying...');
        return false;
      }

      // Default center around Ghana (Lat ~6.5, Lon ~-1.2)
      const map = L.map(mapContainerRef.current, {
        center: [6.5, -1.2],
        zoom: 7,
        zoomControl: false,
        fadeAnimation: true,
        zoomAnimation: true,
        markerZoomAnimation: true,
      });

      // Add Tile Layer
      const basemapConfig = BASEMAP_TILES[currentBasemap] || BASEMAP_TILES['carto-dark'];
      const tileLayer = L.tileLayer(basemapConfig.url, {
        maxZoom: 19,
        subdomains: basemapConfig.subdomains || ['a', 'b', 'c'],
        attribution: basemapConfig.attribution,
        crossOrigin: 'anonymous',
        errorTileUrl: '', // Prevent error tiles from breaking display
      }).addTo(map);

      tileLayerRef.current = tileLayer;

      // Layer groups
      markersGroupRef.current = L.layerGroup().addTo(map);
      linesGroupRef.current = L.layerGroup().addTo(map);

      // Cursor hover listener
      map.on('mousemove', (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        try {
          const ghanaRes = wgs84ToGhanaGrid(lat, lng);
          setCursorPos({
            lat: Math.round(lat * 100000) / 100000,
            lon: Math.round(lng * 100000) / 100000,
            eastingFt: ghanaRes.eastingFt,
            northingFt: ghanaRes.northingFt,
          });
        } catch (err) {
          // Silently handle conversion errors
        }
      });

      // Handle map errors
      map.on('error', (e) => {
        console.error('Leaflet map error:', e);
        setError('Map rendering error occurred');
      });

      mapInstanceRef.current = map;
      isInitializedRef.current = true;
      setIsMapReady(true);
      setError(null);

      // Force size invalidation at multiple intervals
      const invalidateSizes = () => {
        if (mapInstanceRef.current) {
          try {
            mapInstanceRef.current.invalidateSize({ pan: false });
          } catch (err) {
            // Ignore
          }
        }
      };

      setTimeout(invalidateSizes, 100);
      setTimeout(invalidateSizes, 300);
      setTimeout(invalidateSizes, 600);
      setTimeout(invalidateSizes, 1000);

      return true;
    } catch (err) {
      console.error('Failed to initialize map:', err);
      setError('Failed to initialize map');
      return false;
    }
  }, [currentBasemap]);

  // Auto-resize observer to prevent empty/blank dark map on container shifts
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const observer = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.invalidateSize({ pan: false });
        } catch (err) {
          // Ignore
        }
      }
    });

    observer.observe(mapContainerRef.current);

    return () => observer.disconnect();
  }, []);

  // Initialize map with retry
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Try to initialize immediately
    let initSuccess = initializeMap();

    // If not successful, retry after a delay
    if (!initSuccess) {
      const retryInterval = setInterval(() => {
        const success = initializeMap();
        if (success) {
          clearInterval(retryInterval);
        }
      }, 500);

      // Stop retrying after 10 attempts
      setTimeout(() => {
        clearInterval(retryInterval);
        if (!isInitializedRef.current) {
          setError('Map failed to initialize after multiple attempts');
        }
      }, 5000);

      return () => clearInterval(retryInterval);
    }

    return () => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
          isInitializedRef.current = false;
          setIsMapReady(false);
        } catch (err) {
          // Ignore
        }
      }
    };
  }, [initializeMap]);

  // Update Basemap Tiles when currentBasemap changes
  useEffect(() => {
    if (!mapInstanceRef.current || !isInitializedRef.current) return;

    try {
      if (tileLayerRef.current) {
        mapInstanceRef.current.removeLayer(tileLayerRef.current);
      }

      const config = BASEMAP_TILES[currentBasemap] || BASEMAP_TILES['carto-dark'];
      const newTileLayer = L.tileLayer(config.url, {
        maxZoom: 19,
        subdomains: config.subdomains || ['a', 'b', 'c'],
        attribution: config.attribution,
        crossOrigin: 'anonymous',
        errorTileUrl: '',
      }).addTo(mapInstanceRef.current);

      tileLayerRef.current = newTileLayer;
      
      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize({ pan: false });
        }
      }, 100);
    } catch (err) {
      console.error('Error updating basemap:', err);
    }
  }, [currentBasemap]);

  // Update Markers & Lines when Dataset or Settings change
  useEffect(() => {
    if (!mapInstanceRef.current || !isInitializedRef.current || !markersGroupRef.current || !linesGroupRef.current) {
      return;
    }

    try {
      mapInstanceRef.current.invalidateSize({ pan: false });

      markersGroupRef.current.clearLayers();
      linesGroupRef.current.clearLayers();

      if (!dataset.points || dataset.points.length === 0) {
        // If no points, still show the map with default view
        return;
      }

      const bounds = L.latLngBounds([]);
      let selectedMarkerToOpen: L.Marker | null = null;

      // 1. Render Points
      dataset.points.forEach((pt, index) => {
        if (typeof pt.lat !== 'number' || typeof pt.lon !== 'number' || !isFinite(pt.lat) || !isFinite(pt.lon)) {
          return;
        }

        bounds.extend([pt.lat, pt.lon]);

        const isSelected = selectedPointId === pt.id;
        const markerColor = pt.color || '#10b981';

        // Create Custom DivIcon marker
        const markerHtml = `
          <div class="relative flex items-center justify-center cursor-pointer">
            <div class="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shadow-2xl transition-all ${
              isSelected
                ? 'bg-amber-400 text-slate-950 ring-4 ring-amber-400/80 scale-125 z-50 font-black'
                : 'text-white border-2 border-white/90 shadow-lg'
            }" style="background-color: ${isSelected ? '#f59e0b' : markerColor}">
              ${index + 1}
            </div>
            ${
              settings.showPointLabels
                ? `<div class="absolute left-8 whitespace-nowrap bg-slate-950/95 text-white text-[10px] font-bold px-2 py-0.5 rounded-md border border-slate-700 shadow-2xl pointer-events-none">
                    ${pt.name}
                  </div>`
                : ''
            }
          </div>
        `;

        const customIcon = L.divIcon({
          html: markerHtml,
          className: 'custom-map-marker',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const marker = L.marker([pt.lat, pt.lon], { icon: customIcon });

        // Popup Content
        try {
          const ghanaFtEasting = pt.eastingFt || wgs84ToGhanaGrid(pt.lat, pt.lon).eastingFt;
          const ghanaFtNorthing = pt.northingFt || wgs84ToGhanaGrid(pt.lat, pt.lon).northingFt;

          const popupContent = `
            <div class="p-3.5 bg-slate-950 text-slate-100 rounded-2xl max-w-xs font-sans text-xs space-y-2 border border-slate-800 shadow-2xl">
              <div class="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span class="font-bold text-sm text-amber-400">${pt.name}</span>
                <span class="px-1.5 py-0.5 rounded text-[9px] font-mono bg-slate-800 text-slate-300">Pt #${index + 1}</span>
              </div>

              <div class="space-y-1 font-mono text-[11px]">
                <div class="flex justify-between text-slate-300">
                  <span class="text-slate-400">WGS84 Lat:</span>
                  <span class="font-semibold text-cyan-400">${pt.lat.toFixed(6)}° N</span>
                </div>
                <div class="flex justify-between text-slate-300">
                  <span class="text-slate-400">WGS84 Lon:</span>
                  <span class="font-semibold text-cyan-400">${pt.lon.toFixed(6)}° W</span>
                </div>
                <div class="flex justify-between text-emerald-400 pt-1 border-t border-slate-800">
                  <span class="text-slate-400">Ghana Easting:</span>
                  <span class="font-bold">${Math.round(ghanaFtEasting).toLocaleString()} ft</span>
                </div>
                <div class="flex justify-between text-emerald-400">
                  <span class="text-slate-400">Ghana Northing:</span>
                  <span class="font-bold">${Math.round(ghanaFtNorthing).toLocaleString()} ft</span>
                </div>
              </div>
            </div>
          `;

          marker.bindPopup(popupContent, {
            className: 'dark-leaflet-popup',
            closeButton: true,
            closeOnClick: false,
          });
        } catch (err) {
          // Fallback popup without Ghana Grid conversion
          const fallbackPopup = `
            <div class="p-3 bg-slate-950 text-slate-100 rounded-lg">
              <strong>${pt.name}</strong><br/>
              Lat: ${pt.lat.toFixed(6)}<br/>
              Lon: ${pt.lon.toFixed(6)}
            </div>
          `;
          marker.bindPopup(fallbackPopup);
        }

        marker.on('click', () => {
          if (onSelectPoint) onSelectPoint(pt);
        });

        if (isSelected) {
          selectedMarkerToOpen = marker;
        }

        markersGroupRef.current?.addLayer(marker);
      });

      // 2. Render Lines (Transects / Paths)
      if (dataset.lines && dataset.lines.length > 0) {
        dataset.lines.forEach((line) => {
          try {
            const polyline = L.polyline(line.coordinates, {
              color: line.strokeColor || '#3b82f6',
              weight: line.strokeWidth || 3,
              dashArray: line.dashed ? '6, 6' : undefined,
              opacity: 0.85,
            });
            linesGroupRef.current?.addLayer(polyline);
          } catch (err) {
            console.warn('Error rendering line:', err);
          }
        });
      } else if (settings.autoConnectTransect && dataset.points.length >= 2) {
        // Connect sequential points with transect line
        try {
          const lineCoords: [number, number][] = dataset.points.map((p) => [p.lat, p.lon]);
          const polyline = L.polyline(lineCoords, {
            color: '#3b82f6',
            weight: 3,
            dashArray: '5, 5',
            opacity: 0.8,
          });
          linesGroupRef.current?.addLayer(polyline);
        } catch (err) {
          console.warn('Error creating transect line:', err);
        }
      }

      // Fit bounds if points exist
      if (bounds.isValid() && bounds.getNorth() !== bounds.getSouth()) {
        mapInstanceRef.current.fitBounds(bounds, { 
          padding: [60, 60], 
          maxZoom: 15,
          animate: true,
        });
      } else if (dataset.points.length > 0) {
        // If bounds are invalid (single point), center on it
        const point = dataset.points[0];
        if (point && isFinite(point.lat) && isFinite(point.lon)) {
          mapInstanceRef.current.setView([point.lat, point.lon], 12);
        }
      }

      // Open popup for selected point if applicable
      if (selectedMarkerToOpen) {
        setTimeout(() => {
          try {
            selectedMarkerToOpen?.openPopup();
          } catch (err) {
            // Ignore
          }
        }, 300);
      }
    } catch (err) {
      console.error('Error updating map layers:', err);
      setError('Error rendering map data');
    }
  }, [dataset, settings, selectedPointId, onSelectPoint]);

  // Recenter / Fit All Points
  const handleRecenter = useCallback(() => {
    if (!mapInstanceRef.current || !isInitializedRef.current || !dataset.points || dataset.points.length === 0) {
      return;
    }

    try {
      mapInstanceRef.current.invalidateSize({ pan: false });
      const bounds = L.latLngBounds(dataset.points.map((p) => [p.lat, p.lon]));
      if (bounds.isValid() && bounds.getNorth() !== bounds.getSouth()) {
        mapInstanceRef.current.fitBounds(bounds, { 
          padding: [60, 60], 
          maxZoom: 15,
          animate: true,
        });
      } else if (dataset.points.length > 0) {
        const point = dataset.points[0];
        if (point && isFinite(point.lat) && isFinite(point.lon)) {
          mapInstanceRef.current.setView([point.lat, point.lon], 12);
        }
      }
    } catch (err) {
      console.error('Error recentering map:', err);
    }
  }, [dataset.points]);

  const handleZoomIn = useCallback(() => {
    try {
      mapInstanceRef.current?.zoomIn();
    } catch (err) {
      console.error('Error zooming in:', err);
    }
  }, []);

  const handleZoomOut = useCallback(() => {
    try {
      mapInstanceRef.current?.zoomOut();
    } catch (err) {
      console.error('Error zooming out:', err);
    }
  }, []);

  const handleRefreshMap = useCallback(() => {
    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.invalidateSize({ pan: false });
        handleRecenter();
      } catch (err) {
        console.error('Error refreshing map:', err);
      }
    }
  }, [handleRecenter]);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-slate-950 ${className}`}>
      {/* Map DOM Element - with explicit dimensions */}
      <div 
        ref={mapContainerRef} 
        className="w-full h-full z-0"
        style={{ minHeight: '400px', minWidth: '300px' }}
      />

      {/* Error overlay */}
      {error && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-sm">
          <div className="bg-slate-900 border border-red-800/50 rounded-2xl p-6 max-w-md text-center">
            <div className="text-red-400 text-4xl mb-3">⚠️</div>
            <h3 className="text-white font-bold text-lg mb-2">Map Error</h3>
            <p className="text-slate-400 text-sm">{error}</p>
            <button
              onClick={() => {
                setError(null);
                handleRefreshMap();
              }}
              className="mt-4 px-4 py-2 bg-amber-400 text-slate-950 rounded-xl font-bold hover:bg-amber-300 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Loading overlay */}
      {!isMapReady && !error && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-amber-400/30 border-t-amber-400 rounded-full animate-spin" />
            <p className="text-slate-400 text-sm">Loading map...</p>
          </div>
        </div>
      )}

      {/* Map Figure Title Badge Overlay */}
      {dataset.metadata?.figureTitle && isMapReady && (
        <div className="absolute top-4 left-4 z-10 max-w-md bg-slate-900/90 backdrop-blur border border-slate-800 p-3 rounded-2xl shadow-xl">
          <h2 className="font-extrabold text-sm text-white leading-snug">{dataset.metadata.figureTitle}</h2>
          <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>War Office Transverse Mercator (EPSG:2136)</span>
          </p>
        </div>
      )}

      {/* Floating Toolbar (Top Right) */}
      {isMapReady && (
        <div className="absolute top-4 right-4 z-10 flex flex-col gap-2 items-end">
          {/* Export Map Button */}
          {onOpenExportModal && (
            <button
              onClick={onOpenExportModal}
              className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-extrabold text-xs shadow-2xl shadow-emerald-500/30 border border-emerald-400/40 transition-all hover:scale-105 active:scale-95 flex items-center gap-2 group cursor-pointer"
              title="Export Map Figure, GeoJSON, KML or Image"
            >
              <Download className="w-4 h-4 stroke-[2.5] group-hover:translate-y-0.5 transition-transform" />
              <span>Export Map</span>
            </button>
          )}

          {/* Map View Mode Switcher Pills */}
          <div className="bg-slate-900/95 backdrop-blur border border-slate-800 rounded-2xl p-1.5 shadow-2xl flex items-center gap-1 flex-wrap">
            {MAP_STYLES.map((style) => {
              const isSelected = currentBasemap === style.id;
              return (
                <button
                  key={style.id}
                  onClick={() => {
                    setCurrentBasemap(style.id);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20 scale-105 font-black'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                  title={`Switch to ${style.label}`}
                >
                  <span className="text-sm">{style.icon}</span>
                  <span className="hidden sm:inline">{style.label}</span>
                </button>
              );
            })}
          </div>

          {/* Map View & Zoom Controls */}
          <div className="bg-slate-900/95 backdrop-blur border border-slate-800 rounded-xl p-1 shadow-2xl flex flex-col gap-1">
            <button
              onClick={handleZoomIn}
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
              title="Zoom In"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomOut}
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors flex items-center justify-center border-t border-slate-800/80 cursor-pointer"
              title="Zoom Out"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={handleRecenter}
              className="p-2 rounded-lg hover:bg-slate-800 text-amber-400 hover:text-amber-300 transition-colors flex items-center justify-center border-t border-slate-800/80 cursor-pointer"
              title="Recenter & Fit All Points"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleRefreshMap}
              className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors flex items-center justify-center border-t border-slate-800/80 cursor-pointer"
              title="Refresh Map"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Map Legend Overlay (Bottom Right) */}
      {isMapReady && (
        <div className="absolute bottom-16 right-4 z-10 bg-slate-900/95 backdrop-blur border border-slate-800 rounded-2xl shadow-2xl w-52 sm:w-60 overflow-hidden transition-all duration-300">
          <div
            onClick={() => setLegendOpen(!legendOpen)}
            className="flex items-center justify-between px-3.5 py-2.5 cursor-pointer hover:bg-slate-800/60 transition-colors select-none border-b border-slate-800/80"
          >
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-400" />
              <span className="text-slate-200 font-extrabold uppercase tracking-wider text-[10px]">Map Legend</span>
            </div>
            <span className={`text-slate-400 text-xs transition-transform duration-300 ${legendOpen ? 'rotate-180' : 'rotate-0'}`}>
              ▼
            </span>
          </div>

          {legendOpen && (
            <div className="p-3 text-[11px] space-y-2.5 animate-in fade-in duration-200">
              <div className="flex items-center justify-between text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-400 ring-2 ring-amber-400/40" />
                  <span className="font-semibold text-white">Survey Points</span>
                </div>
                <span className="font-mono text-amber-400 font-bold bg-slate-800 px-1.5 py-0.5 rounded text-[10px]">
                  N={dataset.points?.length || 0}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-0.5 bg-emerald-400" />
                  <span className="font-semibold text-white">Transect Lines</span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {dataset.points?.length > 1 ? 'Connected' : 'Point mode'}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-800 text-[10px] space-y-1 text-slate-400">
                <div className="flex justify-between">
                  <span>Projection:</span>
                  <span className="text-cyan-400 font-mono font-semibold">EPSG:2136</span>
                </div>
                <div className="flex justify-between">
                  <span>Unit:</span>
                  <span className="text-emerald-400 font-mono font-semibold">Gold Coast Ft / m</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Live Cursor Coordinate HUD */}
      {isMapReady && (
        <div className="absolute bottom-4 left-4 z-10 bg-slate-900/95 backdrop-blur border border-slate-800 rounded-2xl px-4 py-2.5 shadow-xl flex items-center gap-4 text-xs font-mono max-w-[90%] flex-wrap">
          <div className="flex items-center gap-2 text-amber-400">
            <Crosshair className="w-4 h-4 animate-spin-slow" />
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-400">Inspector</span>
          </div>

          {cursorPos ? (
            <div className="flex flex-wrap items-center gap-4 text-slate-200 text-[11px]">
              <div>
                <span className="text-slate-500">Lat: </span>
                <span className="font-semibold">{cursorPos.lat}°</span>
              </div>
              <div>
                <span className="text-slate-500">Lon: </span>
                <span className="font-semibold">{cursorPos.lon}°</span>
              </div>
              <div className="text-emerald-400 font-bold border-l border-slate-800 pl-3">
                <span className="text-slate-500 font-normal">Easting (E): </span>
                {Math.round(cursorPos.eastingFt).toLocaleString()} ft
              </div>
              <div className="text-emerald-400 font-bold">
                <span className="text-slate-500 font-normal">Northing (N): </span>
                {Math.round(cursorPos.northingFt).toLocaleString()} ft
              </div>
            </div>
          ) : (
            <span className="text-slate-500 text-[11px]">Move cursor over map to inspect coordinates...</span>
          )}
        </div>
      )}
    </div>
  );
};

export default InteractiveMap;