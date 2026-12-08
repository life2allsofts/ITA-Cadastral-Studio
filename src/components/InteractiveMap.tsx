import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapDataset, AppSettings, BasemapStyle, MapPoint, MapLine, DrawToolType } from '../types';
import { wgs84ToGhanaGrid, ghanaGridToWGS84 } from '../utils/ghanaGrid';
import {
  calculateParcelArea,
  computeGridBoundsForPaperAndScale,
  getGridIntervalForScale,
  calculateBearingAndDistance,
  BeaconEntry,
} from '../utils/cadastralPlan';
import {
  Layers,
  Compass,
  Crosshair,
  MapPin,
  Maximize2,
  Minimize2,
  Download,
  Plus,
  Minus,
  RefreshCw,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Check,
  Grid,
  Pencil,
  Spline,
  Hexagon,
  CheckCircle2,
  Undo2,
  Redo2,
  CircleDot,
  Waypoints,
  Pentagon,
  RotateCcw,
  Sparkles,
  BoxSelect,
  FileCheck,
  MousePointer,
  Copy,
  Calculator,
  FileSpreadsheet,
  Trash2,
  ExternalLink,
  ArrowRight,
  GripHorizontal,
  Ruler,
  Edit3,
  ArrowLeft,
} from 'lucide-react';
import { useDraggable } from '../utils/useDraggable';
import { CoordinateEntryTool, EntryMode } from './CoordinateEntryTool';
import MapSearchBar from './map/MapSearchBar';

export interface DistanceMeasureNode {
  id: string;
  lat: number;
  lon: number;
  eastingFt: number;
  northingFt: number;
  label: string;
  isPillar: boolean;
}

export interface ExtractedPlotCorner {
  id: string;
  name: string;
  index: number;
  lat: number;
  lng: number;
  eastingFt: number;
  northingFt: number;
  eastingM: number;
  northingM: number;
}

export interface MapActions {
  zoomIn: () => void;
  zoomOut: () => void;
  recenter: () => void;
  toggleFullscreen: () => void;
}

interface InteractiveMapProps {
  dataset: MapDataset;
  settings: AppSettings;
  onUpdateSettings?: (newSettings: Partial<AppSettings>) => void;
  onSelectPoint?: (point: MapPoint) => void;
  selectedPointId?: string;
  onOpenExportModal?: () => void;
  onOpenCadastralPlan?: (boxOrPaperSize?: any, scaleRatio?: number, tab?: 'preview' | 'details' | 'grid' | 'table') => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onAddPoint?: (point: MapPoint) => void;
  onUpdatePoint?: (point: MapPoint) => void;
  onDeletePoint?: (pointId: string) => void;
  onAddLine?: (line: MapLine, points?: MapPoint[]) => void;
  onDeleteLine?: (lineId: string) => void;
  onDatasetParsed?: (dataset: MapDataset) => void;
  className?: string;
  activeDrawTool?: DrawToolType;
  onSelectDrawTool?: (tool: DrawToolType) => void;
  isCoordToolOpen?: boolean;
  onToggleCoordTool?: () => void;
  onBackToCsvImport?: () => void;
  onCursorMove?: (coords: { lat: number; lon: number; eastingFt: number; northingFt: number } | null) => void;
  onRegisterMapActions?: (actions: MapActions) => void;
}

const BASEMAP_TILES: Record<BasemapStyle, { url: string; attribution: string; subdomains?: string[]; maxZoom?: number; maxNativeZoom?: number }> = {
  osm: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    subdomains: ['a', 'b', 'c'],
    maxZoom: 22,
    maxNativeZoom: 19,
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
    maxZoom: 22,
    maxNativeZoom: 18,
  },
  'carto-light': {
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: ['a', 'b', 'c', 'd'],
    maxZoom: 22,
    maxNativeZoom: 19,
  },
  'carto-dark': {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: ['a', 'b', 'c', 'd'],
    maxZoom: 22,
    maxNativeZoom: 19,
  },
  topo: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
    subdomains: ['a', 'b', 'c'],
    maxZoom: 22,
    maxNativeZoom: 17,
  },
};

/**
 * Computes coordinates used to auto-zoom/fit a plot on the interactive GIS map.
 * Prioritizes the parcel polygon and Plot Corner beacons so distant Control/Closure
 * tie stations do not force the map to zoom miles out and lose sight of the plot.
 */
export function computePlotFocusBoundsCoords(ds: MapDataset): [number, number][] {
  const isValidCoord = (lat: any, lon: any) =>
    typeof lat === 'number' && typeof lon === 'number' && isFinite(lat) && isFinite(lon);

  const polygonCoords: [number, number][] = [];
  (ds.lines || []).forEach((line) => {
    if (line.isPolygon && Array.isArray(line.coordinates)) {
      line.coordinates.forEach(([lat, lon]) => {
        if (isValidCoord(lat, lon)) polygonCoords.push([lat, lon]);
      });
    }
  });
  if (polygonCoords.length > 0) {
    return polygonCoords;
  }

  const cornerCoords: [number, number][] = [];
  (ds.points || []).forEach((pt) => {
    if (
      (pt.group === 'Plot Corner' || pt.details?.Role === 'Boundary Corner') &&
      isValidCoord(pt.lat, pt.lon)
    ) {
      cornerCoords.push([pt.lat, pt.lon]);
    }
  });
  if (cornerCoords.length > 0) {
    return cornerCoords;
  }

  const allCoords: [number, number][] = [];
  (ds.points || []).forEach((pt) => {
    if (isValidCoord(pt.lat, pt.lon)) allCoords.push([pt.lat, pt.lon]);
  });
  (ds.lines || []).forEach((line) => {
    if (Array.isArray(line.coordinates)) {
      line.coordinates.forEach(([lat, lon]) => {
        if (isValidCoord(lat, lon)) allCoords.push([lat, lon]);
      });
    }
  });
  return allCoords;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  dataset,
  settings,
  onUpdateSettings,
  onSelectPoint,
  selectedPointId,
  onOpenExportModal,
  onOpenCadastralPlan,
  isFullscreen: propIsFullscreen,
  onToggleFullscreen,
  onAddPoint,
  onUpdatePoint,
  onDeletePoint,
  onAddLine,
  onDeleteLine,
  onDatasetParsed,
  className = '',
  activeDrawTool: propActiveDrawTool,
  onSelectDrawTool,
  isCoordToolOpen: propIsCoordToolOpen,
  onToggleCoordTool,
  onBackToCsvImport,
  onCursorMove,
  onRegisterMapActions,
}) => {
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const datasetRef = useRef(dataset);
  datasetRef.current = dataset;
  const lastFittedStateRef = useRef<{ id: string; pointCount: number; lineCount: number } | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const linesGroupRef = useRef<L.LayerGroup | null>(null);
  const gridGroupRef = useRef<L.LayerGroup | null>(null);
  const draftGroupRef = useRef<L.LayerGroup | null>(null);
  const distanceLayerRef = useRef<L.LayerGroup | null>(null);

  const onCursorMoveRef = useRef(onCursorMove);
  useEffect(() => {
    onCursorMoveRef.current = onCursorMove;
  });

  const onRegisterMapActionsRef = useRef(onRegisterMapActions);
  useEffect(() => {
    onRegisterMapActionsRef.current = onRegisterMapActions;
  });

  const onSelectDrawToolRef = useRef(onSelectDrawTool);
  useEffect(() => {
    onSelectDrawToolRef.current = onSelectDrawTool;
  });

  // Coordinate Entry Tool state & Draft preview state
  const [internalIsCoordToolOpen, setInternalIsCoordToolOpen] = useState(false);
  const isCoordToolOpen = propIsCoordToolOpen !== undefined ? propIsCoordToolOpen : internalIsCoordToolOpen;

  const handleCloseCoordTool = useCallback(() => {
    if (propIsCoordToolOpen && onToggleCoordTool) {
      onToggleCoordTool();
    } else {
      setInternalIsCoordToolOpen(false);
    }
  }, [propIsCoordToolOpen, onToggleCoordTool]);

  const [draftPoints, setDraftPoints] = useState<MapPoint[]>([]);
  const [draftMode, setDraftMode] = useState<EntryMode | 'none'>('none');

  // Unified Spatial Drawing Suite State
  const [internalActiveDrawTool, setInternalActiveDrawTool] = useState<DrawToolType>('none');
  const activeDrawTool = propActiveDrawTool !== undefined ? propActiveDrawTool : internalActiveDrawTool;

  const setActiveDrawTool = useCallback((tool: DrawToolType | ((prev: DrawToolType) => DrawToolType)) => {
    const next = typeof tool === 'function' ? tool(activeDrawTool) : tool;
    setInternalActiveDrawTool(next);
    onSelectDrawToolRef.current?.(next);
  }, [activeDrawTool]);
  const [drawColor, setDrawColor] = useState('#a855f7');
  const [drawWidth, setDrawWidth] = useState(3);
  const [drawLabel, setDrawLabel] = useState('');

  // Active vertices for Point-to-Point drawing (Line / Polygon / Measure Area)
  const [activeVertices, setActiveVertices] = useState<[number, number][]>([]);

  // Coordinate Extraction state (v3.1.8 - 4 Plot Corners Extraction & Cadastral Canvas sync)
  const [extractedCoordinate, setExtractedCoordinate] = useState<{
    lat: number;
    lng: number;
    eastingFt: number;
    northingFt: number;
    eastingM: number;
    northingM: number;
  } | null>(null);
  const [extractedCorners, setExtractedCorners] = useState<ExtractedPlotCorner[]>([]);
  const extractedCornersGroupRef = useRef<L.LayerGroup | null>(null);

  // Movable Popup Hooks - Plot Corner Extraction & Area Measurement Popups
  const coordExtractDrag = useDraggable({
    storageKey: 'ita_cadastral_studio_coord_extract_pos',
  });

  const measureAreaDrag = useDraggable({
    storageKey: 'ita_cadastral_studio_measure_area_pos',
  });

  const measureDistanceDrag = useDraggable({
    storageKey: 'ita_cadastral_studio_measure_dist_pos',
  });

  const editCornersDrag = useDraggable({
    storageKey: 'ita_cadastral_studio_edit_corners_pos',
  });

  // Distance Measurement Tool state (snap to corner pillars or arbitrary map points)
  const [measureDistanceNodes, setMeasureDistanceNodes] = useState<DistanceMeasureNode[]>([]);
  const [measureDistanceRedoStack, setMeasureDistanceRedoStack] = useState<DistanceMeasureNode[][]>([]);
  const [pillarFromId, setPillarFromId] = useState<string>('');
  const [pillarToId, setPillarToId] = useState<string>('');

  const activeDrawToolRef = useRef(activeDrawTool);
  activeDrawToolRef.current = activeDrawTool;

  // History stacks for Undo / Redo
  const [vertexRedoStack, setVertexRedoStack] = useState<[number, number][][]>([]);

  const [addedPointHistory, setAddedPointHistory] = useState<MapPoint[]>([]);
  const [undonePointStack, setUndonePointStack] = useState<MapPoint[]>([]);

  const [addedLineHistory, setAddedLineHistory] = useState<MapLine[]>([]);
  const [undoneLineStack, setUndoneLineStack] = useState<MapLine[]>([]);

  // Modal for Close Polygon prompt
  const [isClosePolyConfirmOpen, setIsClosePolyConfirmOpen] = useState(false);
  const [showMeasureExitModal, setShowMeasureExitModal] = useState(false);

  // Diagram of Survey Control & Closure Station state for Polygon tool
  const [includeDiagramInPoly, setIncludeDiagramInPoly] = useState(false);
  const [polyControlName, setPolyControlName] = useState('SGGA C2600 17 6');
  const [polyControlN, setPolyControlN] = useState('364495.95');
  const [polyControlE, setPolyControlE] = useState('1199762.43');
  const [polyClosureName, setPolyClosureName] = useState('SGGA C2600 17 4');
  const [polyClosureN, setPolyClosureN] = useState('363758.63');
  const [polyClosureE, setPolyClosureE] = useState('1199747.88');

  // Point Edit Modal state
  const [editingPoint, setEditingPoint] = useState<MapPoint | null>(null);
  const [editName, setEditName] = useState('');
  const [editEasting, setEditEasting] = useState('');
  const [editNorthing, setEditNorthing] = useState('');
  const [editLat, setEditLat] = useState('');
  const [editLon, setEditLon] = useState('');
  const [editColor, setEditColor] = useState('#10b981');
  const [editRole, setEditRole] = useState<'corner' | 'control' | 'closure'>('corner');

  // Freehand Drawing Tool state
  const isFreehandMode = activeDrawTool === 'freehand';

  // Geo Town & Locality Search State
  const [searchResultPin, setSearchResultPin] = useState<{
    lat: number;
    lon: number;
    name: string;
  } | null>(null);
  const searchMarkerRef = useRef<L.Marker | null>(null);

  const handleSearchLocationSelected = useCallback(
    (
      lat: number,
      lon: number,
      name: string,
      boundingBox?: [number, number, number, number]
    ) => {
      if (!mapInstanceRef.current) return;

      if (boundingBox && boundingBox.length === 4) {
        const [south, north, west, east] = boundingBox;
        const bounds = L.latLngBounds([
          [south, west],
          [north, east],
        ]);
        if (bounds.isValid()) {
          mapInstanceRef.current.fitBounds(bounds, {
            padding: [60, 60],
            maxZoom: 15,
            animate: true,
            duration: 1.2,
          });
        } else {
          mapInstanceRef.current.flyTo([lat, lon], 14, {
            animate: true,
            duration: 1.2,
          });
        }
      } else {
        mapInstanceRef.current.flyTo([lat, lon], 14, {
          animate: true,
          duration: 1.2,
        });
      }

      setSearchResultPin({ lat, lon, name });
    },
    []
  );

  // Render temporary search result pin with auto-removal
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    if (searchMarkerRef.current) {
      searchMarkerRef.current.remove();
      searchMarkerRef.current = null;
    }

    if (!searchResultPin) return;

    const ghanaCoord = wgs84ToGhanaGrid(searchResultPin.lat, searchResultPin.lon);

    const searchIcon = L.divIcon({
      className: 'search-result-marker',
      html: `
        <div class="relative flex flex-col items-center select-none pointer-events-auto cursor-pointer group">
          <div class="w-9 h-9 bg-amber-500 rounded-full flex items-center justify-center shadow-2xl border-2 border-white text-slate-950 animate-bounce">
            <svg class="w-5 h-5 fill-current" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" />
            </svg>
          </div>
          <div class="mt-1 px-2.5 py-1 bg-slate-950/95 text-amber-300 text-[11px] font-bold rounded-lg border border-amber-500/50 shadow-2xl whitespace-nowrap flex items-center gap-1.5 backdrop-blur-md">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            <span>${searchResultPin.name}</span>
          </div>
          <div class="text-[9px] text-slate-300 font-mono bg-slate-900/90 px-1.5 py-0.5 rounded border border-slate-700/80 mt-0.5 whitespace-nowrap shadow">
            E: ${Math.round(ghanaCoord.eastingFt).toLocaleString()} ft • N: ${Math.round(ghanaCoord.northingFt).toLocaleString()} ft
          </div>
        </div>
      `,
      iconSize: [36, 56],
      iconAnchor: [18, 56],
    });

    const marker = L.marker([searchResultPin.lat, searchResultPin.lon], {
      icon: searchIcon,
      zIndexOffset: 2000,
    }).addTo(mapInstanceRef.current);

    marker.on('click', () => {
      marker.remove();
      searchMarkerRef.current = null;
      setSearchResultPin(null);
    });

    searchMarkerRef.current = marker;

    const timer = setTimeout(() => {
      if (searchMarkerRef.current === marker) {
        marker.remove();
        searchMarkerRef.current = null;
        setSearchResultPin(null);
      }
    }, 12000);

    return () => {
      clearTimeout(timer);
      marker.remove();
      if (searchMarkerRef.current === marker) {
        searchMarkerRef.current = null;
      }
    };
  }, [searchResultPin]);
  const freehandType: 'line' | 'polygon' = activeDrawTool === 'freehand' ? 'polygon' : 'polygon';
  const [lastDrawnNotice, setLastDrawnNotice] = useState<string | null>(null);

  const freehandLayerRef = useRef<L.LayerGroup | null>(null);
  const isDrawingFreehandRef = useRef<boolean>(false);
  const freehandStrokeRef = useRef<[number, number][]>([]);

  useEffect(() => {
    if (lastDrawnNotice) {
      const timer = setTimeout(() => setLastDrawnNotice(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [lastDrawnNotice]);

  // Resolve distance node (snap to corner pillar / existing point within 26px if available)
  const resolveDistanceNode = useCallback(
    (lat: number, lng: number, snappedPoint?: MapPoint, currentCount = 0): DistanceMeasureNode => {
      let targetPoint = snappedPoint;
      if (!targetPoint && mapInstanceRef.current && datasetRef.current.points.length > 0) {
        const map = mapInstanceRef.current;
        const clickPt = map.latLngToContainerPoint(L.latLng(lat, lng));
        let closestDist = 26;
        for (const pt of datasetRef.current.points) {
          if (typeof pt.lat !== 'number' || typeof pt.lon !== 'number' || !isFinite(pt.lat) || !isFinite(pt.lon)) continue;
          const ptPx = map.latLngToContainerPoint(L.latLng(pt.lat, pt.lon));
          const pxDist = clickPt.distanceTo(ptPx);
          if (pxDist <= closestDist) {
            closestDist = pxDist;
            targetPoint = pt;
          }
        }
      }

      if (targetPoint) {
        const ghana =
          targetPoint.eastingFt !== undefined && targetPoint.northingFt !== undefined
            ? { eastingFt: targetPoint.eastingFt, northingFt: targetPoint.northingFt }
            : wgs84ToGhanaGrid(targetPoint.lat, targetPoint.lon);
        return {
          id: `dist_pillar_${targetPoint.id}_${Date.now()}`,
          lat: targetPoint.lat,
          lon: targetPoint.lon,
          eastingFt: ghana.eastingFt,
          northingFt: ghana.northingFt,
          label: targetPoint.name,
          isPillar: true,
        };
      }

      const ghana = wgs84ToGhanaGrid(lat, lng);
      return {
        id: `dist_free_${Date.now()}_${currentCount + 1}`,
        lat,
        lon: lng,
        eastingFt: ghana.eastingFt,
        northingFt: ghana.northingFt,
        label: `Pt ${currentCount + 1}`,
        isPillar: false,
      };
    },
    []
  );

  const appendDistanceNode = useCallback(
    (lat: number, lng: number, snappedPoint?: MapPoint) => {
      setMeasureDistanceNodes((prev) => {
        const node = resolveDistanceNode(lat, lng, snappedPoint, prev.length);
        setMeasureDistanceRedoStack([]);
        setLastDrawnNotice(
          node.isPillar
            ? `Snapped to pillar "${node.label}"`
            : `Added measurement point ${node.label}`
        );
        return [...prev, node];
      });
    },
    [resolveDistanceNode]
  );

  // Undo & Redo Handlers
  const handleUndo = useCallback(() => {
    if (activeDrawTool === 'measure_distance') {
      if (measureDistanceNodes.length > 0) {
        const nextNodes = measureDistanceNodes.slice(0, -1);
        setMeasureDistanceRedoStack((prev) => [...prev, measureDistanceNodes]);
        setMeasureDistanceNodes(nextNodes);
        setLastDrawnNotice(`Undid measurement point #${measureDistanceNodes.length}`);
      }
      return;
    }
    if (activeDrawTool === 'line' || activeDrawTool === 'polygon' || activeDrawTool === 'measure_area' || activeDrawTool === 'cadastral_box') {
      if (activeVertices.length > 0) {
        const nextVertices = activeVertices.slice(0, -1);
        setActiveVertices(nextVertices);
        setVertexRedoStack((prev) => [...prev, activeVertices]);
        setLastDrawnNotice(`Undid corner/vertex #${activeVertices.length}`);
        return;
      }
      if (addedLineHistory.length > 0 && onDeleteLine) {
        const lastLine = addedLineHistory[addedLineHistory.length - 1];
        onDeleteLine(lastLine.id);
        setAddedLineHistory((prev) => prev.slice(0, -1));
        setUndoneLineStack((prev) => [...prev, lastLine]);
        setLastDrawnNotice(`Undid feature "${lastLine.name}"`);
      }
    } else if (activeDrawTool === 'point') {
      if (addedPointHistory.length > 0 && onDeletePoint) {
        const lastPt = addedPointHistory[addedPointHistory.length - 1];
        onDeletePoint(lastPt.id);
        setAddedPointHistory((prev) => prev.slice(0, -1));
        setUndonePointStack((prev) => [...prev, lastPt]);
        setLastDrawnNotice(`Undid point "${lastPt.name}"`);
      }
    } else if (activeDrawTool === 'freehand') {
      if (addedLineHistory.length > 0 && onDeleteLine) {
        const lastLine = addedLineHistory[addedLineHistory.length - 1];
        onDeleteLine(lastLine.id);
        setAddedLineHistory((prev) => prev.slice(0, -1));
        setUndoneLineStack((prev) => [...prev, lastLine]);
        setLastDrawnNotice(`Undid freehand feature "${lastLine.name}"`);
      }
    } else if (activeDrawTool === 'coord_extract') {
      if (extractedCoordinate) {
        setExtractedCoordinate(null);
        setLastDrawnNotice('Cleared extracted coordinates');
      }
    }
  }, [activeDrawTool, activeVertices, measureDistanceNodes, addedLineHistory, addedPointHistory, onDeleteLine, onDeletePoint, extractedCoordinate]);

  const handleRedo = useCallback(() => {
    if (activeDrawTool === 'measure_distance') {
      if (measureDistanceRedoStack.length > 0) {
        const restored = measureDistanceRedoStack[measureDistanceRedoStack.length - 1];
        setMeasureDistanceRedoStack((prev) => prev.slice(0, -1));
        setMeasureDistanceNodes(restored);
        setLastDrawnNotice(`Redid measurement point (#${restored.length})`);
      }
      return;
    }
    if (activeDrawTool === 'line' || activeDrawTool === 'polygon' || activeDrawTool === 'measure_area' || activeDrawTool === 'cadastral_box') {
      if (vertexRedoStack.length > 0) {
        const restored = vertexRedoStack[vertexRedoStack.length - 1];
        setVertexRedoStack((prev) => prev.slice(0, -1));
        setActiveVertices(restored);
        setLastDrawnNotice(`Redid corner/vertex (#${restored.length})`);
        return;
      }
      if (undoneLineStack.length > 0 && onAddLine) {
        const restoredLine = undoneLineStack[undoneLineStack.length - 1];
        onAddLine(restoredLine);
        setUndoneLineStack((prev) => prev.slice(0, -1));
        setAddedLineHistory((prev) => [...prev, restoredLine]);
        setLastDrawnNotice(`Redid feature "${restoredLine.name}"`);
      }
    } else if (activeDrawTool === 'point') {
      if (undonePointStack.length > 0 && onAddPoint) {
        const restoredPt = undonePointStack[undonePointStack.length - 1];
        onAddPoint(restoredPt);
        setUndonePointStack((prev) => prev.slice(0, -1));
        setAddedPointHistory((prev) => [...prev, restoredPt]);
        setLastDrawnNotice(`Redid point "${restoredPt.name}"`);
      }
    } else if (activeDrawTool === 'freehand') {
      if (undoneLineStack.length > 0 && onAddLine) {
        const restoredLine = undoneLineStack[undoneLineStack.length - 1];
        onAddLine(restoredLine);
        setUndoneLineStack((prev) => prev.slice(0, -1));
        setAddedLineHistory((prev) => [...prev, restoredLine]);
        setLastDrawnNotice(`Redid freehand feature "${restoredLine.name}"`);
      }
    }
  }, [activeDrawTool, vertexRedoStack, measureDistanceRedoStack, undoneLineStack, undonePointStack, onAddLine, onAddPoint]);

  const canUndo =
    activeDrawTool === 'measure_distance'
      ? measureDistanceNodes.length > 0
      : (activeDrawTool === 'line' || activeDrawTool === 'polygon' || activeDrawTool === 'measure_area' || activeDrawTool === 'cadastral_box')
      ? activeVertices.length > 0 || addedLineHistory.length > 0
      : activeDrawTool === 'point'
      ? addedPointHistory.length > 0
      : activeDrawTool === 'freehand'
      ? addedLineHistory.length > 0
      : activeDrawTool === 'coord_extract'
      ? !!extractedCoordinate
      : false;

  const canRedo =
    activeDrawTool === 'measure_distance'
      ? measureDistanceRedoStack.length > 0
      : (activeDrawTool === 'line' || activeDrawTool === 'polygon' || activeDrawTool === 'measure_area' || activeDrawTool === 'cadastral_box')
      ? vertexRedoStack.length > 0 || undoneLineStack.length > 0
      : activeDrawTool === 'point'
      ? undonePointStack.length > 0
      : activeDrawTool === 'freehand'
      ? undoneLineStack.length > 0
      : false;

  // Keyboard listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      // Handle Escape & Enter for measurement and coordinate generator tools
      const isMeasurementOrCoordActive =
        activeDrawTool === 'measure_area' ||
        activeDrawTool === 'measure_distance' ||
        activeDrawTool === 'coord_extract' ||
        extractedCoordinate !== null;

      if (isMeasurementOrCoordActive) {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (showMeasureExitModal) {
            setShowMeasureExitModal(false);
          } else {
            setActiveDrawTool('none');
            setActiveVertices([]);
            setMeasureDistanceNodes([]);
            setExtractedCoordinate(null);
            setShowMeasureExitModal(false);
            setLastDrawnNotice('Exited measurement tool');
          }
          return;
        }

        if (e.key === 'Enter') {
          e.preventDefault();
          if (showMeasureExitModal) {
            // Already showing exit option: confirm exit
            setActiveDrawTool('none');
            setActiveVertices([]);
            setMeasureDistanceNodes([]);
            setExtractedCoordinate(null);
            setShowMeasureExitModal(false);
            setLastDrawnNotice('Exited measurement tool');
          } else {
            // Open exit option confirmation modal
            setShowMeasureExitModal(true);
          }
          return;
        }
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Escape' && activeDrawTool !== 'none') {
        if (activeVertices.length > 0) {
          setActiveVertices([]);
        } else {
          setActiveDrawTool('none');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, activeDrawTool, activeVertices, extractedCoordinate, showMeasureExitModal]);

  // Finish Line & Close Polygon
  const handleFinishLine = () => {
    if (activeVertices.length < 2) return;
    const count = (dataset.lines?.length || 0) + 1;
    const nameToUse = drawLabel.trim() || `Line #${count}`;

    const newLine: MapLine = {
      id: `line_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: nameToUse,
      coordinates: [...activeVertices],
      strokeColor: drawColor,
      strokeWidth: drawWidth,
      isPolygon: false,
    };

    if (onAddLine) {
      onAddLine(newLine);
      setAddedLineHistory((prev) => [...prev, newLine]);
      setUndoneLineStack([]);
      setLastDrawnNotice(`Completed Line "${nameToUse}" (${activeVertices.length} vertices)`);
    }
    setActiveVertices([]);
    setVertexRedoStack([]);
  };

  const handleClosePolygon = () => {
    if (activeVertices.length < 3) return;
    setIsClosePolyConfirmOpen(true);
  };

  // Option 1: Show in Canvas (Plot parcel polygon & corner beacons on GIS map canvas)
  const handleShowInCanvas = () => {
    if (activeVertices.length < 3) return;
    const count = (dataset.lines?.length || 0) + 1;
    const nameToUse = drawLabel.trim() || `Polygon #${count}`;

    const finalCoords = [...activeVertices];
    const first = finalCoords[0];
    const last = finalCoords[finalCoords.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      finalCoords.push([first[0], first[1]]);
    }

    // Generate corner beacon points for each unique vertex of the polygon
    const cornerPoints: MapPoint[] = activeVertices.map((v, idx) => {
      const ghana = wgs84ToGhanaGrid(v[0], v[1]);
      return {
        id: `pt_corner_${Date.now()}_${idx + 1}`,
        name: `SGGA.C3335/26/${idx + 1}`,
        lat: Math.round(v[0] * 1000000) / 1000000,
        lon: Math.round(v[1] * 1000000) / 1000000,
        eastingFt: Math.round(ghana.eastingFt * 100) / 100,
        northingFt: Math.round(ghana.northingFt * 100) / 100,
        eastingM: Math.round(ghana.eastingM * 100) / 100,
        northingM: Math.round(ghana.northingM * 100) / 100,
        group: 'Parcel Corner Beacons',
        description: `Corner beacon ${idx + 1} of closed parcel`,
        timestamp: new Date().toISOString(),
      };
    });

    const newPoly: MapLine = {
      id: `poly_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: nameToUse,
      coordinates: finalCoords,
      strokeColor: drawColor || '#ec4899',
      strokeWidth: drawWidth || 3,
      isPolygon: true,
      fillColor: drawColor || '#ec4899',
    };

    if (onAddLine) {
      onAddLine(newPoly, cornerPoints);
      setAddedLineHistory((prev) => [...prev, newPoly]);
      setUndoneLineStack([]);
      setLastDrawnNotice(`Closed Polygon "${nameToUse}" (${activeVertices.length} corners) shown on canvas`);
    }
    setActiveVertices([]);
    setVertexRedoStack([]);
    if (onSelectDrawTool) {
      onSelectDrawTool('none');
    }
    setActiveDrawTool('none');
    setIsClosePolyConfirmOpen(false);
  };

  // Option 2: Generate Cadastral Plan (Generate parcel, grid lines, values, and boundary schedule according to coordinates of the corners)
  const handleGenerateCadastralPlan = () => {
    if (activeVertices.length < 3) return;
    const count = (dataset.lines?.length || 0) + 1;
    const nameToUse = drawLabel.trim() || `Cadastral Parcel #${count}`;

    // 1. Convert vertices to standard Cadastral Beacons with Ghana Grid coordinates
    const cornerBeacons: BeaconEntry[] = activeVertices.map((v, idx) => {
      const ghana = wgs84ToGhanaGrid(v[0], v[1]);
      return {
        id: `beacon_poly_${Date.now()}_${idx + 1}`,
        name: `SGGA B1258/26/${idx + 1}`,
        lat: Math.round(v[0] * 1000000) / 1000000,
        lon: Math.round(v[1] * 1000000) / 1000000,
        eastingFt: Math.round(ghana.eastingFt * 100) / 100,
        northingFt: Math.round(ghana.northingFt * 100) / 100,
      };
    });

    // 2. Also register line and corner markers on the canvas dataset so user work is preserved
    const finalCoords = [...activeVertices];
    const first = finalCoords[0];
    const last = finalCoords[finalCoords.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
      finalCoords.push([first[0], first[1]]);
    }

    const cornerPoints: MapPoint[] = activeVertices.map((v, idx) => {
      const ghana = wgs84ToGhanaGrid(v[0], v[1]);
      return {
        id: `pt_corner_${Date.now()}_${idx + 1}`,
        name: `SGGA B1258/26/${idx + 1}`,
        lat: Math.round(v[0] * 1000000) / 1000000,
        lon: Math.round(v[1] * 1000000) / 1000000,
        eastingFt: Math.round(ghana.eastingFt * 100) / 100,
        northingFt: Math.round(ghana.northingFt * 100) / 100,
        eastingM: Math.round(ghana.eastingM * 100) / 100,
        northingM: Math.round(ghana.northingM * 100) / 100,
        group: 'Cadastral Corner Beacons',
        description: `Corner beacon ${idx + 1} of parcel`,
        timestamp: new Date().toISOString(),
      };
    });

    const newPoly: MapLine = {
      id: `poly_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: nameToUse,
      coordinates: finalCoords,
      strokeColor: '#ec4899',
      strokeWidth: 3,
      isPolygon: true,
      fillColor: '#ec4899',
    };

    if (onAddLine) {
      onAddLine(newPoly, cornerPoints);
      setAddedLineHistory((prev) => [...prev, newPoly]);
      setUndoneLineStack([]);
    }

    // 3. Compute Ghana Grid bounds and scale interval according to corner coordinates
    const minE = Math.min(...cornerBeacons.map((b) => b.eastingFt));
    const maxE = Math.max(...cornerBeacons.map((b) => b.eastingFt));
    const minN = Math.min(...cornerBeacons.map((b) => b.northingFt));
    const maxN = Math.max(...cornerBeacons.map((b) => b.northingFt));
    const span = Math.max(maxE - minE, maxN - minN);
    const targetScale = span > 5000 ? 10000 : span > 2500 ? 5000 : span > 1000 ? 2500 : 1250;
    const targetInterval = 1000;
    const autoGrid = computeGridBoundsForPaperAndScale(cornerBeacons, 'A4', targetScale, targetInterval);

    // 4. Trigger Cadastral Plan Studio with the generated beacons and grid
    const controlPoint = includeDiagramInPoly ? {
      name: polyControlName.trim() || 'Control Station',
      northingFt: parseFloat(polyControlN) || 364495.95,
      eastingFt: parseFloat(polyControlE) || 1199762.43,
      role: 'control',
    } : null;

    const closurePoint = includeDiagramInPoly ? {
      name: polyClosureName.trim() || 'Closure Station',
      northingFt: parseFloat(polyClosureN) || 363758.63,
      eastingFt: parseFloat(polyClosureE) || 1199747.88,
      role: 'closure',
    } : null;

    if (onOpenCadastralPlan) {
      onOpenCadastralPlan({
        beacons: cornerBeacons,
        controlPoint,
        closurePoint,
        eastingMin: autoGrid.eastingMin,
        eastingMax: autoGrid.eastingMax,
        northingMin: autoGrid.northingMin,
        northingMax: autoGrid.northingMax,
        gridInterval: targetInterval,
        paperSize: 'A4',
        scaleRatio: targetScale,
        diagramViewMode: includeDiagramInPoly ? 'side-by-side' : 'site-plan',
        tab: 'preview',
        showDiagramOfSurvey: includeDiagramInPoly,
      });
    }

    setLastDrawnNotice(`Generated Cadastral Plan from ${cornerBeacons.length} corner coordinates`);
    setActiveVertices([]);
    setVertexRedoStack([]);
    if (onSelectDrawTool) {
      onSelectDrawTool('none');
    }
    setActiveDrawTool('none');
    setIsClosePolyConfirmOpen(false);
  };

  // Calculated live area and perimeter for interactive measure_area tool & polygon drafting (v3.1.6)
  const measuredArea = useMemo(() => {
    if ((activeDrawTool !== 'measure_area' && activeDrawTool !== 'polygon') || activeVertices.length < 3) return null;
    const beacons = activeVertices.map((v) => {
      const g = wgs84ToGhanaGrid(v[0], v[1]);
      return { eastingFt: g.eastingFt, northingFt: g.northingFt };
    });
    const area = calculateParcelArea(beacons);

    // Calculate perimeter
    let perimeterFt = 0;
    for (let i = 0; i < activeVertices.length; i++) {
      const j = (i + 1) % activeVertices.length;
      const p1 = L.latLng(activeVertices[i][0], activeVertices[i][1]);
      const p2 = L.latLng(activeVertices[j][0], activeVertices[j][1]);
      perimeterFt += p1.distanceTo(p2) * 3.28084;
    }
    const perimeterM = perimeterFt * 0.3048;

    return {
      ...area,
      perches: Math.round(area.acres * 160 * 100) / 100,
      perimeterFt: Math.round(perimeterFt * 10) / 10,
      perimeterM: Math.round(perimeterM * 10) / 10,
    };
  }, [activeDrawTool, activeVertices]);

  // Distance Measurement summary computation
  const distanceMeasurementSummary = useMemo(() => {
    if (measureDistanceNodes.length < 2) {
      return { segments: [], totalFt: 0, totalM: 0, totalChains: 0 };
    }
    const segments: Array<{
      fromLabel: string;
      toLabel: string;
      distanceFt: number;
      distanceM: number;
      bearingFormatted: string;
    }> = [];
    let totalFt = 0;
    for (let i = 0; i < measureDistanceNodes.length - 1; i++) {
      const a = measureDistanceNodes[i];
      const b = measureDistanceNodes[i + 1];
      const res = calculateBearingAndDistance(a.eastingFt, a.northingFt, b.eastingFt, b.northingFt);
      const exactFt = Math.hypot(b.eastingFt - a.eastingFt, b.northingFt - a.northingFt);
      totalFt += exactFt;
      segments.push({
        fromLabel: a.label,
        toLabel: b.label,
        distanceFt: Math.round(exactFt * 100) / 100,
        distanceM: Math.round(exactFt * 0.3048 * 100) / 100,
        bearingFormatted: res.bearingFormatted,
      });
    }
    return {
      segments,
      totalFt: Math.round(totalFt * 100) / 100,
      totalM: Math.round(totalFt * 0.3048 * 100) / 100,
      totalChains: Math.round((totalFt / 66) * 1000) / 1000,
    };
  }, [measureDistanceNodes]);

  useEffect(() => {
    if (editingPoint) {
      setEditName(editingPoint.name);
      setEditLat(editingPoint.lat.toFixed(6));
      setEditLon(editingPoint.lon.toFixed(6));
      const ghanaFtEasting = editingPoint.eastingFt || wgs84ToGhanaGrid(editingPoint.lat, editingPoint.lon).eastingFt;
      const ghanaFtNorthing = editingPoint.northingFt || wgs84ToGhanaGrid(editingPoint.lat, editingPoint.lon).northingFt;
      setEditEasting(ghanaFtEasting.toFixed(2));
      setEditNorthing(ghanaFtNorthing.toFixed(2));
      setEditColor(editingPoint.color || '#10b981');
      const grp = (editingPoint.group || '').toLowerCase();
      const roleStr = String(editingPoint.details?.Role || '').toLowerCase();
      if (grp.includes('closure') || roleStr.includes('closure')) {
        setEditRole('closure');
      } else if (grp.includes('control') || roleStr.includes('control')) {
        setEditRole('control');
      } else {
        setEditRole('corner');
      }
    }
  }, [editingPoint]);

  const handleEditGhanaChange = (newEasting: string, newNorthing: string) => {
    setEditEasting(newEasting);
    setEditNorthing(newNorthing);
    const eNum = parseFloat(newEasting);
    const nNum = parseFloat(newNorthing);
    if (!isNaN(eNum) && !isNaN(nNum)) {
      const wgs = ghanaGridToWGS84(eNum, nNum);
      if (isFinite(wgs.lat) && isFinite(wgs.lon)) {
        setEditLat(wgs.lat.toFixed(6));
        setEditLon(wgs.lon.toFixed(6));
      }
    }
  };

  const handleEditWGSChange = (newLat: string, newLon: string) => {
    setEditLat(newLat);
    setEditLon(newLon);
    const latNum = parseFloat(newLat);
    const lonNum = parseFloat(newLon);
    if (!isNaN(latNum) && !isNaN(lonNum)) {
      const ghana = wgs84ToGhanaGrid(latNum, lonNum);
      if (isFinite(ghana.eastingFt) && isFinite(ghana.northingFt)) {
        setEditEasting(ghana.eastingFt.toFixed(2));
        setEditNorthing(ghana.northingFt.toFixed(2));
      }
    }
  };

  const handleSaveEditPoint = () => {
    if (!editingPoint) return;
    const latNum = parseFloat(editLat);
    const lonNum = parseFloat(editLon);
    const eastNum = parseFloat(editEasting);
    const northNum = parseFloat(editNorthing);

    if (isNaN(latNum) || isNaN(lonNum)) {
      alert('Please enter valid numerical coordinates.');
      return;
    }

    const updatedGroup =
      editRole === 'control'
        ? 'Control Point (Base)'
        : editRole === 'closure'
        ? 'Closure Control Point'
        : 'Plot Corner';
    const updatedRoleText =
      editRole === 'control'
        ? 'Control Station'
        : editRole === 'closure'
        ? 'Closure Check Station'
        : 'Boundary Corner';

    const updatedPoint: MapPoint = {
      ...editingPoint,
      name: editName.trim() || editingPoint.name,
      lat: latNum,
      lon: lonNum,
      eastingFt: !isNaN(eastNum) ? eastNum : undefined,
      northingFt: !isNaN(northNum) ? northNum : undefined,
      color: editColor,
      group: updatedGroup,
      markerStyle: editRole === 'control' ? 'triangle' : editRole === 'closure' ? 'square' : 'circle',
      details: {
        ...(editingPoint.details || {}),
        ...(!isNaN(northNum) ? { 'Northing (X)': `${northNum.toFixed(2)} ft` } : {}),
        ...(!isNaN(eastNum) ? { 'Easting (Y)': `${eastNum.toFixed(2)} ft` } : {}),
        Role: updatedRoleText,
      },
    };

    if (onUpdatePoint) {
      onUpdatePoint(updatedPoint);
    }
    setEditingPoint(null);
  };

  // Fallback local full screen mode state
  const [localIsFullscreen, setLocalIsFullscreen] = useState(false);
  const isFullscreen = propIsFullscreen ?? localIsFullscreen;

  // Grid Overlay Toggle states (Geo Grid & Ghana National Grid - v3.2.2: Off by default)
  const [showGeoGrid, setShowGeoGrid] = useState<boolean>(
    settings.showGeoGrid ?? (settings.showGridOverlay ?? false)
  );
  const [showGhanaGrid, setShowGhanaGrid] = useState<boolean>(
    settings.showGhanaGrid ?? (settings.showGridOverlay ?? false)
  );
  const [isGridMenuOpen, setIsGridMenuOpen] = useState(false);

  // Live HUD Cursor state
  const [cursorPos, setCursorPos] = useState<{
    lat: number;
    lon: number;
    eastingFt: number;
    northingFt: number;
  } | null>(null);

  // Active basemap selection & dropdown menu toggle state
  const [currentBasemap, setCurrentBasemap] = useState<BasemapStyle>(settings.defaultBasemap || 'osm');
  const [isBasemapMenuOpen, setIsBasemapMenuOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    if (settings.defaultBasemap) {
      setCurrentBasemap(settings.defaultBasemap);
    }
  }, [settings.defaultBasemap]);

  useEffect(() => {
    if (settings.showGeoGrid !== undefined) {
      setShowGeoGrid(settings.showGeoGrid);
    } else if (settings.showGridOverlay !== undefined) {
      setShowGeoGrid(settings.showGridOverlay);
    }
  }, [settings.showGeoGrid, settings.showGridOverlay]);

  useEffect(() => {
    if (settings.showGhanaGrid !== undefined) {
      setShowGhanaGrid(settings.showGhanaGrid);
    } else if (settings.showGridOverlay !== undefined) {
      setShowGhanaGrid(settings.showGridOverlay);
    }
  }, [settings.showGhanaGrid, settings.showGridOverlay]);

  const handleToggleGeoGrid = () => {
    const nextGeo = !showGeoGrid;
    setShowGeoGrid(nextGeo);
    onUpdateSettings?.({
      showGeoGrid: nextGeo,
      showGridOverlay: nextGeo || showGhanaGrid,
      gridOverlayMode: nextGeo ? (showGhanaGrid ? 'both' : 'geo') : (showGhanaGrid ? 'ghana_grid' : 'none'),
    });
  };

  const handleToggleGhanaGrid = () => {
    const nextGhana = !showGhanaGrid;
    setShowGhanaGrid(nextGhana);
    onUpdateSettings?.({
      showGhanaGrid: nextGhana,
      showGridOverlay: showGeoGrid || nextGhana,
      gridOverlayMode: showGeoGrid ? (nextGhana ? 'both' : 'geo') : (nextGhana ? 'ghana_grid' : 'none'),
    });
  };

  const handleSetGridMode = (mode: 'both' | 'geo' | 'ghana' | 'none') => {
    const nextGeo = mode === 'both' || mode === 'geo';
    const nextGhana = mode === 'both' || mode === 'ghana';
    setShowGeoGrid(nextGeo);
    setShowGhanaGrid(nextGhana);
    onUpdateSettings?.({
      showGeoGrid: nextGeo,
      showGhanaGrid: nextGhana,
      showGridOverlay: nextGeo || nextGhana,
      gridOverlayMode: mode === 'both' ? 'both' : mode === 'geo' ? 'geo' : mode === 'ghana' ? 'ghana_grid' : 'none',
    });
  };

  const MAP_STYLES = [
    { id: 'osm' as BasemapStyle, label: 'Streets (OSM)', icon: '🗺️', desc: 'OpenStreetMap Default' },
    { id: 'satellite' as BasemapStyle, label: 'Satellite View', icon: '🛰️', desc: 'High-Res Aerial Imagery' },
    { id: 'carto-dark' as BasemapStyle, label: 'Dark Mode', icon: '🌙', desc: 'Sleek Dark Canvas' },
    { id: 'carto-light' as BasemapStyle, label: 'Light Mode', icon: '☀️', desc: 'Clean Minimalist' },
    { id: 'topo' as BasemapStyle, label: 'Topographic', icon: '🏔️', desc: 'Terrain & Elevation' },
  ];

  const activeStyleConfig = MAP_STYLES.find((s) => s.id === currentBasemap) || MAP_STYLES[0];

  // Dynamic calculation to ensure the legend reflects the EXACT features currently on the map
  const legendFeatures = useMemo(() => {
    const items: Array<{
      id: string;
      type: 'point_group' | 'line' | 'polygon' | 'grid' | 'draft';
      label: string;
      color: string;
      strokeColor?: string;
      fillColor?: string;
      dashed?: boolean;
      count?: number;
      details?: string;
    }> = [];

    // 1. Points & Point Groups from Dataset
    if (dataset.points && dataset.points.length > 0) {
      const groupsMap = new Map<string, { label: string; color: string; count: number }>();

      dataset.points.forEach((pt) => {
        const color = pt.color || '#10b981';
        const groupKey = pt.group ? `grp:${pt.group}` : `col:${color}`;
        const groupLabel = pt.group || (dataset.points.some((p) => (p.color || '#10b981') !== color) ? `Points (${color})` : 'Survey Points');

        if (!groupsMap.has(groupKey)) {
          groupsMap.set(groupKey, { label: groupLabel, color, count: 1 });
        } else {
          groupsMap.get(groupKey)!.count++;
        }
      });

      // If distinct groups/colors exist, list each group separately
      if (groupsMap.size > 1) {
        groupsMap.forEach((grp, key) => {
          items.push({
            id: key,
            type: 'point_group',
            label: grp.label,
            color: grp.color,
            count: grp.count,
          });
        });
      } else {
        const single = Array.from(groupsMap.values())[0];
        items.push({
          id: 'survey-points-all',
          type: 'point_group',
          label: single?.label || 'Survey Points',
          color: single?.color || '#10b981',
          count: dataset.points.length,
        });
      }
    }

    // 2. Lines & Polygons from Dataset
    if (dataset.lines && dataset.lines.length > 0) {
      dataset.lines.forEach((line, idx) => {
        if (line.isPolygon) {
          items.push({
            id: `poly-${line.id || idx}`,
            type: 'polygon',
            label: line.name || `Polygon Area ${idx + 1}`,
            color: line.strokeColor || '#8b5cf6',
            strokeColor: line.strokeColor || '#8b5cf6',
            fillColor: line.fillColor || line.strokeColor || '#8b5cf6',
            dashed: line.dashed,
            details: `${line.coordinates?.length || 0} vertices`,
          });
        } else {
          items.push({
            id: `line-${line.id || idx}`,
            type: 'line',
            label: line.name || `Transect Line ${idx + 1}`,
            color: line.strokeColor || '#3b82f6',
            strokeColor: line.strokeColor || '#3b82f6',
            dashed: line.dashed,
            details: `${line.coordinates?.length || 0} pts`,
          });
        }
      });
    }

    // 3. Dynamic Coordinate Grids in Legend
    if (showGeoGrid) {
      items.push({
        id: 'geo-grid-overlay',
        type: 'grid',
        label: 'Geo Grid (Lat / Lon)',
        color: currentBasemap === 'carto-light' ? '#0284c7' : '#38bdf8',
        dashed: true,
        details: 'WGS84 Graticule',
      });
    }

    if (showGhanaGrid) {
      items.push({
        id: 'ghana-grid-overlay',
        type: 'grid',
        label: 'Ghana National Grid',
        color: currentBasemap === 'carto-light' ? '#d97706' : '#f59e0b',
        dashed: true,
        details: 'EPSG:2136 (E/N)',
      });
    }

    // 4. In-progress Drawing Draft (if user has placed vertices)
    if (activeVertices.length > 0) {
      items.push({
        id: 'active-drawing-draft',
        type: 'draft',
        label: `Active ${activeDrawTool.toUpperCase()} Draft`,
        color: drawColor,
        strokeColor: drawColor,
        dashed: true,
        details: `${activeVertices.length} vertex pts`,
      });
    }

    return items;
  }, [dataset.points, dataset.lines, showGeoGrid, showGhanaGrid, currentBasemap, activeVertices, activeDrawTool, drawColor]);

  // Multiple staged size invalidations to ensure smooth Leaflet map sizing
  const triggerInvalidateSize = () => {
    if (!mapInstanceRef.current) return;
    try {
      mapInstanceRef.current.invalidateSize();
    } catch (e) {
      console.warn('Leaflet invalidateSize warning:', e);
    }
  };

  const scheduleInvalidateSize = () => {
    requestAnimationFrame(() => triggerInvalidateSize());
    setTimeout(() => triggerInvalidateSize(), 50);
    setTimeout(() => triggerInvalidateSize(), 200);
    setTimeout(() => triggerInvalidateSize(), 500);
    setTimeout(() => triggerInvalidateSize(), 1200);
  };

  // Full Screen Toggle Handler
  const toggleFullscreen = () => {
    if (onToggleFullscreen) {
      onToggleFullscreen();
    } else {
      const nextState = !localIsFullscreen;
      setLocalIsFullscreen(nextState);

      if (mapWrapperRef.current) {
        if (nextState) {
          if (mapWrapperRef.current.requestFullscreen) {
            mapWrapperRef.current.requestFullscreen().catch(() => {});
          }
        } else {
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
        }
      }
    }
    scheduleInvalidateSize();
  };

  // Sync state with native fullscreen changes and ESC key
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isDocFullscreen = !!document.fullscreenElement;
      setLocalIsFullscreen(isDocFullscreen);
      scheduleInvalidateSize();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        setLocalIsFullscreen(false);
        scheduleInvalidateSize();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  // Trigger Leaflet resize calculation whenever fullscreen state changes
  useEffect(() => {
    scheduleInvalidateSize();
  }, [isFullscreen]);

  // ResizeObserver on map container to avoid blank canvas on drawer/layout shifts
  useEffect(() => {
    if (!mapContainerRef.current || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      triggerInvalidateSize();
    });

    observer.observe(mapContainerRef.current);

    return () => observer.disconnect();
  }, []);

  // Initialize Leaflet Map safely without race conditions
  useEffect(() => {
    let isMounted = true;

    const initMap = () => {
      if (!mapContainerRef.current || mapInstanceRef.current) return;

      try {
        setRenderError(null);

        // Default center around Ghana (Lat ~6.5, Lon ~-1.2)
        const map = L.map(mapContainerRef.current, {
          center: [6.5, -1.2],
          zoom: 7,
          zoomControl: false,
        });

        // Add Tile Layer
        const basemapConfig = BASEMAP_TILES[currentBasemap] || BASEMAP_TILES['osm'];
        const tileLayer = L.tileLayer(basemapConfig.url, {
          maxZoom: basemapConfig.maxZoom || 22,
          maxNativeZoom: basemapConfig.maxNativeZoom || 19,
          subdomains: basemapConfig.subdomains || ['a', 'b', 'c'],
          attribution: basemapConfig.attribution,
          crossOrigin: 'anonymous',
        }).addTo(map);

        tileLayerRef.current = tileLayer;

        // Layer groups
        markersGroupRef.current = L.layerGroup().addTo(map);
        linesGroupRef.current = L.layerGroup().addTo(map);
        gridGroupRef.current = L.layerGroup().addTo(map);
        draftGroupRef.current = L.layerGroup().addTo(map);
        distanceLayerRef.current = L.layerGroup().addTo(map);
        extractedCornersGroupRef.current = L.layerGroup().addTo(map);

        // Map movement listener for coordinate grid recalculation
        map.on('moveend zoomend', () => {
          if (isMounted) {
            updateGridOverlayRef.current?.();
          }
        });

        // Cursor hover listener
        map.on('mousemove', (e: L.LeafletMouseEvent) => {
          if (!isMounted) return;
          const { lat, lng } = e.latlng;
          const ghanaRes = wgs84ToGhanaGrid(lat, lng);
          const coords = {
            lat: Math.round(lat * 100000) / 100000,
            lon: Math.round(lng * 100000) / 100000,
            eastingFt: ghanaRes.eastingFt,
            northingFt: ghanaRes.northingFt,
          };
          setCursorPos(coords);
          onCursorMoveRef.current?.(coords);
        });

        map.on('mouseout', () => {
          if (!isMounted) return;
          setCursorPos(null);
          onCursorMoveRef.current?.(null);
        });

        mapInstanceRef.current = map;
        setIsMapReady(true);
        scheduleInvalidateSize();

        if (onRegisterMapActionsRef.current) {
          onRegisterMapActionsRef.current({
            zoomIn: () => {
              if (mapInstanceRef.current) mapInstanceRef.current.zoomIn();
            },
            zoomOut: () => {
              if (mapInstanceRef.current) mapInstanceRef.current.zoomOut();
            },
            recenter: () => {
              if (!mapInstanceRef.current) return;
              const focusCoords = computePlotFocusBoundsCoords(datasetRef.current);
              if (focusCoords.length > 0) {
                const bounds = L.latLngBounds(focusCoords);
                if (bounds.isValid()) {
                  triggerInvalidateSize();
                  mapInstanceRef.current.fitBounds(bounds, { padding: [64, 64], maxZoom: 19 });
                  return;
                }
              }
              mapInstanceRef.current.setView([6.5, -1.2], 7);
            },
            toggleFullscreen: () => {
              toggleFullscreen();
            },
          });
        }
      } catch (err: any) {
        console.error('Map initialization error:', err);
        if (isMounted) {
          setRenderError(err?.message || 'Failed to initialize Leaflet spatial map.');
        }
      }
    };

    // Use requestAnimationFrame to ensure container dimensions are computed
    const animId = requestAnimationFrame(() => {
      initMap();
    });

    return () => {
      isMounted = false;
      cancelAnimationFrame(animId);
      setIsMapReady(false);
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (e) {
          console.warn('Error removing map instance:', e);
        }
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Ref for Leaflet event callbacks
  const updateGridOverlayRef = useRef<(() => void) | null>(null);

  // Coordinate Grid Overlay Renderer (Dual Geo Lat/Lon graticule & Ghana National Grid EPSG:2136 lines)
  const updateGridOverlay = useCallback(() => {
    if (!mapInstanceRef.current || !gridGroupRef.current) return;

    gridGroupRef.current.clearLayers();

    if (!showGeoGrid && !showGhanaGrid) return;

    const map = mapInstanceRef.current;
    const zoom = map.getZoom();
    const bounds = map.getBounds();

    if (!bounds || !bounds.isValid()) return;

    const south = bounds.getSouth();
    const north = bounds.getNorth();
    const west = bounds.getWest();
    const east = bounds.getEast();

    const isLightBasemap = currentBasemap === 'carto-light';

    // -------------------------------------------------------------
    // 1. GEO GRID LINES (WGS84 Lat / Lon)
    // -------------------------------------------------------------
    if (showGeoGrid) {
      const geoColor = isLightBasemap ? '#0284c7' : '#38bdf8';
      const geoOpacity = isLightBasemap ? 0.45 : 0.5;

      let geoStep = 10;
      if (zoom >= 18) geoStep = 0.0005;   // ~55 m
      else if (zoom >= 16) geoStep = 0.002; // ~220 m
      else if (zoom >= 14) geoStep = 0.01;  // ~1.1 km
      else if (zoom >= 12) geoStep = 0.05;  // ~5.5 km
      else if (zoom >= 10) geoStep = 0.1;   // ~11 km
      else if (zoom >= 8) geoStep = 0.5;    // ~55 km
      else if (zoom >= 6) geoStep = 1.0;    // ~110 km
      else if (zoom >= 4) geoStep = 2.0;
      else geoStep = 5.0;

      const minLat = Math.floor(south / geoStep) * geoStep;
      const maxLat = Math.ceil(north / geoStep) * geoStep;
      const minLon = Math.floor(west / geoStep) * geoStep;
      const maxLon = Math.ceil(east / geoStep) * geoStep;

      const formatGeoCoord = (val: number, type: 'lat' | 'lon') => {
        const absVal = Math.abs(val);
        const decimals = geoStep < 0.005 ? 4 : geoStep < 0.05 ? 3 : geoStep < 0.5 ? 2 : 1;
        const formatted = absVal.toFixed(decimals);
        if (type === 'lat') {
          return val > 0 ? `${formatted}° N` : val < 0 ? `${formatted}° S` : `0° Eq`;
        } else {
          return val > 0 ? `${formatted}° E` : val < 0 ? `${formatted}° W` : `0° Mer`;
        }
      };

      // Latitude lines (Parallels) - Labels on LEFT edge
      for (let lat = minLat; lat <= maxLat + geoStep / 2; lat += geoStep) {
        const roundedLat = Math.round(lat * 1000000) / 1000000;
        if (roundedLat < -85 || roundedLat > 85) continue;

        const line = L.polyline(
          [
            [roundedLat, west - 5],
            [roundedLat, east + 5],
          ],
          {
            color: geoColor,
            weight: 1,
            opacity: geoOpacity,
            dashArray: '3, 4',
            interactive: false,
          }
        );
        gridGroupRef.current.addLayer(line);

        // Geo Latitude label: Positioned along the LEFT edge of viewport
        const labelLon = west + (east - west) * 0.02;
        const labelMarker = L.marker([roundedLat, labelLon], {
          icon: L.divIcon({
            className: 'geo-grid-lat-badge',
            html: `<div style="display:inline-flex; align-items:center; white-space:nowrap; transform: translateY(-50%);" class="px-2 py-0.5 rounded-md bg-slate-950/95 border border-sky-400 text-[11px] font-mono font-black text-sky-200 shadow-2xl backdrop-blur select-none pointer-events-none tracking-tight">${formatGeoCoord(
              roundedLat,
              'lat'
            )}</div>`,
            iconSize: undefined,
            iconAnchor: [0, 0],
          }),
          interactive: false,
        });
        gridGroupRef.current.addLayer(labelMarker);
      }

      // Longitude lines (Meridians) - Labels on TOP edge
      for (let lon = minLon; lon <= maxLon + geoStep / 2; lon += geoStep) {
        const roundedLon = Math.round(lon * 1000000) / 1000000;
        if (roundedLon < -180 || roundedLon > 180) continue;

        const line = L.polyline(
          [
            [south - 5, roundedLon],
            [north + 5, roundedLon],
          ],
          {
            color: geoColor,
            weight: 1,
            opacity: geoOpacity,
            dashArray: '3, 4',
            interactive: false,
          }
        );
        gridGroupRef.current.addLayer(line);

        // Geo Longitude label: Positioned along the TOP edge of viewport (inset to clear navigation bar)
        const labelLat = north - (north - south) * 0.07;
        const labelMarker = L.marker([labelLat, roundedLon], {
          icon: L.divIcon({
            className: 'geo-grid-lon-badge',
            html: `<div style="display:inline-flex; align-items:center; white-space:nowrap; transform: translateX(-50%);" class="px-2 py-0.5 rounded-md bg-slate-950/95 border border-sky-400 text-[11px] font-mono font-black text-sky-200 shadow-2xl backdrop-blur select-none pointer-events-none tracking-tight">${formatGeoCoord(
              roundedLon,
              'lon'
            )}</div>`,
            iconSize: undefined,
            iconAnchor: [0, 0],
          }),
          interactive: false,
        });
        gridGroupRef.current.addLayer(labelMarker);
      }
    }

    // -------------------------------------------------------------
    // 2. GHANA NATIONAL GRID LINES (EPSG:2136 War Office Foot Grid)
    // -------------------------------------------------------------
    if (showGhanaGrid) {
      const ghanaColor = isLightBasemap ? '#d97706' : '#f59e0b';
      const ghanaOpacity = isLightBasemap ? 0.5 : 0.55;

      // Sample boundary points to calculate EPSG:2136 bounding box
      const samplePoints = [
        [south, west],
        [south, east],
        [north, west],
        [north, east],
        [(south + north) / 2, west],
        [(south + north) / 2, east],
        [south, (west + east) / 2],
        [north, (west + east) / 2],
      ];

      const projectedPoints = samplePoints
        .map(([la, lo]) => wgs84ToGhanaGrid(la, lo))
        .filter((pt) => !isNaN(pt.eastingFt) && isFinite(pt.eastingFt) && !isNaN(pt.northingFt) && isFinite(pt.northingFt));

      if (projectedPoints.length >= 4) {
        const minE = Math.min(...projectedPoints.map((p) => p.eastingFt));
        const maxE = Math.max(...projectedPoints.map((p) => p.eastingFt));
        const minN = Math.min(...projectedPoints.map((p) => p.northingFt));
        const maxN = Math.max(...projectedPoints.map((p) => p.northingFt));

        // Step size in Gold Coast Feet based on zoom
        let ghanaStep = 50000;
        if (zoom >= 18) ghanaStep = 500;       // 500 ft (~150 m)
        else if (zoom >= 16) ghanaStep = 1000;  // 1,000 ft (~300 m)
        else if (zoom >= 14) ghanaStep = 5000;  // 5,000 ft (~1.5 km)
        else if (zoom >= 12) ghanaStep = 10000; // 10,000 ft (~3 km)
        else if (zoom >= 10) ghanaStep = 25000; // 25,000 ft (~7.6 km)
        else if (zoom >= 8) ghanaStep = 50000;  // 50,000 ft (~15 km)
        else if (zoom >= 6) ghanaStep = 100000; // 100,000 ft (~30 km)
        else ghanaStep = 250000;                // 250,000 ft (~76 km)

        const startE = Math.floor(minE / ghanaStep) * ghanaStep;
        const endE = Math.ceil(maxE / ghanaStep) * ghanaStep;
        const startN = Math.floor(minN / ghanaStep) * ghanaStep;
        const endN = Math.ceil(maxN / ghanaStep) * ghanaStep;

        const countE = Math.round((endE - startE) / ghanaStep);
        const countN = Math.round((endN - startN) / ghanaStep);

        // Sanity limit to avoid overload
        if (countE <= 40 && countN <= 40) {
          // Easting Lines (Lines of constant Easting, vertical in Ghana Grid)
          // Labels placed along the BOTTOM edge, suffixed with 'ft E'
          for (let eVal = startE; eVal <= endE; eVal += ghanaStep) {
            const segCount = 8;
            const latLngs: [number, number][] = [];
            const nSpan = maxN - minN + ghanaStep * 2;
            const nBase = minN - ghanaStep;

            for (let i = 0; i <= segCount; i++) {
              const nSample = nBase + (nSpan * i) / segCount;
              const geo = ghanaGridToWGS84(eVal, nSample, true);
              if (!isNaN(geo.lat) && !isNaN(geo.lon) && isFinite(geo.lat) && isFinite(geo.lon)) {
                latLngs.push([geo.lat, geo.lon]);
              }
            }

            if (latLngs.length >= 2) {
              const line = L.polyline(latLngs, {
                color: ghanaColor,
                weight: 1.2,
                opacity: ghanaOpacity,
                dashArray: '5, 4',
                interactive: false,
              });
              gridGroupRef.current.addLayer(line);

              // Position label near the bottom edge of the viewport
              const targetLat = south + (north - south) * 0.045;
              let bestPt = latLngs[0];
              let minDiff = Infinity;
              for (const pt of latLngs) {
                const diff = Math.abs(pt[0] - targetLat);
                if (diff < minDiff) {
                  minDiff = diff;
                  bestPt = pt;
                }
              }

              const labelMarker = L.marker(bestPt, {
                icon: L.divIcon({
                  className: 'ghana-grid-easting-badge',
                  html: `<div style="display:inline-flex; align-items:center; white-space:nowrap; transform: translate(-50%, -100%);" class="px-2 py-0.5 rounded-md bg-slate-950/95 border border-amber-400 text-[11px] font-mono font-black text-amber-300 shadow-2xl backdrop-blur select-none pointer-events-none tracking-tight">${Math.round(
                    eVal
                  ).toLocaleString()} ft E</div>`,
                  iconSize: undefined,
                  iconAnchor: [0, 0],
                }),
                interactive: false,
              });
              gridGroupRef.current.addLayer(labelMarker);
            }
          }

          // Northing Lines (Lines of constant Northing, horizontal in Ghana Grid)
          // Labels placed along the RIGHT edge, suffixed with 'ft N'
          for (let nVal = startN; nVal <= endN; nVal += ghanaStep) {
            const segCount = 8;
            const latLngs: [number, number][] = [];
            const eSpan = maxE - minE + ghanaStep * 2;
            const eBase = minE - ghanaStep;

            for (let i = 0; i <= segCount; i++) {
              const eSample = eBase + (eSpan * i) / segCount;
              const geo = ghanaGridToWGS84(eSample, nVal, true);
              if (!isNaN(geo.lat) && !isNaN(geo.lon) && isFinite(geo.lat) && isFinite(geo.lon)) {
                latLngs.push([geo.lat, geo.lon]);
              }
            }

            if (latLngs.length >= 2) {
              const line = L.polyline(latLngs, {
                color: ghanaColor,
                weight: 1.2,
                opacity: ghanaOpacity,
                dashArray: '5, 4',
                interactive: false,
              });
              gridGroupRef.current.addLayer(line);

              // Position label near the right edge of the viewport
              const targetLon = east - (east - west) * 0.02;
              let bestPt = latLngs[0];
              let minDiff = Infinity;
              for (const pt of latLngs) {
                const diff = Math.abs(pt[1] - targetLon);
                if (diff < minDiff) {
                  minDiff = diff;
                  bestPt = pt;
                }
              }

              const labelMarker = L.marker(bestPt, {
                icon: L.divIcon({
                  className: 'ghana-grid-northing-badge',
                  html: `<div style="display:inline-flex; align-items:center; white-space:nowrap; transform: translate(-100%, -50%);" class="px-2 py-0.5 rounded-md bg-slate-950/95 border border-amber-400 text-[11px] font-mono font-black text-amber-300 shadow-2xl backdrop-blur select-none pointer-events-none tracking-tight">${Math.round(
                    nVal
                  ).toLocaleString()} ft N</div>`,
                  iconSize: undefined,
                  iconAnchor: [0, 0],
                }),
                interactive: false,
              });
              gridGroupRef.current.addLayer(labelMarker);
            }
          }
        }
      }
    }
  }, [showGeoGrid, showGhanaGrid, currentBasemap]);

  // Keep updateGridOverlayRef pointing to latest updateGridOverlay
  useEffect(() => {
    updateGridOverlayRef.current = updateGridOverlay;
  }, [updateGridOverlay]);

  // Re-draw grid whenever showGeoGrid, showGhanaGrid, dataset or currentBasemap changes
  useEffect(() => {
    updateGridOverlay();
  }, [updateGridOverlay, dataset]);

  // Sync settings basemap default if provided
  useEffect(() => {
    if (settings.defaultBasemap && settings.defaultBasemap !== currentBasemap) {
      setCurrentBasemap(settings.defaultBasemap);
    }
  }, [settings.defaultBasemap]);

  // Update Basemap Tiles when currentBasemap changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    try {
      if (tileLayerRef.current) {
        mapInstanceRef.current.removeLayer(tileLayerRef.current);
      }

      const config = BASEMAP_TILES[currentBasemap] || BASEMAP_TILES['osm'];
      const newTileLayer = L.tileLayer(config.url, {
        maxZoom: config.maxZoom || 22,
        maxNativeZoom: config.maxNativeZoom || 19,
        subdomains: config.subdomains || ['a', 'b', 'c'],
        attribution: config.attribution,
        crossOrigin: 'anonymous',
      }).addTo(mapInstanceRef.current);

      tileLayerRef.current = newTileLayer;
      scheduleInvalidateSize();
    } catch (err) {
      console.warn('Basemap update error:', err);
    }
  }, [currentBasemap]);

  // Update Markers & Lines when Dataset, Settings, or Map Readiness change
  useEffect(() => {
    if (!isMapReady || !mapInstanceRef.current || !markersGroupRef.current || !linesGroupRef.current) return;

    let delayedFitTimer: ReturnType<typeof setTimeout> | null = null;

    try {
      triggerInvalidateSize();

      markersGroupRef.current.clearLayers();
      linesGroupRef.current.clearLayers();

      const hasPoints = dataset.points && dataset.points.length > 0;
      const hasLines = dataset.lines && dataset.lines.length > 0;

      if (!hasPoints && !hasLines) {
        lastFittedStateRef.current = null;
        return;
      }

      const bounds = L.latLngBounds([]);
      // Store the marker in an object so TypeScript preserves the assignment
      // made inside the forEach callback.
      const selectedMarkerToOpen = { current: null as L.Marker | null };

      const isEditPointsMode = activeDrawTool === 'edit_points';

      // 1. Render Points
      if (hasPoints) {
        dataset.points.forEach((pt, index) => {
          if (typeof pt.lat !== 'number' || typeof pt.lon !== 'number' || !isFinite(pt.lat) || !isFinite(pt.lon)) {
            return;
          }

          bounds.extend([pt.lat, pt.lon]);

          const isSelected = selectedPointId === pt.id;
          const markerColor = pt.color || '#10b981';

          // Create Custom DivIcon marker
          const markerHtml = `
            <div class="relative flex items-center justify-center ${isEditPointsMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} select-none group" title="${
              isEditPointsMode
                ? 'Drag to move corner or click to edit coordinates'
                : 'Click for point details, edit, or measure'
            }">
              <div class="w-6 h-6 rounded-full flex items-center justify-center font-mono font-bold text-[10px] shadow-xl transition-all ${
                isEditPointsMode
                  ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-950 animate-pulse scale-110'
                  : ''
              } ${
                isSelected
                  ? 'bg-amber-400 text-slate-950 ring-4 ring-amber-400/80 scale-125 z-50 font-black'
                  : 'text-white border-2 border-white/90 shadow-md hover:scale-110'
              }" style="background-color: ${isSelected ? '#f59e0b' : markerColor}">
                <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
              </div>
              ${
                settings.showPointLabels
                  ? `<div class="absolute left-7 whitespace-nowrap bg-slate-950/95 text-white text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                      isEditPointsMode ? 'border-amber-400 text-amber-200' : 'border-slate-700'
                    } shadow-xl pointer-events-none">
                      ${pt.name}
                    </div>`
                  : ''
              }
            </div>
          `;

          const customIcon = L.divIcon({
            html: markerHtml,
            className: 'custom-map-marker',
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });

          const marker = L.marker([pt.lat, pt.lon], {
            icon: customIcon,
            draggable: isEditPointsMode,
          });

          if (isEditPointsMode) {
            marker.on('dragend', () => {
              const pos = marker.getLatLng();
              const ghana = wgs84ToGhanaGrid(pos.lat, pos.lng);
              const updatedPoint: MapPoint = {
                ...pt,
                lat: Math.round(pos.lat * 1000000) / 1000000,
                lon: Math.round(pos.lng * 1000000) / 1000000,
                eastingFt: Math.round(ghana.eastingFt * 100) / 100,
                northingFt: Math.round(ghana.northingFt * 100) / 100,
                eastingM: Math.round(ghana.eastingM * 100) / 100,
                northingM: Math.round(ghana.northingM * 100) / 100,
              };
              onUpdatePoint?.(updatedPoint);
              setLastDrawnNotice(
                `Moved "${pt.name}" → E: ${updatedPoint.eastingFt?.toLocaleString()} ft, N: ${updatedPoint.northingFt?.toLocaleString()} ft`
              );
            });
          }

          // Popup Content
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
                  <span class="font-semibold text-cyan-400">${pt.lat.toFixed(6)}°</span>
                </div>
                <div class="flex justify-between text-slate-300">
                  <span class="text-slate-400">WGS84 Lon:</span>
                  <span class="font-semibold text-cyan-400">${pt.lon.toFixed(6)}°</span>
                </div>
                <div class="flex justify-between text-emerald-400 pt-1 border-t border-slate-800">
                  <span class="text-slate-400">Ghana Easting:</span>
                  <span class="font-bold">${ghanaFtEasting.toLocaleString()} ft</span>
                </div>
                <div class="flex justify-between text-emerald-400">
                  <span class="text-slate-400">Ghana Northing:</span>
                  <span class="font-bold">${ghanaFtNorthing.toLocaleString()} ft</span>
                </div>
              </div>

              <div class="flex items-center gap-1.5 pt-2 border-t border-slate-800">
                <button type="button" class="btn-edit-pt flex-1 px-2 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-extrabold text-[10px] flex items-center justify-center gap-1 border border-amber-500/30 cursor-pointer">
                  <span>✏️ Edit</span>
                </button>
                <button type="button" class="btn-measure-pt px-2 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-extrabold text-[10px] flex items-center justify-center gap-1 border border-cyan-500/30 cursor-pointer">
                  <span>📏 Measure</span>
                </button>
                <button type="button" class="btn-delete-pt px-2 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400 font-extrabold text-[10px] flex items-center justify-center gap-1 border border-red-500/30 cursor-pointer">
                  <span>🗑️</span>
                </button>
              </div>
            </div>
          `;

          const popup = L.popup({
            className: 'dark-leaflet-popup',
            closeButton: true,
            autoPan: true,
          }).setContent(popupContent);

          // Single-click selection, distance snapping, or quick edit depending on active tool
          marker.on('click', (e) => {
            const currentTool = activeDrawToolRef.current;
            if (currentTool === 'measure_distance') {
              L.DomEvent.stopPropagation(e);
              appendDistanceNode(pt.lat, pt.lon, pt);
              return;
            }
            if (currentTool === 'edit_points') {
              L.DomEvent.stopPropagation(e);
              setEditingPoint(pt);
              return;
            }
            if (currentTool === 'none') {
              L.DomEvent.stopPropagation(e);
              if (onSelectPoint) onSelectPoint(pt);
              marker.bindPopup(popup).openPopup();
              return;
            }
            // Keep single click clean for other drawing/extraction tools
            if (onSelectPoint) onSelectPoint(pt);
          });

          marker.on('dblclick', (e) => {
            if (activeDrawToolRef.current === 'measure_distance') return;
            L.DomEvent.stopPropagation(e);
            marker.bindPopup(popup).openPopup();
          });

          marker.on('popupopen', () => {
            const popupElement = marker.getPopup()?.getElement();
            if (!popupElement) return;

            const editBtn = popupElement.querySelector('.btn-edit-pt');
            const measureBtn = popupElement.querySelector('.btn-measure-pt');
            const deleteBtn = popupElement.querySelector('.btn-delete-pt');

            if (editBtn) {
              editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                marker.closePopup();
                setEditingPoint(pt);
              });
            }

            if (measureBtn) {
              measureBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                marker.closePopup();
                setActiveDrawTool('measure_distance');
                setMeasureDistanceNodes([resolveDistanceNode(pt.lat, pt.lon, pt, 0)]);
                setMeasureDistanceRedoStack([]);
                setLastDrawnNotice(`Measurement started at "${pt.name}". Click next corner pillar or map point.`);
              });
            }

            if (deleteBtn) {
              deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (onDeletePoint) {
                  onDeletePoint(pt.id);
                }
              });
            }
          });

          if (isSelected) {
            selectedMarkerToOpen.current = marker;
          }

          markersGroupRef.current?.addLayer(marker);
        });
      }

      // 2. Render Lines & Polygons
      if (dataset.lines && dataset.lines.length > 0) {
        dataset.lines.forEach((line) => {
          line.coordinates.forEach(([lat, lon]) => {
            if (typeof lat === 'number' && typeof lon === 'number' && isFinite(lat) && isFinite(lon)) {
              bounds.extend([lat, lon]);
            }
          });
          if (line.isPolygon) {
            const polygon = L.polygon(line.coordinates, {
              color: line.strokeColor || '#8b5cf6',
              fillColor: line.fillColor || line.strokeColor || '#8b5cf6',
              fillOpacity: 0.25,
              weight: line.strokeWidth || 3,
              dashArray: line.dashed ? '6, 6' : undefined,
            });
            linesGroupRef.current?.addLayer(polygon);
          } else {
            const polyline = L.polyline(line.coordinates, {
              color: line.strokeColor || '#3b82f6',
              weight: line.strokeWidth || 3,
              dashArray: line.dashed ? '6, 6' : undefined,
              opacity: 0.85,
            });
            linesGroupRef.current?.addLayer(polyline);
          }
        });
      } else if (settings.autoConnectTransect && dataset.points.length >= 2) {
        // Connect sequential points with transect line
        const lineCoords: [number, number][] = dataset.points.map((p) => [p.lat, p.lon]);
        const polyline = L.polyline(lineCoords, {
          color: '#3b82f6',
          weight: 3,
          dashArray: '5, 5',
          opacity: 0.8,
        });
        linesGroupRef.current?.addLayer(polyline);
      }

      // Zoom to fit the plotted parcel when a new dataset is loaded or map initializes
      const nextLineCount = dataset.lines?.length || 0;
      const prevFitted = lastFittedStateRef.current;
      const isNewDataset = !prevFitted || prevFitted.id !== dataset.id;
      const isBulkChange = !!prevFitted && Math.abs(dataset.points.length - prevFitted.pointCount) > 1;
      const isNewLines = !!prevFitted && nextLineCount > prevFitted.lineCount;

      if (isNewDataset || isBulkChange || isNewLines) {
        const focusCoords = computePlotFocusBoundsCoords(dataset);
        const focusBounds = focusCoords.length > 0 ? L.latLngBounds(focusCoords) : bounds;
        if (focusBounds.isValid()) {
          lastFittedStateRef.current = {
            id: dataset.id,
            pointCount: dataset.points.length,
            lineCount: nextLineCount,
          };
          const fitOptions = { padding: [64, 64] as [number, number], maxZoom: 19, animate: false };
          mapInstanceRef.current.fitBounds(focusBounds, fitOptions);
          // Re-apply after flex layout settles on initial transition into GIS Map mode
          delayedFitTimer = setTimeout(() => {
            if (mapInstanceRef.current && focusBounds.isValid()) {
              triggerInvalidateSize();
              mapInstanceRef.current.fitBounds(focusBounds, fitOptions);
            }
          }, 90);
        }
      }

      // Open popup for selected point if applicable
      selectedMarkerToOpen.current?.openPopup();
    } catch (err: any) {
      console.error('Dataset render error on map:', err);
    }

    return () => {
      if (delayedFitTimer) clearTimeout(delayedFitTimer);
    };
  }, [dataset, settings, selectedPointId, isMapReady, activeDrawTool === 'edit_points']);

  // Smoothly zoom/fly to coordinate
  const handleZoomTo = useCallback((lat: number, lon: number) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lon], 16, { animate: true, duration: 1.2 });
    }
  }, []);

  // Helper to calculate total length/perimeter of drafting geometry in meters & feet
  const calculateDraftDistance = useCallback(
    (points: MapPoint[], isClosed: boolean = false): { meters: number; feet: number } => {
      if (points.length < 2) return { meters: 0, feet: 0 };
      let totalMeters = 0;
      for (let i = 0; i < points.length - 1; i++) {
        const p1 = L.latLng(points[i].lat, points[i].lon);
        const p2 = L.latLng(points[i + 1].lat, points[i + 1].lon);
        totalMeters += p1.distanceTo(p2);
      }
      if (isClosed && points.length >= 3) {
        const pFirst = L.latLng(points[0].lat, points[0].lon);
        const pLast = L.latLng(points[points.length - 1].lat, points[points.length - 1].lon);
        totalMeters += pLast.distanceTo(pFirst);
      }
      return { meters: totalMeters, feet: totalMeters * 3.28084 };
    },
    []
  );

  // Live Draft Geometry Rendering Effect (For interactive Coordinate Entry Tool)
  useEffect(() => {
    if (!mapInstanceRef.current || !draftGroupRef.current) return;

    draftGroupRef.current.clearLayers();

    if (!draftPoints || draftPoints.length === 0) return;

    const isPoly = draftMode === 'polygon';

    // 1. Render Draft Vertices / Pins with distinct styling
    draftPoints.forEach((pt, index) => {
      const isFirst = index === 0;
      const isLast = index === draftPoints.length - 1;

      let badgeBg = 'bg-amber-400 text-slate-950 ring-amber-400/60';
      let badgeLabel = `${index + 1}`;
      let extraClass = '';

      if (isPoly && isFirst) {
        // Vertex #1 is the closing target anchor!
        badgeBg = 'bg-emerald-400 text-slate-950 ring-emerald-400/80 font-black';
        badgeLabel = 'V1 🎯';
        extraClass = 'ring-4 animate-pulse';
      } else if (isLast) {
        // Active latest vertex
        badgeBg = 'bg-amber-400 text-slate-950 ring-amber-400/80 font-black';
        extraClass = 'ring-4 animate-bounce';
      } else {
        badgeBg = 'bg-slate-800 text-amber-300 ring-amber-500/40 border border-amber-500/50';
      }

      const markerHtml = `
        <div class="relative flex items-center justify-center">
          <div class="w-7 h-7 rounded-full flex items-center justify-center font-black text-[11px] shadow-2xl transition-all ${badgeBg} ${extraClass}">
            ${badgeLabel}
          </div>
          <div class="absolute left-8 whitespace-nowrap bg-slate-950/95 text-amber-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border border-amber-500/50 shadow-2xl flex items-center gap-1.5">
            <span>${pt.name}</span>
            <span class="text-slate-400 font-normal">E:${pt.eastingFt?.toFixed(0) ?? '—'} N:${pt.northingFt?.toFixed(0) ?? '—'}</span>
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: markerHtml,
        className: 'draft-map-marker',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([pt.lat, pt.lon], { icon: customIcon });

      // Add detailed popup to draft vertex on click
      const popupHtml = `
        <div class="p-3 bg-slate-900 text-slate-100 rounded-xl border border-slate-700 font-sans min-w-[200px]">
          <div class="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5 mb-2">
            <span class="font-extrabold text-xs text-amber-400 uppercase tracking-wider">Draft Vertex #${index + 1}</span>
            ${isPoly && isFirst ? '<span class="text-[10px] font-bold text-emerald-400 bg-emerald-500/20 px-1.5 py-0.5 rounded">Closing Target</span>' : ''}
          </div>
          <div class="text-xs font-bold text-white mb-2">${pt.name}</div>
          <div class="space-y-1 font-mono text-[11px]">
            <div class="flex justify-between"><span class="text-slate-400">Easting:</span><span class="text-amber-300 font-bold">${pt.eastingFt?.toLocaleString() ?? '—'} ft</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Northing:</span><span class="text-amber-300 font-bold">${pt.northingFt?.toLocaleString() ?? '—'} ft</span></div>
            <div class="flex justify-between border-t border-slate-800 pt-1 mt-1"><span class="text-slate-400">Lat:</span><span>${pt.lat.toFixed(6)}°</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Lon:</span><span>${pt.lon.toFixed(6)}°</span></div>
          </div>
        </div>
      `;
      marker.bindPopup(popupHtml, { className: 'dark-leaflet-popup' });

      draftGroupRef.current?.addLayer(marker);
    });

    // 2. Render Draft Segments & Polygon Fill Preview
    if (draftPoints.length >= 2) {
      const coords: [number, number][] = draftPoints.map((p) => [p.lat, p.lon]);

      // Drawn Active Segments (1 -> 2 -> ... -> N)
      const activePolyline = L.polyline(coords, {
        color: isPoly ? '#a855f7' : '#3b82f6',
        weight: 4,
        dashArray: '8, 8',
        opacity: 0.95,
      });
      draftGroupRef.current.addLayer(activePolyline);

      // Distinct Closing Segment Guide for Polygon Mode
      if (isPoly) {
        // Draw dashed guide segment from Vertex #N back to Vertex #1
        const closingSegment = L.polyline([coords[coords.length - 1], coords[0]], {
          color: '#06b6d4', // Cyan guide line
          weight: 3,
          dashArray: '4, 8',
          opacity: 0.9,
        });
        draftGroupRef.current.addLayer(closingSegment);

        // Render filled polygon area preview if N >= 3
        if (draftPoints.length >= 3) {
          const closedCoords = [...coords, coords[0]];
          const polyPreview = L.polygon(closedCoords, {
            color: '#a855f7',
            fillColor: '#a855f7',
            fillOpacity: 0.2,
            weight: 2,
            dashArray: '4, 4',
          });
          draftGroupRef.current.addLayer(polyPreview);
        }
      }
    }
  }, [draftPoints, draftMode, calculateDraftDistance]);

  // Freehand Drawing Interaction Effect
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!freehandLayerRef.current) {
      freehandLayerRef.current = L.layerGroup().addTo(map);
    }

    if (!isFreehandMode) {
      map.getContainer().style.cursor = '';
      try {
        map.dragging.enable();
      } catch (e) {}
      freehandLayerRef.current.clearLayers();
      return;
    }

    // Apply crosshair cursor when freehand mode active
    map.getContainer().style.cursor = 'crosshair';

    const updatePreview = () => {
      if (!freehandLayerRef.current) return;
      freehandLayerRef.current.clearLayers();
      const pts = freehandStrokeRef.current;
      if (pts.length < 2) return;

      if (freehandType === 'polygon') {
        if (pts.length >= 3) {
          const poly = L.polygon(pts, {
            color: drawColor,
            fillColor: drawColor,
            fillOpacity: 0.35,
            weight: drawWidth,
          });
          freehandLayerRef.current.addLayer(poly);
        } else {
          const line = L.polyline(pts, {
            color: drawColor,
            weight: drawWidth,
            dashArray: '4, 4',
          });
          freehandLayerRef.current.addLayer(line);
        }
      } else {
        const line = L.polyline(pts, {
          color: drawColor,
          weight: drawWidth,
        });
        freehandLayerRef.current.addLayer(line);
      }
    };

    const handleStart = (e: L.LeafletMouseEvent | L.LeafletEvent) => {
      const origEvent = 'originalEvent' in e ? (e.originalEvent as MouseEvent | TouchEvent) : null;
      if (origEvent) {
        const target = origEvent.target as HTMLElement | null;
        if (target && target.closest('[data-export-hide="true"], .leaflet-control, input, button, select, [role="button"]')) {
          return;
        }
        if ('button' in origEvent && origEvent.button !== undefined && origEvent.button !== 0) {
          return;
        }
      }

      isDrawingFreehandRef.current = true;
      try {
        map.dragging.disable();
      } catch (err) {}

      const latlng = 'latlng' in e ? (e as L.LeafletMouseEvent).latlng : null;
      if (!latlng) return;

      freehandStrokeRef.current = [[latlng.lat, latlng.lng]];
      updatePreview();
    };

    const handleMove = (e: L.LeafletMouseEvent | L.LeafletEvent) => {
      if (!isDrawingFreehandRef.current) return;
      const latlng = 'latlng' in e ? (e as L.LeafletMouseEvent).latlng : null;
      if (!latlng) return;

      const stroke = freehandStrokeRef.current;
      if (stroke.length > 0) {
        const last = stroke[stroke.length - 1];
        const dist = L.latLng(last[0], last[1]).distanceTo(latlng);
        if (dist < 1.0) return;
      }

      stroke.push([latlng.lat, latlng.lng]);
      updatePreview();
    };

    const handleEnd = () => {
      if (!isDrawingFreehandRef.current) return;
      isDrawingFreehandRef.current = false;
      try {
        map.dragging.enable();
      } catch (err) {}

      const pts = freehandStrokeRef.current;
      if (pts.length >= 2) {
        const isPoly = freehandType === 'polygon';
        const finalCoords = [...pts];

        if (isPoly && finalCoords.length >= 3) {
          const first = finalCoords[0];
          const last = finalCoords[finalCoords.length - 1];
          if (first[0] !== last[0] || first[1] !== last[1]) {
            finalCoords.push([first[0], first[1]]);
          }
        }

        const autoCount = (dataset.lines?.length || 0) + 1;
        const nameToUse = drawLabel.trim() || `Drawn ${isPoly ? 'Polygon' : 'Line'} #${autoCount}`;

        const newFeature: MapLine = {
          id: `freehand_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          name: nameToUse,
          coordinates: finalCoords,
          strokeColor: drawColor,
          strokeWidth: drawWidth,
          isPolygon: isPoly,
          fillColor: isPoly ? drawColor : undefined,
        };

        if (onAddLine) {
          onAddLine(newFeature);
          setLastDrawnNotice(`Added "${nameToUse}" to map dataset`);
        }
      }

      freehandStrokeRef.current = [];
      if (freehandLayerRef.current) {
        freehandLayerRef.current.clearLayers();
      }
    };

    map.on('mousedown', handleStart);
    map.on('mousemove', handleMove);
    map.on('mouseup', handleEnd);

    map.on('touchstart', handleStart);
    map.on('touchmove', handleMove);
    map.on('touchend', handleEnd);

    return () => {
      map.off('mousedown', handleStart);
      map.off('mousemove', handleMove);
      map.off('mouseup', handleEnd);

      map.off('touchstart', handleStart);
      map.off('touchmove', handleMove);
      map.off('touchend', handleEnd);

      map.getContainer().style.cursor = '';
      try {
        map.dragging.enable();
      } catch (err) {}
      if (freehandLayerRef.current) {
        freehandLayerRef.current.clearLayers();
      }
    };
  }, [isFreehandMode, freehandType, drawColor, drawWidth, drawLabel, onAddLine, dataset.lines]);

  // Map Click Listener for Point, Line, Polygon, Distance Measurement & Extraction tools
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (activeDrawTool === 'none' || activeDrawTool === 'freehand' || activeDrawTool === 'edit_points') return;

    map.getContainer().style.cursor = 'crosshair';

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      const origEvent = e.originalEvent as MouseEvent;
      if (origEvent) {
        const target = origEvent.target as HTMLElement | null;
        if (target && target.closest('[data-export-hide="true"], .leaflet-control, input, button, select, [role="button"]')) {
          return;
        }
      }

      const { lat, lng } = e.latlng;

      if (activeDrawTool === 'measure_distance') {
        appendDistanceNode(lat, lng);
      } else if (activeDrawTool === 'coord_extract') {
        const ghana = wgs84ToGhanaGrid(lat, lng);
        setExtractedCorners((prev) => {
          const nextIdx = prev.length + 1;
          const cornerName = `SGGA.C3335/26/${nextIdx}`;
          const newCorner: ExtractedPlotCorner = {
            id: `ext_${Date.now()}_${nextIdx}`,
            name: cornerName,
            index: nextIdx,
            lat,
            lng,
            eastingFt: ghana.eastingFt,
            northingFt: ghana.northingFt,
            eastingM: ghana.eastingM,
            northingM: ghana.northingM,
          };
          const updated = [...prev, newCorner];
          setLastDrawnNotice(
            `Extracted Corner #${nextIdx}: E ${ghana.eastingFt.toLocaleString()} ft, N ${ghana.northingFt.toLocaleString()} ft (${updated.length} of 4 corners captured)`
          );
          return updated;
        });
        setExtractedCoordinate({
          lat,
          lng,
          eastingFt: ghana.eastingFt,
          northingFt: ghana.northingFt,
          eastingM: ghana.eastingM,
          northingM: ghana.northingM,
        });
      } else if (activeDrawTool === 'measure_area') {
        if (activeVertices.length >= 3) {
          const first = activeVertices[0];
          const firstLatLng = L.latLng(first[0], first[1]);
          const clickPt = map.latLngToContainerPoint(e.latlng);
          const firstPt = map.latLngToContainerPoint(firstLatLng);
          const pixelDist = clickPt.distanceTo(firstPt);

          if (pixelDist < 25) {
            setIsClosePolyConfirmOpen(true);
            return;
          }
        }

        setActiveVertices((prev) => {
          const next = [...prev, [lat, lng] as [number, number]];
          setVertexRedoStack([]);
          return next;
        });
      } else if (activeDrawTool === 'point') {
        const ghanaRes = wgs84ToGhanaGrid(lat, lng);
        const autoNum = (dataset.points?.length || 0) + 1;
        const ptName = drawLabel.trim() || `Point #${autoNum}`;

        const newPoint: MapPoint = {
          id: `pt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          name: ptName,
          lat: Math.round(lat * 1000000) / 1000000,
          lon: Math.round(lng * 1000000) / 1000000,
          eastingFt: ghanaRes.eastingFt,
          northingFt: ghanaRes.northingFt,
          color: drawColor,
        };

        if (onAddPoint) {
          onAddPoint(newPoint);
          setAddedPointHistory((prev) => [...prev, newPoint]);
          setUndonePointStack([]);
          setLastDrawnNotice(`Added Point "${ptName}" (E:${ghanaRes.eastingFt.toLocaleString()} ft, N:${ghanaRes.northingFt.toLocaleString()} ft)`);
        }
      } else if (activeDrawTool === 'cadastral_box') {
        const ghana = wgs84ToGhanaGrid(lat, lng);
        const nextVerts = [...activeVertices, [lat, lng] as [number, number]];
        setVertexRedoStack([]);
        setActiveVertices(nextVerts);

        if (nextVerts.length === 4) {
          // 4 corners clicked! Calculate Ghana Grid bounding box for 4 intersecting grid lines
          const eastings = nextVerts.map((v) => wgs84ToGhanaGrid(v[0], v[1]).eastingFt);
          const northings = nextVerts.map((v) => wgs84ToGhanaGrid(v[0], v[1]).northingFt);

          const minE = Math.min(...eastings);
          const maxE = Math.max(...eastings);
          const minN = Math.min(...northings);
          const maxN = Math.max(...northings);

          const gridInterval = 1000;
          const eMin = Math.floor(minE / gridInterval) * gridInterval;
          const eMax = Math.ceil(maxE / gridInterval) * gridInterval;
          const nMin = Math.floor(minN / gridInterval) * gridInterval;
          const nMax = Math.ceil(maxN / gridInterval) * gridInterval;

          setLastDrawnNotice(`4-Corner Cadastral Box created! (E:${eMin}-${eMax}, N:${nMin}-${nMax})`);

          if (onOpenCadastralPlan) {
            onOpenCadastralPlan({
              eastingMin: eMin,
              eastingMax: eMax,
              northingMin: nMin,
              northingMax: nMax,
              gridInterval,
            });
          }
        } else {
          setLastDrawnNotice(`Corner ${nextVerts.length} / 4 placed (E:${ghana.eastingFt.toLocaleString()} ft, N:${ghana.northingFt.toLocaleString()} ft)`);
        }
      } else if (activeDrawTool === 'line') {
        setActiveVertices((prev) => {
          const next = [...prev, [lat, lng] as [number, number]];
          setVertexRedoStack([]);
          return next;
        });
      } else if (activeDrawTool === 'polygon') {
        if (activeVertices.length >= 3) {
          const first = activeVertices[0];
          const firstLatLng = L.latLng(first[0], first[1]);
          const clickPt = map.latLngToContainerPoint(e.latlng);
          const firstPt = map.latLngToContainerPoint(firstLatLng);
          const pixelDist = clickPt.distanceTo(firstPt);

          if (pixelDist < 25) {
            setIsClosePolyConfirmOpen(true);
            return;
          }
        }

        setActiveVertices((prev) => {
          const next = [...prev, [lat, lng] as [number, number]];
          setVertexRedoStack([]);
          return next;
        });
      }
    };

    map.on('click', handleMapClick);

    return () => {
      map.off('click', handleMapClick);
      map.getContainer().style.cursor = '';
    };
  }, [activeDrawTool, activeVertices, drawLabel, drawColor, onAddPoint, dataset.points, appendDistanceNode]);

  // Render Active Vertices for Point-to-Point Drawing & Area Measurement
  useEffect(() => {
    if (!draftGroupRef.current || !mapInstanceRef.current) return;

    if (
      activeVertices.length === 0 ||
      (activeDrawTool !== 'line' &&
        activeDrawTool !== 'polygon' &&
        activeDrawTool !== 'cadastral_box' &&
        activeDrawTool !== 'measure_area')
    ) {
      if (draftPoints.length === 0) {
        draftGroupRef.current.clearLayers();
      }
      return;
    }

    draftGroupRef.current.clearLayers();
    const map = mapInstanceRef.current;
    const isPoly = activeDrawTool === 'polygon' || activeDrawTool === 'measure_area';
    const isCadastralBox = activeDrawTool === 'cadastral_box';
    const isMeasureArea = activeDrawTool === 'measure_area';

    // 1. Render Vertices Badges
    activeVertices.forEach((coord, idx) => {
      const isFirst = idx === 0;
      const isTarget = isPoly && isFirst && activeVertices.length >= 3;

      const markerHtml = `
        <div class="relative flex items-center justify-center cursor-pointer">
          <div class="w-7 h-7 rounded-full flex items-center justify-center font-black text-[11px] shadow-2xl transition-transform ${
            isCadastralBox
              ? 'bg-pink-900 text-pink-300 border-2 border-pink-400'
              : isMeasureArea
              ? 'bg-pink-600 text-white border-2 border-pink-300 ring-2 ring-pink-500/50'
              : isTarget
              ? 'bg-purple-500 text-white ring-4 ring-cyan-400 scale-125 animate-bounce'
              : 'bg-slate-900 text-amber-300 border-2 border-amber-400'
          }" style="border-color: ${isCadastralBox ? '#ec4899' : isMeasureArea ? '#f43f5e' : drawColor}">
            ${isCadastralBox ? `C${idx + 1}` : isMeasureArea ? `P${idx + 1}` : idx + 1}
          </div>
          ${
            isTarget
              ? `<div class="absolute left-8 whitespace-nowrap bg-purple-950 text-cyan-300 text-[10px] font-bold px-2 py-0.5 rounded-md border border-cyan-400 shadow-2xl animate-pulse">
                  Click to Close Shape
                </div>`
              : isCadastralBox
              ? `<div class="absolute left-8 whitespace-nowrap bg-slate-950 text-pink-300 text-[10px] font-bold px-2 py-0.5 rounded-md border border-pink-400 shadow-2xl">
                  Corner ${idx + 1} of 4
                </div>`
              : isMeasureArea
              ? `<div class="absolute left-8 whitespace-nowrap bg-slate-950 text-pink-200 text-[10px] font-bold px-2 py-0.5 rounded-md border border-pink-500/50 shadow-2xl">
                  Corner #${idx + 1}
                </div>`
              : ''
          }
        </div>
      `;

      const customIcon = L.divIcon({
        html: markerHtml,
        className: 'active-vertex-marker',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker(coord, { icon: customIcon });

      if (isTarget) {
        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          setIsClosePolyConfirmOpen(true);
        });
      }

      draftGroupRef.current?.addLayer(marker);
    });

    // 2. Render Connecting Lines & Segment Length Labels
    if (activeVertices.length >= 2) {
      const polyline = L.polyline(activeVertices, {
        color: isCadastralBox ? '#ec4899' : isMeasureArea ? '#f43f5e' : drawColor,
        weight: drawWidth,
        dashArray: isCadastralBox ? '4, 4' : isMeasureArea ? '5, 5' : '6, 6',
      });
      draftGroupRef.current.addLayer(polyline);

      for (let i = 0; i < activeVertices.length - 1; i++) {
        const p1 = L.latLng(activeVertices[i][0], activeVertices[i][1]);
        const p2 = L.latLng(activeVertices[i + 1][0], activeVertices[i + 1][1]);
        const distM = map.distance(p1, p2);
        const distFt = distM * 3.28084;

        const midLat = (p1.lat + p2.lat) / 2;
        const midLon = (p1.lng + p2.lng) / 2;

        const badgeHtml = `
          <div class="px-2 py-0.5 rounded-md bg-slate-950/90 border border-slate-700 text-slate-200 text-[9px] font-mono font-bold shadow-lg select-none backdrop-blur">
            ${Math.round(distM)}m (${Math.round(distFt)}ft)
          </div>
        `;

        const distMarker = L.marker([midLat, midLon], {
          icon: L.divIcon({
            html: badgeHtml,
            className: 'segment-dist-badge',
            iconSize: [0, 0],
            iconAnchor: [20, 10],
          }),
          interactive: false,
        });

        draftGroupRef.current.addLayer(distMarker);
      }
    }

    // 3. Render Polygon or Cadastral Box Closing Line & Fill Preview
    if ((isPoly || isCadastralBox) && activeVertices.length >= 2) {
      const pN = activeVertices[activeVertices.length - 1];
      const p1 = activeVertices[0];

      const closingLine = L.polyline([pN, p1], {
        color: isCadastralBox ? '#ec4899' : isMeasureArea ? '#f43f5e' : '#06b6d4',
        weight: 2,
        dashArray: '3, 6',
      });
      draftGroupRef.current.addLayer(closingLine);

      if (activeVertices.length >= 3) {
        const polygonPreview = L.polygon(activeVertices, {
          color: isCadastralBox ? '#ec4899' : isMeasureArea ? '#f43f5e' : drawColor,
          fillColor: isCadastralBox ? '#f43f5e' : isMeasureArea ? '#ec4899' : drawColor,
          fillOpacity: isCadastralBox ? 0.15 : isMeasureArea ? 0.25 : 0.25,
          weight: drawWidth,
          dashArray: '4, 4',
        });
        draftGroupRef.current.addLayer(polygonPreview);
      }
    }
  }, [activeVertices, activeDrawTool, drawColor, drawWidth, draftPoints]);

  // Render Distance Measurement Lines, Pillar Pins & Bearing/Distance Labels
  useEffect(() => {
    if (!distanceLayerRef.current || !mapInstanceRef.current) return;
    const group = distanceLayerRef.current;
    group.clearLayers();

    if (activeDrawTool !== 'measure_distance' || measureDistanceNodes.length === 0) return;

    measureDistanceNodes.forEach((node, idx) => {
      const markerHtml = `
        <div class="relative flex items-center justify-center pointer-events-none select-none">
          <div class="w-7 h-7 rounded-full flex items-center justify-center font-mono font-black text-[11px] shadow-2xl border-2 border-white ${
            node.isPillar ? 'bg-amber-400 text-slate-950 ring-2 ring-cyan-400' : 'bg-cyan-500 text-slate-950'
          }">
            ${idx + 1}
          </div>
          <div class="absolute left-8 whitespace-nowrap bg-slate-950/95 text-cyan-200 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border border-cyan-500/60 shadow-2xl">
            ${node.label}
          </div>
        </div>
      `;

      const marker = L.marker([node.lat, node.lon], {
        icon: L.divIcon({
          html: markerHtml,
          className: 'distance-measure-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
        interactive: false,
        zIndexOffset: 1500,
      });
      group.addLayer(marker);
    });

    if (measureDistanceNodes.length >= 2) {
      const coords = measureDistanceNodes.map((n) => [n.lat, n.lon] as [number, number]);
      const line = L.polyline(coords, {
        color: '#06b6d4',
        weight: 3.5,
        dashArray: '6, 5',
        opacity: 0.95,
      });
      group.addLayer(line);

      for (let i = 0; i < measureDistanceNodes.length - 1; i++) {
        const a = measureDistanceNodes[i];
        const b = measureDistanceNodes[i + 1];
        const res = calculateBearingAndDistance(a.eastingFt, a.northingFt, b.eastingFt, b.northingFt);
        const exactFt = Math.hypot(b.eastingFt - a.eastingFt, b.northingFt - a.northingFt);
        const distM = exactFt * 0.3048;
        const midLat = (a.lat + b.lat) / 2;
        const midLon = (a.lon + b.lon) / 2;

        const badgeHtml = `
          <div style="transform: translate(-50%, -50%); white-space: nowrap;" class="px-2 py-0.5 rounded-md bg-slate-950/95 border border-cyan-400/70 text-cyan-200 text-[10px] font-mono font-bold shadow-xl select-none backdrop-blur">
            ${exactFt.toFixed(1)} ft (${distM.toFixed(1)} m) · ${res.bearingFormatted}
          </div>
        `;
        const badgeMarker = L.marker([midLat, midLon], {
          icon: L.divIcon({
            html: badgeHtml,
            className: 'distance-segment-badge',
            iconSize: [0, 0],
            iconAnchor: [0, 0],
          }),
          interactive: false,
          zIndexOffset: 1600,
        });
        group.addLayer(badgeMarker);
      }
    }
  }, [measureDistanceNodes, activeDrawTool]);

  // Render Extracted Plot Corners on Map (v3.1.8)
  useEffect(() => {
    if (!mapInstanceRef.current || !extractedCornersGroupRef.current) return;
    const group = extractedCornersGroupRef.current;
    group.clearLayers();

    if (extractedCorners.length === 0) return;

    // 1. Plot corner markers with beacon index badge & tooltip
    extractedCorners.forEach((c) => {
      const markerHtml = `
        <div style="position: relative; display: flex; align-items: center; justify-content: center; transform: translate(-50%, -50%);">
          <div style="width: 28px; height: 28px; border-radius: 9999px; background: #06b6d4; color: #020617; font-weight: 900; font-size: 13px; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.5); border: 2px solid #ffffff; user-select: none;">
            ${c.index}
          </div>
          <div style="position: absolute; left: 32px; background: rgba(2, 6, 23, 0.95); border: 1px solid rgba(6, 182, 212, 0.6); border-radius: 6px; padding: 2px 6px; font-size: 10px; color: #a5f3fc; font-family: monospace; font-weight: bold; white-space: nowrap; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); pointer-events: none;">
            ${c.name}
          </div>
        </div>
      `;

      const marker = L.marker([c.lat, c.lng], {
        icon: L.divIcon({
          html: markerHtml,
          className: 'extracted-corner-badge',
          iconSize: [0, 0],
        }),
      });

      marker.bindTooltip(
        `<b>${c.name}</b><br/>Easting (Y): ${c.eastingFt.toFixed(2)} ft<br/>Northing (X): ${c.northingFt.toFixed(2)} ft<br/>Lat/Lon: ${c.lat.toFixed(6)}°, ${c.lng.toFixed(6)}°`,
        { direction: 'top', offset: [0, -15] }
      );

      group.addLayer(marker);
    });

    // 2. Connecting polyline between corners
    if (extractedCorners.length >= 2) {
      const coords = extractedCorners.map((c) => [c.lat, c.lng] as [number, number]);
      const polyline = L.polyline(coords, {
        color: '#06b6d4',
        weight: 3,
        dashArray: '5, 5',
      });
      group.addLayer(polyline);

      // Distances on segments
      for (let i = 0; i < extractedCorners.length - 1; i++) {
        const p1 = extractedCorners[i];
        const p2 = extractedCorners[i + 1];
        const distFt = Math.hypot(p2.eastingFt - p1.eastingFt, p2.northingFt - p1.northingFt);
        const midLat = (p1.lat + p2.lat) / 2;
        const midLng = (p1.lng + p2.lng) / 2;

        const badgeHtml = `
          <div style="padding: 2px 6px; border-radius: 6px; background: rgba(2, 6, 23, 0.92); border: 1px solid rgba(6, 182, 212, 0.4); color: #67e8f9; font-size: 9px; font-family: monospace; font-weight: bold; box-shadow: 0 4px 6px rgba(0,0,0,0.3); white-space: nowrap;">
            ${distFt.toFixed(1)}ft
          </div>
        `;

        const distMarker = L.marker([midLat, midLng], {
          icon: L.divIcon({
            html: badgeHtml,
            className: 'corner-dist-badge',
            iconSize: [0, 0],
            iconAnchor: [15, 8],
          }),
          interactive: false,
        });

        group.addLayer(distMarker);
      }
    }

    // 3. If >= 3 corners, draw closing segment and polygon fill
    if (extractedCorners.length >= 3) {
      const coords = extractedCorners.map((c) => [c.lat, c.lng] as [number, number]);
      const closing = L.polyline(
        [
          [extractedCorners[extractedCorners.length - 1].lat, extractedCorners[extractedCorners.length - 1].lng],
          [extractedCorners[0].lat, extractedCorners[0].lng],
        ],
        {
          color: '#ec4899',
          weight: 2.5,
          dashArray: '3, 4',
        }
      );
      group.addLayer(closing);

      const poly = L.polygon(coords, {
        color: '#06b6d4',
        weight: 2,
        fillColor: '#06b6d4',
        fillOpacity: 0.16,
      });
      group.addLayer(poly);
    }
  }, [extractedCorners]);

  // Computed plot area for extracted corners (v3.1.8)
  const extractedArea = useMemo(() => {
    if (extractedCorners.length < 3) return null;
    const beacons = extractedCorners.map((c) => ({
      id: c.id,
      name: c.name,
      lat: c.lat,
      lon: c.lng,
      eastingFt: c.eastingFt,
      northingFt: c.northingFt,
    }));
    return calculateParcelArea(beacons);
  }, [extractedCorners]);

  // Save extracted corners to dataset and immediately open the Cadastral Plan Canvas (v3.1.8)
  const handleSaveAndViewInCanvas = useCallback(() => {
    if (extractedCorners.length < 3) {
      setLastDrawnNotice('Please extract at least 3 or 4 plot corners to form a parcel.');
      return;
    }

    const newPoints: MapPoint[] = extractedCorners.map((c, i) => ({
      id: `pt_corner_${Date.now()}_${i + 1}`,
      name: c.name || `SGGA.C3335/26/${i + 1}`,
      lat: Math.round(c.lat * 1000000) / 1000000,
      lon: Math.round(c.lng * 1000000) / 1000000,
      eastingFt: Math.round(c.eastingFt * 100) / 100,
      northingFt: Math.round(c.northingFt * 100) / 100,
      group: 'Boundary Corner Beacon',
      color: '#06b6d4',
    }));

    const polyCoords: [number, number][] = extractedCorners.map((c) => [c.lat, c.lng]);
    polyCoords.push([polyCoords[0][0], polyCoords[0][1]]);

    const boundaryLine: MapLine = {
      id: `line_plot_${Date.now()}`,
      name: `Cadastral Parcel (${extractedCorners.length} Corners)`,
      coordinates: polyCoords,
      strokeColor: '#ec4899',
      strokeWidth: 3,
      isPolygon: true,
      fillColor: 'rgba(236, 72, 153, 0.2)',
    };

    const parcelTitle = `Plot (${extractedCorners.length} Extracted Corners)`;
    const newDataset: MapDataset = {
      id: `dataset_extracted_${Date.now()}`,
      title: parcelTitle,
      sourceFormat: 'csv',
      points: newPoints,
      lines: [boundaryLine],
      metadata: {
        figureTitle: parcelTitle,
        crsUsed: 'EPSG:2136 / Ghana National Grid',
        notes: `Cadastral parcel created from ${extractedCorners.length} extracted building/plot corners`,
      },
      createdAt: new Date().toISOString(),
    };

    if (onDatasetParsed) {
      onDatasetParsed(newDataset);
    } else {
      newPoints.forEach((pt) => onAddPoint && onAddPoint(pt));
      if (onAddLine) onAddLine(boundaryLine, newPoints);
    }

    if (onOpenCadastralPlan) {
      setTimeout(() => {
        onOpenCadastralPlan('A4', 2500, 'preview');
      }, 60);
    }

    setLastDrawnNotice(`Plot saved with ${extractedCorners.length} corners! Opening Cadastral Plan Canvas...`);
  }, [extractedCorners, onDatasetParsed, onAddPoint, onAddLine, onOpenCadastralPlan]);

  // Export extracted corners to standard cadastral CSV format (northing,easting,label)
  const handleExportCornersCSV = useCallback(() => {
    if (extractedCorners.length === 0) return;
    const csvRows = ['northing,easting,label'];
    extractedCorners.forEach((c) => {
      csvRows.push(`${c.northingFt.toFixed(2)},${c.eastingFt.toFixed(2)},${c.name}`);
    });
    // Add closure row back to first corner
    const first = extractedCorners[0];
    csvRows.push(`${first.northingFt.toFixed(2)},${first.eastingFt.toFixed(2)},${first.name}`);

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Extracted_Plot_Corners_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setLastDrawnNotice('Downloaded Extracted Corners CSV!');
  }, [extractedCorners]);

  const handleUndoLastCorner = useCallback(() => {
    setExtractedCorners((prev) => {
      if (prev.length === 0) return prev;
      const next = prev.slice(0, -1);
      if (next.length > 0) {
        const last = next[next.length - 1];
        setExtractedCoordinate({
          lat: last.lat,
          lng: last.lng,
          eastingFt: last.eastingFt,
          northingFt: last.northingFt,
          eastingM: last.eastingM,
          northingM: last.northingM,
        });
      } else {
        setExtractedCoordinate(null);
      }
      setLastDrawnNotice(`Removed last corner (${next.length} remaining)`);
      return next;
    });
  }, []);

  const handleClearAllCorners = useCallback(() => {
    setExtractedCorners([]);
    setExtractedCoordinate(null);
    setLastDrawnNotice('Cleared all extracted corners');
  }, []);

  const handleDeleteCorner = useCallback((id: string) => {
    setExtractedCorners((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      return filtered.map((c, i) => ({
        ...c,
        index: i + 1,
        name: c.name.startsWith('SGGA.C3335/26/') ? `SGGA.C3335/26/${i + 1}` : c.name,
      }));
    });
  }, []);

  const handleUpdateCornerName = useCallback((id: string, newName: string) => {
    setExtractedCorners((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name: newName } : c))
    );
  }, []);

  // Recenter / Fit Plot Parcel
  const handleRecenter = () => {
    if (!mapInstanceRef.current) return;
    const focusCoords = computePlotFocusBoundsCoords(datasetRef.current);
    if (focusCoords.length === 0) return;
    try {
      triggerInvalidateSize();
      const bounds = L.latLngBounds(focusCoords);
      if (bounds.isValid()) {
        mapInstanceRef.current.fitBounds(bounds, { padding: [64, 64], maxZoom: 19 });
      }
    } catch (e) {
      console.warn('Recenter error:', e);
    }
  };

  const handleZoomIn = () => {
    mapInstanceRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapInstanceRef.current?.zoomOut();
  };

  useEffect(() => {
    if (onRegisterMapActionsRef.current) {
      onRegisterMapActionsRef.current({
        zoomIn: handleZoomIn,
        zoomOut: handleZoomOut,
        recenter: handleRecenter,
        toggleFullscreen,
      });
    }
  }, [dataset.points, isFullscreen]);

  const handleRetryRender = () => {
    setRenderError(null);
    setIsMapReady(false);
    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.remove();
      } catch (e) {}
      mapInstanceRef.current = null;
    }
    scheduleInvalidateSize();
  };

  if (renderError) {
    return (
      <div className={`relative w-full h-full min-h-[400px] flex flex-col items-center justify-center p-6 bg-slate-950 border border-slate-800 rounded-2xl text-center space-y-4 ${className}`}>
        <div className="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-white">Map View Render Exception</h3>
          <p className="text-xs text-slate-400 max-w-sm">{renderError}</p>
        </div>
        <button
          onClick={handleRetryRender}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-amber-500/20"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Reload Map View</span>
        </button>
      </div>
    );
  }

  return (
    <div
      ref={mapWrapperRef}
      className={`relative w-full h-full min-h-0 min-w-0 overflow-hidden bg-slate-950 ${className}`}
    >
      {/* Map DOM Element */}
      <div
        ref={mapContainerRef}
        className="w-full h-full min-h-0 min-w-0 z-0 bg-slate-950"
        style={{ width: '100%', height: '100%' }}
      />

      {/* Map Town & Locality Search Bar (Top-Center) */}
      <div
        data-export-hide="true"
        className={`absolute z-20 left-1/2 -translate-x-1/2 w-full max-w-xs sm:max-w-sm md:max-w-md px-3 pointer-events-auto transition-all duration-200 ${
          activeDrawTool !== 'none' || (draftPoints && draftPoints.length > 0)
            ? 'top-16'
            : 'top-3.5'
        }`}
      >
        <MapSearchBar
          onLocationSelected={handleSearchLocationSelected}
        />
      </div>

      {/* Full Screen Mode Notice Banner */}
      {isFullscreen && !onToggleFullscreen && (
        <div data-export-hide="true" className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 backdrop-blur border border-amber-500/40 px-3.5 py-1.5 rounded-full shadow-2xl text-amber-400 text-xs font-bold flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span>Full Screen Map Canvas</span>
          <button
            onClick={toggleFullscreen}
            className="ml-2 px-2.5 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 text-[10px] font-mono transition-colors cursor-pointer border border-amber-500/30"
          >
            ESC to Exit
          </button>
        </div>
      )}

      {/* Map Figure Title Badge Overlay */}
      {dataset?.metadata?.figureTitle && dataset.metadata.figureTitle.trim() !== '' && !dataset.metadata.figureTitle.startsWith('Figure 1:') && (
        <div data-export-element="title" className="absolute top-4 left-4 z-10 max-w-md bg-slate-900/90 backdrop-blur border border-slate-800 p-3 rounded-2xl shadow-xl">
          <h2 className="font-extrabold text-sm text-white leading-snug">{dataset.metadata.figureTitle}</h2>
          <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>War Office Transverse Mercator (EPSG:2136)</span>
          </p>
        </div>
      )}

      {/* Floating Active Drafting Layer Status Banner */}
      {draftPoints && draftPoints.length > 0 && (
        <div data-export-hide="true" className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 border border-amber-500/60 px-4 py-2 rounded-2xl shadow-2xl backdrop-blur flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-200 max-w-[90vw] overflow-x-auto">
          <div className="flex items-center gap-2 shrink-0">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
            </span>
            <span className="text-xs font-black text-amber-300 uppercase tracking-wider">
              Drafting Layer
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
              {draftMode.toUpperCase()}: {draftPoints.length} {draftPoints.length === 1 ? 'pt' : 'pts'}
            </span>
          </div>

          {draftPoints.length >= 2 && (
            <div className="hidden md:flex items-center gap-2 text-xs font-mono text-slate-300 border-l border-slate-800 pl-3 shrink-0">
              <span className="text-slate-400">Dist:</span>
              <span className="font-bold text-amber-300">
                {calculateDraftDistance(draftPoints, draftMode === 'polygon').feet.toLocaleString(undefined, { maximumFractionDigits: 1 })} ft
              </span>
              <span className="text-slate-500 text-[10px]">
                ({calculateDraftDistance(draftPoints, draftMode === 'polygon').meters.toLocaleString(undefined, { maximumFractionDigits: 1 })} m)
              </span>
            </div>
          )}

          {draftMode === 'polygon' && draftPoints.length >= 3 && (
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 animate-pulse shrink-0">
              Closing Guide Active 🎯
            </span>
          )}

          <button
            onClick={() => {
              if (mapInstanceRef.current && draftPoints.length > 0) {
                const bounds = L.latLngBounds(draftPoints.map((p) => [p.lat, p.lon]));
                if (bounds.isValid()) {
                  mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60] });
                }
              }
            }}
            className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-bold border border-amber-500/40 transition-colors shrink-0 cursor-pointer ml-1"
            title="Zoom to fit drafting geometry"
          >
            Zoom to Draft
          </button>
        </div>
      )}

      {/* Unified Spatial Drawing Suite Control Bar (Top Center) */}
      {activeDrawTool !== 'none' && (
        <div data-export-hide="true" className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 border border-purple-500/50 backdrop-blur-md rounded-2xl p-2.5 shadow-2xl flex flex-wrap items-center gap-2.5 text-xs text-slate-200 animate-in fade-in slide-in-from-top-4 duration-200 max-w-3xl w-auto select-none">
          <div className="flex items-center gap-2 font-black text-purple-300 border-r border-slate-800 pr-2.5">
            <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
            <span className="hidden sm:inline">Drawing Suite</span>
          </div>

          {/* Mode Selector Buttons */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setActiveDrawTool('edit_points');
                setActiveVertices([]);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDrawTool === 'edit_points'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Drag corner pillars on the map or click to edit coordinates and labels"
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-400" />
              <span>Edit Corners</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveDrawTool('measure_distance');
                setActiveVertices([]);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDrawTool === 'measure_distance'
                  ? 'bg-cyan-500 text-slate-950 shadow-md font-black ring-2 ring-cyan-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Click corner pillars or any points on the map to measure distance and bearing"
            >
              <Ruler className="w-3.5 h-3.5 text-cyan-400" />
              <span>Distance</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveDrawTool('point');
                setActiveVertices([]);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDrawTool === 'point'
                  ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Click on map to place points with labels"
            >
              <CircleDot className="w-3.5 h-3.5 text-amber-500" />
              <span>Point</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveDrawTool('line');
                setActiveVertices([]);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDrawTool === 'line'
                  ? 'bg-blue-500 text-white shadow-md font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Click 2 or more points on map to build a line"
            >
              <Waypoints className="w-3.5 h-3.5 text-blue-400" />
              <span>Line</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveDrawTool('polygon');
                setActiveVertices([]);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDrawTool === 'polygon'
                  ? 'bg-purple-500 text-white shadow-md font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Click points to form polygon; click close to return to first point"
            >
              <Pentagon className="w-3.5 h-3.5 text-purple-300" />
              <span>Polygon</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveDrawTool('measure_area');
                setActiveVertices([]);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDrawTool === 'measure_area'
                  ? 'bg-pink-600 text-white shadow-md font-black ring-2 ring-pink-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Point at building corners/features to measure live area in Acres, Sq Ft & Hectares with Undo/Redo"
            >
              <MousePointer className="w-3.5 h-3.5 text-pink-300" />
              <span>Area Tool</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveDrawTool('coord_extract');
                setActiveVertices([]);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDrawTool === 'coord_extract'
                  ? 'bg-cyan-500 text-slate-950 shadow-md font-black ring-2 ring-cyan-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Probe map to extract exact Ghana National Grid (EPSG:2136) & WGS84 Coordinates"
            >
              <Crosshair className="w-3.5 h-3.5 text-cyan-300" />
              <span>Extract Coords</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveDrawTool('cadastral_box');
                setActiveVertices([]);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDrawTool === 'cadastral_box'
                  ? 'bg-pink-500 text-white shadow-md font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Click 4 corners around plot to generate standard Cadastral Site Plan"
            >
              <BoxSelect className="w-3.5 h-3.5 text-pink-300" />
              <span>Cadastral Box</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveDrawTool('freehand');
                setActiveVertices([]);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDrawTool === 'freehand'
                  ? 'bg-indigo-500 text-white shadow-md font-black'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Click and drag freehand to draw shapes"
            >
              <Pencil className="w-3.5 h-3.5 text-indigo-300" />
              <span>Freehand</span>
            </button>
          </div>

          {/* Undo & Redo Buttons */}
          <div className="flex items-center gap-1 border-l border-r border-slate-800 px-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className={`p-1.5 rounded-lg border font-bold transition-all flex items-center gap-1 ${
                canUndo
                  ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700 cursor-pointer'
                  : 'bg-slate-950 text-slate-600 border-slate-900 cursor-not-allowed opacity-50'
              }`}
              title="Undo last vertex/action (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="text-[10px] hidden md:inline">Undo</span>
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              className={`p-1.5 rounded-lg border font-bold transition-all flex items-center gap-1 ${
                canRedo
                  ? 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-slate-700 cursor-pointer'
                  : 'bg-slate-950 text-slate-600 border-slate-900 cursor-not-allowed opacity-50'
              }`}
              title="Redo action (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span className="text-[10px] hidden md:inline">Redo</span>
            </button>
          </div>

          {/* Finish / Close Actions for active point-to-point drawing */}
          {activeDrawTool === 'line' && activeVertices.length >= 2 && (
            <button
              type="button"
              onClick={handleFinishLine}
              className="px-2.5 py-1 rounded-lg bg-blue-500 hover:bg-blue-400 text-white font-extrabold text-[11px] shadow-lg flex items-center gap-1 transition-all cursor-pointer animate-pulse"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Finish Line ({activeVertices.length})</span>
            </button>
          )}

          {activeDrawTool === 'polygon' && activeVertices.length >= 3 && (
            <button
              type="button"
              onClick={handleClosePolygon}
              className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-extrabold text-[11px] shadow-lg flex items-center gap-1 transition-all cursor-pointer animate-bounce"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-300" />
              <span>Close Polygon ({activeVertices.length})</span>
            </button>
          )}

          {activeDrawTool === 'cadastral_box' && activeVertices.length >= 3 && (
            <button
              type="button"
              onClick={() => {
                if (activeVertices.length >= 3) {
                  const eastings = activeVertices.map((v) => wgs84ToGhanaGrid(v[0], v[1]).eastingFt);
                  const northings = activeVertices.map((v) => wgs84ToGhanaGrid(v[0], v[1]).northingFt);
                  const minE = Math.min(...eastings);
                  const maxE = Math.max(...eastings);
                  const minN = Math.min(...northings);
                  const maxN = Math.max(...northings);
                  const gridInterval = 1000;
                  const eMin = Math.floor(minE / gridInterval) * gridInterval;
                  const eMax = Math.ceil(maxE / gridInterval) * gridInterval;
                  const nMin = Math.floor(minN / gridInterval) * gridInterval;
                  const nMax = Math.ceil(maxN / gridInterval) * gridInterval;

                  if (onOpenCadastralPlan) {
                    onOpenCadastralPlan({
                      eastingMin: eMin,
                      eastingMax: eMax,
                      northingMin: nMin,
                      northingMax: nMax,
                      gridInterval,
                    });
                  }
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-400 hover:to-rose-400 text-white font-extrabold text-[11px] shadow-lg flex items-center gap-1 transition-all cursor-pointer animate-pulse"
            >
              <FileCheck className="w-3.5 h-3.5 text-pink-200" />
              <span>Generate Plan ({activeVertices.length}/4)</span>
            </button>
          )}

          {activeVertices.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveVertices([])}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-300 text-[10px] font-bold transition-colors cursor-pointer"
              title="Clear draft points"
            >
              Clear
            </button>
          )}

          {/* Label Input */}
          <div className="hidden lg:flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-xl border border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Label:</span>
            <input
              type="text"
              placeholder={activeDrawTool === 'point' ? 'Point Label' : 'Feature Label'}
              value={drawLabel}
              onChange={(e) => setDrawLabel(e.target.value)}
              className="bg-transparent border-none text-purple-300 text-xs font-semibold focus:outline-none w-24 placeholder:text-slate-600"
            />
          </div>

          {/* Color selector */}
          <div className="hidden xl:flex items-center gap-1">
            {['#a855f7', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4'].map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setDrawColor(color)}
                className={`w-4 h-4 rounded-full transition-transform cursor-pointer border ${
                  drawColor === color ? 'scale-125 ring-2 ring-white border-transparent' : 'border-white/20 opacity-70 hover:opacity-100'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          {/* Exit Drawing Mode */}
          <button
            type="button"
            onClick={() => {
              setActiveDrawTool('none');
              setActiveVertices([]);
            }}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer ml-auto"
            title="Exit Drawing Mode"
          >
            ✕
          </button>
        </div>
      )}

      {/* Floating Toast Notice for newly created feature */}
      {lastDrawnNotice && (
        <div data-export-hide="true" className="absolute top-20 left-1/2 -translate-x-1/2 z-30 bg-emerald-950/90 border border-emerald-500/60 backdrop-blur-md rounded-xl px-4 py-2 shadow-2xl flex items-center gap-2 text-xs font-bold text-emerald-300 animate-in fade-in zoom-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{lastDrawnNotice}</span>
        </div>
      )}

      {/* Floating HUD: Interactive Area Measurement Tool (v3.1.9) - Movable */}
      {activeDrawTool === 'measure_area' && (
        <div
          ref={measureAreaDrag.elementRef}
          data-export-hide="true"
          style={measureAreaDrag.draggableStyle}
          className={`absolute bottom-16 left-4 z-30 w-84 sm:w-96 bg-slate-950/95 backdrop-blur-xl border border-pink-500/50 rounded-2xl p-4 shadow-2xl text-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-200 ${
            measureAreaDrag.isDragging ? 'ring-2 ring-pink-400 shadow-pink-500/30' : ''
          }`}
        >
          <div
            {...measureAreaDrag.dragHandleProps}
            className="flex items-center justify-between pb-2 border-b border-pink-500/30 cursor-grab active:cursor-grabbing select-none"
            title="Click and drag to lift and position measurement window anywhere on map"
          >
            <div className="flex items-center gap-2 font-black text-xs text-pink-300 uppercase tracking-wider">
              <div className="p-1 rounded bg-pink-950/80 border border-pink-500/40 text-pink-400 flex items-center gap-1">
                <GripHorizontal className="w-3.5 h-3.5" />
                <MousePointer className="w-3.5 h-3.5 animate-pulse" />
              </div>
              <div className="flex flex-col">
                <span>Area Measurement</span>
                <span className="text-[9px] font-mono text-pink-400/80 font-normal">Movable Window</span>
              </div>
            </div>
            <div className="flex items-center gap-1" data-no-drag>
              {measureAreaDrag.position && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    measureAreaDrag.resetPosition();
                  }}
                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-pink-300 hover:text-white text-[10px] font-mono border border-slate-700 flex items-center gap-0.5 cursor-pointer"
                  title="Reset position to bottom-left corner"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              )}
              <button
                onClick={() => {
                  setActiveDrawTool('none');
                  setActiveVertices([]);
                }}
                className="text-slate-400 hover:text-white text-xs cursor-pointer p-1"
                title="Close Area Tool"
              >
                ✕
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 mt-2 mb-3">
            Click on exact corners of any building, object, or parcel on the map to calculate live area.
          </p>

          {/* Area Metrics */}
          {measuredArea ? (
            <div className="space-y-2 mb-3">
              <div className="grid grid-cols-2 gap-2 bg-slate-900/90 border border-pink-500/20 p-2.5 rounded-xl">
                <div>
                  <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Total Area</div>
                  <div className="text-sm font-black text-pink-300 font-mono">
                    {measuredArea.acres.toFixed(4)} <span className="text-[10px] text-pink-400">Acres</span>
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Square Feet</div>
                  <div className="text-xs font-bold text-slate-200 font-mono">
                    {measuredArea.sqFt.toLocaleString()} ft²
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Metric Area</div>
                  <div className="text-xs font-bold text-cyan-300 font-mono">
                    {measuredArea.sqMeters.toLocaleString()} m² ({measuredArea.hectares.toFixed(4)} ha)
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Perimeter</div>
                  <div className="text-xs font-bold text-amber-300 font-mono">
                    {measuredArea.perimeterFt} ft ({measuredArea.perimeterM} m)
                  </div>
                </div>
              </div>
              <div className="text-[10px] text-slate-400 font-mono flex items-center justify-between px-1">
                <span>Corners Placed: <strong className="text-pink-300">{activeVertices.length}</strong></span>
                <span>Perches: <strong className="text-pink-300">{measuredArea.perches}</strong></span>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900/60 border border-dashed border-slate-800 p-3 rounded-xl text-center mb-3">
              <span className="text-xs text-slate-400 font-semibold">
                {activeVertices.length === 0
                  ? 'Click first corner to start'
                  : activeVertices.length === 1
                  ? 'Click second corner to form edge'
                  : 'Click 3rd corner to compute enclosed area'}
              </span>
              <div className="text-[10px] text-slate-500 mt-1 font-mono">
                {activeVertices.length} corner(s) selected
              </div>
            </div>
          )}

          {/* Action Toolbar */}
          <div className="flex items-center gap-1.5 pt-1 flex-wrap">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className={`px-2.5 py-1.5 rounded-lg border font-bold text-xs flex items-center gap-1 transition-all ${
                canUndo
                  ? 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-slate-700 cursor-pointer'
                  : 'bg-slate-950 text-slate-600 border-slate-900 cursor-not-allowed opacity-50'
              }`}
              title="Undo last corner (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              className={`px-2.5 py-1.5 rounded-lg border font-bold text-xs flex items-center gap-1 transition-all ${
                canRedo
                  ? 'bg-slate-900 hover:bg-slate-800 text-cyan-300 border-slate-700 cursor-pointer'
                  : 'bg-slate-950 text-slate-600 border-slate-900 cursor-not-allowed opacity-50'
              }`}
              title="Redo corner (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>Redo</span>
            </button>

            {activeVertices.length >= 3 && (
              <button
                type="button"
                onClick={handleClosePolygon}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-extrabold text-xs shadow-lg flex items-center gap-1.5 transition-all cursor-pointer animate-pulse ml-auto"
                title="Close shape and choose Show in Canvas or Generate Cadastral Plan"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-pink-200" />
                <span>Close Shape ({activeVertices.length})</span>
              </button>
            )}

            {activeVertices.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveVertices([])}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-red-500/20 text-slate-400 hover:text-red-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {/* Floating HUD: Interactive Distance Measurement Tool (Snaps to Corner Pillars or Map Points) */}
      {activeDrawTool === 'measure_distance' && (
        <div
          ref={measureDistanceDrag.elementRef}
          data-export-hide="true"
          style={measureDistanceDrag.draggableStyle}
          className={`absolute bottom-16 left-4 z-30 w-84 sm:w-[410px] max-w-[calc(100vw-2rem)] bg-slate-950/95 backdrop-blur-xl border border-cyan-500/50 rounded-2xl p-4 shadow-2xl text-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-200 ${
            measureDistanceDrag.isDragging ? 'ring-2 ring-cyan-400 shadow-cyan-500/30' : ''
          }`}
        >
          <div
            {...measureDistanceDrag.dragHandleProps}
            className="flex items-center justify-between pb-2 border-b border-cyan-500/30 cursor-grab active:cursor-grabbing select-none"
            title="Drag to move Distance Measurement panel"
          >
            <div className="flex items-center gap-2 font-black text-xs text-cyan-300 uppercase tracking-wider">
              <div className="p-1 rounded bg-cyan-950/80 border border-cyan-500/40 text-cyan-400 flex items-center gap-1">
                <GripHorizontal className="w-3.5 h-3.5" />
                <Ruler className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col">
                <span>Distance Measurement</span>
                <span className="text-[9px] font-mono text-cyan-400/80 font-normal">
                  Snaps to Corner Pillars or Any Point
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1" data-no-drag>
              {measureDistanceDrag.position && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    measureDistanceDrag.resetPosition();
                  }}
                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 text-[10px] font-mono border border-slate-700 cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveDrawTool('none');
                  setMeasureDistanceNodes([]);
                }}
                className="text-slate-400 hover:text-white text-xs cursor-pointer p-1"
                title="Close Distance Measurement Tool"
              >
                ✕
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 mt-2 mb-2.5">
            Click any plotted <strong className="text-amber-300">corner pillar</strong> or any location on the map to measure distance and bearing.
          </p>

          {/* Quick Pillar-to-Pillar Picker when >= 2 points exist */}
          {dataset.points.length >= 2 && (
            <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5 items-center mb-2.5 bg-slate-900/80 border border-slate-800 p-2 rounded-xl">
              <select
                value={pillarFromId}
                onChange={(e) => setPillarFromId(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200 font-mono focus:outline-none focus:border-cyan-400"
                aria-label="From Corner Pillar"
              >
                <option value="">From pillar...</option>
                {dataset.points.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name}
                  </option>
                ))}
              </select>
              <select
                value={pillarToId}
                onChange={(e) => setPillarToId(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200 font-mono focus:outline-none focus:border-cyan-400"
                aria-label="To Corner Pillar"
              >
                <option value="">To pillar...</option>
                {dataset.points.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!pillarFromId || !pillarToId || pillarFromId === pillarToId}
                onClick={() => {
                  const ptA = dataset.points.find((p) => p.id === pillarFromId);
                  const ptB = dataset.points.find((p) => p.id === pillarToId);
                  if (!ptA || !ptB) return;
                  setMeasureDistanceNodes([
                    resolveDistanceNode(ptA.lat, ptA.lon, ptA, 0),
                    resolveDistanceNode(ptB.lat, ptB.lon, ptB, 1),
                  ]);
                  setMeasureDistanceRedoStack([]);
                }}
                className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-extrabold text-[11px] cursor-pointer"
              >
                Check
              </button>
            </div>
          )}

          {measureDistanceNodes.length >= 2 ? (
            <div className="space-y-2 mb-3">
              <div className="grid grid-cols-3 gap-2 bg-slate-900/90 border border-cyan-500/30 p-2.5 rounded-xl">
                <div>
                  <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Distance (ft)</div>
                  <div className="text-sm font-black text-cyan-300 font-mono">
                    {distanceMeasurementSummary.totalFt.toLocaleString()} ft
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Meters</div>
                  <div className="text-xs font-bold text-emerald-300 font-mono">
                    {distanceMeasurementSummary.totalM.toLocaleString()} m
                  </div>
                </div>
                <div>
                  <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Chains</div>
                  <div className="text-xs font-bold text-amber-300 font-mono">
                    {distanceMeasurementSummary.totalChains.toFixed(2)} ch
                  </div>
                </div>
              </div>

              <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                {distanceMeasurementSummary.segments.map((seg, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-[10px] font-mono"
                  >
                    <span className="text-slate-200 font-bold truncate max-w-[160px]" title={`${seg.fromLabel} -> ${seg.toLabel}`}>
                      {seg.fromLabel} → {seg.toLabel}
                    </span>
                    <span className="text-cyan-300 font-bold shrink-0">
                      {seg.distanceFt.toFixed(1)}ft · {seg.bearingFormatted}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-slate-900/60 border border-dashed border-slate-800 p-3 rounded-xl text-center mb-3">
              <span className="text-xs text-slate-300 font-semibold">
                {measureDistanceNodes.length === 0
                  ? 'Click Point 1 (corner pillar or map location)'
                  : `Start: ${measureDistanceNodes[0].label} — Click Point 2 to measure`}
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5 pt-1 flex-wrap">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className={`px-2.5 py-1.5 rounded-lg border font-bold text-xs flex items-center gap-1 transition-all ${
                canUndo
                  ? 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-slate-700 cursor-pointer'
                  : 'bg-slate-950 text-slate-600 border-slate-900 cursor-not-allowed opacity-50'
              }`}
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              className={`px-2.5 py-1.5 rounded-lg border font-bold text-xs flex items-center gap-1 transition-all ${
                canRedo
                  ? 'bg-slate-900 hover:bg-slate-800 text-cyan-300 border-slate-700 cursor-pointer'
                  : 'bg-slate-950 text-slate-600 border-slate-900 cursor-not-allowed opacity-50'
              }`}
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>Redo</span>
            </button>
            {measureDistanceNodes.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMeasureDistanceNodes([]);
                  setMeasureDistanceRedoStack([]);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-red-500/20 text-slate-300 hover:text-red-300 text-xs font-bold border border-slate-800 cursor-pointer"
              >
                New Check
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveDrawTool('none');
                setMeasureDistanceNodes([]);
              }}
              className="ml-auto px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Floating HUD: Edit Corners & Survey Points Mode */}
      {activeDrawTool === 'edit_points' && (
        <div
          ref={editCornersDrag.elementRef}
          data-export-hide="true"
          style={editCornersDrag.draggableStyle}
          className={`absolute bottom-16 left-4 z-30 w-84 sm:w-[400px] max-w-[calc(100vw-2rem)] bg-slate-950/95 backdrop-blur-xl border border-amber-500/50 rounded-2xl p-4 shadow-2xl text-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-200 ${
            editCornersDrag.isDragging ? 'ring-2 ring-amber-400 shadow-amber-500/30' : ''
          }`}
        >
          <div
            {...editCornersDrag.dragHandleProps}
            className="flex items-center justify-between pb-2 border-b border-amber-500/30 cursor-grab active:cursor-grabbing select-none"
            title="Drag to move Edit Corners window"
          >
            <div className="flex items-center gap-2 font-black text-xs text-amber-300 uppercase tracking-wider">
              <div className="p-1 rounded bg-amber-950/80 border border-amber-500/40 text-amber-400 flex items-center gap-1">
                <GripHorizontal className="w-3.5 h-3.5" />
                <Edit3 className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col">
                <span>Edit Corners on GIS Map</span>
                <span className="text-[9px] font-mono text-amber-400/80 font-normal">
                  Drag markers or click to edit coordinates
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveDrawTool('none')}
              className="text-slate-400 hover:text-white text-xs cursor-pointer p-1"
              title="Exit Edit Corners Mode"
            >
              ✕
            </button>
          </div>

          <p className="text-[11px] text-slate-300 mt-2 mb-2.5">
            Drag any highlighted pillar directly on the map to reposition it and update boundary lines, or click any pillar to edit coordinates &amp; labels.
          </p>

          {dataset.points.length === 0 ? (
            <div className="p-3 rounded-xl bg-slate-900/70 border border-dashed border-slate-800 text-center text-xs text-slate-400 mb-3">
              No corner points plotted yet. Import CSV or place new points.
            </div>
          ) : (
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 mb-3">
              {dataset.points.map((pt, idx) => (
                <div
                  key={pt.id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-amber-300 truncate">{pt.name || `Pt #${idx + 1}`}</div>
                    <div className="text-[10px] font-mono text-slate-400">
                      N: {(pt.northingFt ?? wgs84ToGhanaGrid(pt.lat, pt.lon).northingFt).toFixed(2)} · E:{' '}
                      {(pt.eastingFt ?? wgs84ToGhanaGrid(pt.lat, pt.lon).eastingFt).toFixed(2)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingPoint(pt)}
                    className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-bold border border-amber-500/30 cursor-pointer shrink-0 ml-2"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => setActiveDrawTool('point')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/40 text-xs font-bold cursor-pointer"
            >
              + Add Point
            </button>
            {onBackToCsvImport && (
              <button
                type="button"
                onClick={onBackToCsvImport}
                className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to CSV Import</span>
              </button>
            )}
            {onOpenCadastralPlan && dataset.points.length >= 3 && (
              <button
                type="button"
                onClick={() => onOpenCadastralPlan('A4', 2500, 'preview')}
                className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Generate Site Plan
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveDrawTool('none')}
              className="ml-auto px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Floating HUD: Coordinate Extraction Tool (v3.1.9) - Movable */}
      {activeDrawTool === 'coord_extract' && (
        <div
          ref={coordExtractDrag.elementRef}
          data-export-hide="true"
          style={coordExtractDrag.draggableStyle}
          className={`absolute bottom-16 left-4 z-30 w-88 sm:w-[430px] max-w-[calc(100vw-2rem)] bg-slate-950/95 backdrop-blur-xl border border-cyan-500/50 rounded-2xl p-4 shadow-2xl text-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-200 ${
            coordExtractDrag.isDragging ? 'ring-2 ring-cyan-400 shadow-cyan-500/30' : ''
          }`}
        >
          {/* Header */}
          <div
            {...coordExtractDrag.dragHandleProps}
            className="flex items-center justify-between pb-2 border-b border-cyan-500/30 cursor-grab active:cursor-grabbing select-none"
            title="Click and drag to lift and position extraction window anywhere on map"
          >
            <div className="flex items-center gap-2">
              <div className="p-1 rounded bg-cyan-950/80 border border-cyan-500/40 text-cyan-400 flex items-center gap-1">
                <GripHorizontal className="w-3.5 h-3.5" />
                <Crosshair className="w-3.5 h-3.5 animate-pulse" />
              </div>
              <div>
                <div className="font-black text-xs text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                  <span>Plot Corner Extraction</span>
                  <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-800 font-normal">
                    Movable
                  </span>
                </div>
                <div className="text-[10px] text-cyan-200/70 font-mono">
                  Ghana Grid EPSG:2136 &amp; WGS84
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5" data-no-drag>
              {coordExtractDrag.position && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    coordExtractDrag.resetPosition();
                  }}
                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-cyan-300 hover:text-white text-[10px] font-mono border border-slate-700 flex items-center gap-0.5 cursor-pointer"
                  title="Reset position to bottom-left corner"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              )}
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono ${
                extractedCorners.length >= 4
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              }`}>
                {extractedCorners.length} / 4 Corners
              </span>
              <button
                onClick={() => {
                  setActiveDrawTool('none');
                  setExtractedCoordinate(null);
                  setExtractedCorners([]);
                }}
                className="text-slate-400 hover:text-white text-xs cursor-pointer p-1 ml-1"
                title="Close Extraction Tool"
              >
                ✕
              </button>
            </div>
          </div>

          {/* 4-Corner Progress Stepper */}
          <div className="grid grid-cols-4 gap-1.5 mt-3 mb-2">
            {[1, 2, 3, 4].map((stepIdx) => {
              const corner = extractedCorners[stepIdx - 1];
              const isCaptured = !!corner;
              const isCurrent = extractedCorners.length === stepIdx - 1;

              return (
                <div
                  key={stepIdx}
                  className={`p-1.5 rounded-lg border text-center transition-all ${
                    isCaptured
                      ? 'bg-cyan-950/60 border-cyan-500/60 text-cyan-300 shadow-sm'
                      : isCurrent
                      ? 'bg-slate-900 border-cyan-400 text-cyan-100 ring-2 ring-cyan-500/40 animate-pulse'
                      : 'bg-slate-900/40 border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="text-[9px] font-mono font-bold">CORNER {stepIdx}</div>
                  <div className="text-[10px] font-mono font-black truncate">
                    {isCaptured ? (corner.name.split('/').pop() || `P${stepIdx}`) : isCurrent ? 'Click...' : 'Pending'}
                  </div>
                </div>
              );
            })}
          </div>

          {extractedCorners.length === 0 ? (
            <div className="bg-slate-900/60 border border-dashed border-cyan-500/30 p-4 rounded-xl text-center my-2">
              <Crosshair className="w-7 h-7 text-cyan-400 mx-auto mb-1 animate-spin" />
              <div className="text-xs text-cyan-200 font-bold">Click map to probe Plot Corner 1</div>
              <div className="text-[11px] text-slate-400 mt-1">
                Extract the 4 corners of any parcel or boundary on the map to save directly to the Cadastral Plan Canvas.
              </div>
            </div>
          ) : (
            <div className="space-y-2 my-2">
              {/* Extracted Corners List */}
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                {extractedCorners.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-900/80 border border-cyan-500/20 text-[11px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-cyan-400 text-slate-950 font-black text-[11px] flex items-center justify-center shrink-0">
                        {c.index}
                      </span>
                      <input
                        type="text"
                        value={c.name}
                        onChange={(e) => handleUpdateCornerName(c.id, e.target.value)}
                        className="bg-slate-950/80 border border-slate-700 rounded px-1.5 py-0.5 text-cyan-200 font-mono text-[10px] w-32 focus:border-cyan-400 focus:outline-none"
                        title="Edit beacon name"
                      />
                    </div>
                    <div className="text-right font-mono text-[10px] text-slate-300 shrink-0 ml-2">
                      <div>E: <span className="text-cyan-300 font-bold">{c.eastingFt.toLocaleString()} ft</span></div>
                      <div>N: <span className="text-cyan-300 font-bold">{c.northingFt.toLocaleString()} ft</span></div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCorner(c.id)}
                      className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer transition-colors ml-1 shrink-0"
                      title="Delete this corner"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Area Summary Card when >= 3 corners */}
              {extractedArea && (
                <div className="bg-gradient-to-br from-cyan-950/40 via-slate-900/60 to-emerald-950/30 border border-cyan-500/40 p-2.5 rounded-xl flex items-center justify-between">
                  <div>
                    <div className="text-[9px] uppercase tracking-wider font-bold text-cyan-300">Plot Computed Area</div>
                    <div className="text-xs font-mono font-bold text-emerald-300">
                      {extractedArea.acres.toFixed(3)} Ac / {extractedArea.hectares.toFixed(4)} Ha
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[9px] uppercase tracking-wider font-bold text-slate-400">Perimeter</div>
                    <div className="text-xs font-mono font-bold text-cyan-200">
                      {Math.round(extractedArea.perimeterFt).toLocaleString()} ft
                    </div>
                  </div>
                </div>
              )}

              {/* Main Feature: Save and View in Canvas */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleSaveAndViewInCanvas}
                  disabled={extractedCorners.length < 3}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg hover:shadow-amber-500/25 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed uppercase tracking-wider"
                >
                  <FileSpreadsheet className="w-4 h-4 text-slate-950" />
                  <span>Save &amp; View in Cadastral Canvas</span>
                  <ArrowRight className="w-4 h-4 text-slate-950" />
                </button>
              </div>

              {/* Sub Actions Bar */}
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const text = extractedCorners
                      .map((c) => `${c.name}: E ${c.eastingFt.toFixed(2)} ft, N ${c.northingFt.toFixed(2)} ft`)
                      .join('\n');
                    navigator.clipboard.writeText(text);
                    setLastDrawnNotice('Copied all corners to clipboard!');
                  }}
                  className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer border border-slate-800"
                  title="Copy corner coordinates"
                >
                  <Copy className="w-3 h-3 text-cyan-400" />
                  <span>Copy</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportCornersCSV}
                  className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer border border-slate-800"
                  title="Export to CSV (northing,easting,label)"
                >
                  <Download className="w-3 h-3 text-cyan-400" />
                  <span>CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handleUndoLastCorner}
                  className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer border border-slate-800"
                  title="Undo last corner"
                >
                  <Undo2 className="w-3 h-3 text-amber-400" />
                  <span>Undo</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearAllCorners}
                  className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-300 text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer border border-slate-800"
                  title="Clear all extracted corners"
                >
                  <RotateCcw className="w-3 h-3 text-rose-400" />
                  <span>Clear</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Map View & Zoom Controls (Top Right) - Toggleable from settings / Top Bar */}
      {settings.showCanvasControls === true && (
        <div data-export-hide="true" className="absolute top-4 right-4 z-10 bg-slate-900/95 backdrop-blur border border-slate-800 rounded-xl p-1 shadow-2xl flex flex-col gap-1">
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
            <Compass className="w-4 h-4" />
          </button>

          {/* Grid Overlays Quick Toggle */}
          <div className="relative border-t border-slate-800/80">
            <button
              onClick={() => setIsGridMenuOpen(!isGridMenuOpen)}
              className={`p-2 rounded-lg transition-colors flex items-center justify-center cursor-pointer ${
                showGeoGrid || showGhanaGrid
                  ? 'text-cyan-400 hover:text-cyan-300 bg-cyan-950/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
              title="Grid Overlays (Geo Lat/Lon & Ghana National Grid EPSG:2136)"
            >
              <Grid className="w-4 h-4" />
            </button>

            {isGridMenuOpen && (
              <div
                className="absolute right-full top-0 mr-2 z-30 w-64 bg-slate-900/95 backdrop-blur-md border border-slate-800 rounded-2xl p-3 shadow-2xl space-y-2.5 font-sans"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Grid className="w-3.5 h-3.5 text-cyan-400" />
                    Map Grid Lines
                  </span>
                  <button
                    onClick={() => setIsGridMenuOpen(false)}
                    className="text-slate-400 hover:text-white text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Geo Grid Option */}
                <button
                  onClick={handleToggleGeoGrid}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-all text-left cursor-pointer border ${
                    showGeoGrid
                      ? 'bg-sky-500/15 border-sky-500/40 text-sky-200'
                      : 'bg-slate-800/50 border-slate-700/50 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-100">Geo Grid (Lat/Lon)</span>
                    <span className="text-[10px] text-slate-400 font-mono">WGS84 Degrees Graticule</span>
                  </div>
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                      showGeoGrid
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'border-slate-600 bg-slate-900'
                    }`}
                  >
                    {showGeoGrid && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>

                {/* Ghana National Grid Option */}
                <button
                  onClick={handleToggleGhanaGrid}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-all text-left cursor-pointer border ${
                    showGhanaGrid
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                      : 'bg-slate-800/50 border-slate-700/50 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-100">Ghana National Grid</span>
                    <span className="text-[10px] text-slate-400 font-mono">EPSG:2136 (Feet E / N)</span>
                  </div>
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                      showGhanaGrid
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : 'border-slate-600 bg-slate-900'
                    }`}
                  >
                    {showGhanaGrid && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>

                {/* Quick actions */}
                <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800/80">
                  <button
                    onClick={() => handleSetGridMode('both')}
                    className="flex-1 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300 transition-colors text-center cursor-pointer"
                  >
                    Both
                  </button>
                  <button
                    onClick={() => handleSetGridMode('geo')}
                    className="flex-1 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-sky-300 transition-colors text-center cursor-pointer"
                  >
                    Geo
                  </button>
                  <button
                    onClick={() => handleSetGridMode('ghana')}
                    className="flex-1 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-300 transition-colors text-center cursor-pointer"
                  >
                    Ghana
                  </button>
                  <button
                    onClick={() => handleSetGridMode('none')}
                    className="flex-1 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-400 transition-colors text-center cursor-pointer"
                  >
                    Off
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={toggleFullscreen}
            className={`p-2 rounded-lg transition-colors flex items-center justify-center border-t border-slate-800/80 cursor-pointer ${
              isFullscreen
                ? 'bg-amber-400 text-slate-950 font-bold'
                : 'hover:bg-slate-800 text-slate-300 hover:text-white'
            }`}
            title={isFullscreen ? 'Exit Full Screen (ESC)' : 'Maximize Map Canvas to Full Screen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Quick Dismiss Button */}
          <button
            onClick={() => onUpdateSettings?.({ showCanvasControls: false })}
            className="p-2 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-colors flex items-center justify-center border-t border-slate-800/80 cursor-pointer text-xs"
            title="Hide controls from canvas (available on Top Bar)"
          >
            ✕
          </button>
        </div>
      )}

      {/* Bottom Live Cursor Coordinate HUD (Left) - Toggleable from settings / Top Bar */}
      {settings.showCanvasInspector === true && (
        <div
          data-export-element="hud"
          className="absolute bottom-4 left-4 z-10 bg-slate-900/95 backdrop-blur border border-slate-800 rounded-2xl px-3.5 py-2.5 shadow-xl flex items-center gap-3 text-xs font-mono max-w-[calc(100%-180px)] overflow-x-auto scrollbar-none"
        >
          <div className="flex items-center gap-2 text-amber-400 shrink-0">
            <Crosshair className="w-4 h-4 animate-spin-slow" />
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-400">Inspector</span>
          </div>

          {cursorPos ? (
            <div className="flex items-center gap-3 text-slate-200 text-[11px] whitespace-nowrap">
              <div>
                <span className="text-slate-500">Lat: </span>
                <span className="font-semibold">{cursorPos.lat}°</span>
              </div>
              <div>
                <span className="text-slate-500">Lon: </span>
                <span className="font-semibold">{cursorPos.lon}°</span>
              </div>
              <div className="text-emerald-400 font-bold border-l border-slate-800 pl-3">
                <span className="text-slate-500 font-normal">E: </span>
                {cursorPos.eastingFt.toLocaleString()} ft
              </div>
              <div className="text-emerald-400 font-bold">
                <span className="text-slate-500 font-normal">N: </span>
                {cursorPos.northingFt.toLocaleString()} ft
              </div>
            </div>
          ) : (
            <span className="text-slate-500 text-[11px] truncate">Move cursor over map to inspect coordinates...</span>
          )}

          <button
            onClick={() => onUpdateSettings?.({ showCanvasInspector: false })}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-white transition-colors cursor-pointer text-xs ml-auto shrink-0"
            title="Hide inspector from canvas (available in Top Bar)"
          >
            ✕
          </button>
        </div>
      )}

      {/* Bottom Map Legend Overlay (Right - In line with Coordinates Inspector) */}
      {settings.showCanvasLegend !== false && (
        <div
          data-export-element="legend"
          className="absolute bottom-4 right-4 z-10 flex flex-col items-end"
        >
          {legendOpen && (
            <div className="mb-2 bg-slate-900/95 backdrop-blur border border-slate-800 rounded-2xl shadow-2xl w-60 sm:w-68 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200">
              {/* Header */}
              <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-950/80 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-amber-400" />
                  <span className="text-slate-200 font-extrabold uppercase tracking-wider text-[10px]">
                    Map Legend
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {legendFeatures.length} layer{legendFeatures.length === 1 ? '' : 's'}
                  </span>
                  <button
                    onClick={() => onUpdateSettings?.({ showCanvasLegend: false })}
                    className="text-slate-500 hover:text-slate-200 text-xs px-1 cursor-pointer"
                    title="Hide legend from canvas (toggle in Top Bar)"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Feature items reflecting exact layers on map */}
              <div className="p-3 text-[11px] space-y-2 max-h-60 overflow-y-auto scrollbar-thin">
                {legendFeatures.length === 0 ? (
                  <div className="text-slate-500 text-center py-2 italic text-[10px]">
                    No active features on map
                  </div>
                ) : (
                  legendFeatures.map((feat) => (
                    <div key={feat.id} className="flex items-center justify-between gap-2 text-slate-300">
                      <div className="flex items-center gap-2 min-w-0">
                        {feat.type === 'point_group' && (
                          <span
                            className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white/20"
                            style={{ backgroundColor: feat.color }}
                          />
                        )}
                        {feat.type === 'line' && (
                          <span
                            className={`w-4 h-0.5 shrink-0 ${feat.dashed ? 'border-b-2 border-dashed' : ''}`}
                            style={{ borderColor: feat.color, backgroundColor: feat.dashed ? 'transparent' : feat.color }}
                          />
                        )}
                        {feat.type === 'polygon' && (
                          <span
                            className="w-3.5 h-3.5 rounded shrink-0 border"
                            style={{
                              borderColor: feat.strokeColor || feat.color,
                              backgroundColor: (feat.fillColor || feat.color) + '40',
                            }}
                          />
                        )}
                        {feat.type === 'grid' && (
                          <span className="w-4 h-3.5 shrink-0 border border-dashed border-cyan-400/80 bg-cyan-500/10 rounded-sm" />
                        )}
                        {feat.type === 'draft' && (
                          <span
                            className="w-3 h-3 rounded-full shrink-0 animate-ping"
                            style={{ backgroundColor: feat.color }}
                          />
                        )}
                        <span className="font-semibold text-white truncate text-[11px]" title={feat.label}>
                          {feat.label}
                        </span>
                      </div>

                      <div className="shrink-0 font-mono text-[10px]">
                        {feat.count !== undefined ? (
                          <span className="text-amber-400 font-bold bg-slate-800 px-1.5 py-0.5 rounded">
                            N={feat.count}
                          </span>
                        ) : feat.details ? (
                          <span className="text-slate-400">{feat.details}</span>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}

                {/* CRS & Measurement System Info */}
                <div className="pt-2 border-t border-slate-800 text-[10px] space-y-1 text-slate-400">
                  <div className="flex justify-between">
                    <span>Projection:</span>
                    <span className="text-cyan-400 font-mono font-semibold">EPSG:2136 / WGS84</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Units:</span>
                    <span className="text-emerald-400 font-mono font-semibold">Gold Coast Ft / m</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Legend Toggle Pill Button (Strictly in line with the Coordinates Inspector HUD at bottom-4) */}
          <button
            onClick={() => setLegendOpen(!legendOpen)}
            id="btn-toggle-map-legend"
            className={`px-3.5 py-2.5 rounded-2xl backdrop-blur border shadow-xl flex items-center gap-2 text-xs font-semibold transition-all cursor-pointer select-none ${
              legendOpen
                ? 'bg-slate-800 text-amber-300 border-amber-500/40 shadow-amber-500/10'
                : 'bg-slate-900/95 hover:bg-slate-800 text-slate-200 border-slate-800'
            }`}
            title={legendOpen ? 'Collapse Map Legend' : 'Expand Map Legend'}
          >
            <Compass className="w-4 h-4 text-amber-400" />
            <span className="font-bold text-[11px] uppercase tracking-wider text-slate-300">Legend</span>
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-800 text-amber-400 border border-slate-700">
              {legendFeatures.length}
            </span>
            <ChevronUp className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-300 ${legendOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>
      )}

      {/* Interactive Floating Coordinate Entry Tool */}
      <CoordinateEntryTool
        isOpen={isCoordToolOpen}
        onClose={handleCloseCoordTool}
        onAddPoint={(pt) => {
          if (onAddPoint) onAddPoint(pt);
        }}
        onAddLine={(line, points) => {
          if (onAddLine) onAddLine(line, points);
        }}
        onZoomTo={handleZoomTo}
        onUpdateDraftGeometry={(pts, mode) => {
          setDraftPoints(pts);
          setDraftMode(mode);
        }}
      />

      {/* Point Edit Modal Overlay */}
      {editingPoint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-base">
                <MapPin className="w-5 h-5" />
                <span>Edit Survey Point</span>
              </div>
              <button
                type="button"
                onClick={() => setEditingPoint(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-slate-400 font-medium mb-1">Point Label / Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-400 font-bold focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800/80 space-y-3">
                <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">Ghana Grid (EPSG:2136)</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">Easting (E) ft</label>
                    <input
                      type="number"
                      value={editEasting}
                      onChange={(e) => handleEditGhanaChange(e.target.value, editNorthing)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-slate-200 font-mono font-semibold focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">Northing (N) ft</label>
                    <input
                      type="number"
                      value={editNorthing}
                      onChange={(e) => handleEditGhanaChange(editEasting, e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-slate-200 font-mono font-semibold focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800/80 space-y-3">
                <div className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider">WGS84 Lat / Lon (EPSG:4326)</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">Latitude (°)</label>
                    <input
                      type="number"
                      step="any"
                      value={editLat}
                      onChange={(e) => handleEditWGSChange(e.target.value, editLon)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-slate-200 font-mono font-semibold focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] mb-1">Longitude (°)</label>
                    <input
                      type="number"
                      step="any"
                      value={editLon}
                      onChange={(e) => handleEditWGSChange(editLat, e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-slate-200 font-mono font-semibold focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Point Role</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'corner' as const, label: 'Plot Corner', color: '#ec4899' },
                    { id: 'control' as const, label: 'Control Base', color: '#ef4444' },
                    { id: 'closure' as const, label: 'Closure', color: '#8b5cf6' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setEditRole(r.id);
                        setEditColor(r.color);
                      }}
                      className={`px-2 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                        editRole === r.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1.5">Marker Color</label>
                <div className="flex items-center gap-2">
                  {['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setEditColor(c)}
                      className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                        editColor === c ? 'scale-125 border-white ring-2 ring-amber-400' : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  if (onDeletePoint && editingPoint) {
                    onDeletePoint(editingPoint.id);
                  }
                  setEditingPoint(null);
                }}
                className="px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 text-xs font-bold cursor-pointer flex items-center gap-1"
              >
                🗑️ Delete
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPoint(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditPoint}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shadow-lg cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Update Point</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Close Polygon Feature Choice Modal (v3.2.3) */}
      {isClosePolyConfirmOpen && (
        <div data-export-hide="true" className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-5 max-w-lg w-full shadow-2xl space-y-4 text-slate-100 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                <Pentagon className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                  <span>Close Polygon Shape</span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-xs font-semibold border border-purple-500/30">
                    {activeVertices.length} Corners
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Select an option to either display this parcel on the canvas or generate an official Cadastral Plan.
                </p>
              </div>
            </div>

            {/* Corner Coordinates & Summary */}
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <span className="text-slate-400">Parcel:</span>
                  <span className="font-bold text-white">{drawLabel.trim() || `Polygon #${(dataset.lines?.length || 0) + 1}`}</span>
                </div>
                {measuredArea && (
                  <div className="flex items-center gap-2 text-cyan-300 font-mono font-bold">
                    <span>{measuredArea.acres.toFixed(3)} Acres</span>
                    <span className="text-slate-600">•</span>
                    <span>{measuredArea.hectares.toFixed(4)} Ha</span>
                    <span className="text-slate-600">•</span>
                    <span>{measuredArea.perimeterFt.toLocaleString()} ft Perim</span>
                  </div>
                )}
              </div>

              {/* Corner Coordinates Table Preview */}
              <div>
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1 flex items-center justify-between">
                  <span>Corner Coordinates (Ghana National Grid):</span>
                  <span className="text-slate-500 font-mono">{activeVertices.length} Beacons</span>
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 pr-1 font-mono text-[11px]">
                  {activeVertices.map((v, idx) => {
                    const ghana = wgs84ToGhanaGrid(v[0], v[1]);
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-2 py-1 rounded bg-slate-900 border border-slate-800/80 text-slate-300"
                      >
                        <span className="font-bold text-cyan-400">SGGA.C3335/26/{idx + 1}</span>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400">
                          <span>E: <strong className="text-slate-200">{ghana.eastingFt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> ft</span>
                          <span>N: <strong className="text-slate-200">{ghana.northingFt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> ft</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Include Diagram of Survey (Control & Closure Stations) Checkbox & Impute Panel */}
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={includeDiagramInPoly}
                    onChange={(e) => setIncludeDiagramInPoly(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-700 bg-slate-900"
                  />
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-amber-400" />
                    <span>Include Diagram of Survey (Control & Closure Stations)</span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">Not to Scale</span>
              </label>

              {includeDiagramInPoly && (
                <div className="pt-2 border-t border-slate-800 space-y-2.5 animate-in fade-in duration-150">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {/* Control Station */}
                    <div className="p-2 rounded-lg bg-slate-900 border border-red-500/30 space-y-1">
                      <div className="text-[10px] font-bold text-red-400 uppercase tracking-wider">
                        Control Point (Base)
                      </div>
                      <input
                        type="text"
                        value={polyControlName}
                        onChange={(e) => setPolyControlName(e.target.value)}
                        placeholder="Pillar Name"
                        className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-white font-mono"
                      />
                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <input
                          type="number"
                          step="0.01"
                          value={polyControlN}
                          onChange={(e) => setPolyControlN(e.target.value)}
                          placeholder="Northing (ft)"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-[10px] text-white font-mono"
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={polyControlE}
                          onChange={(e) => setPolyControlE(e.target.value)}
                          placeholder="Easting (ft)"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-[10px] text-white font-mono"
                        />
                      </div>
                    </div>

                    {/* Closure Station */}
                    <div className="p-2 rounded-lg bg-slate-900 border border-purple-500/30 space-y-1">
                      <div className="text-[10px] font-bold text-purple-400 uppercase tracking-wider">
                        Closure Check Station
                      </div>
                      <input
                        type="text"
                        value={polyClosureName}
                        onChange={(e) => setPolyClosureName(e.target.value)}
                        placeholder="Closure Pillar"
                        className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-white font-mono"
                      />
                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <input
                          type="number"
                          step="0.01"
                          value={polyClosureN}
                          onChange={(e) => setPolyClosureN(e.target.value)}
                          placeholder="Northing (ft)"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-[10px] text-white font-mono"
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={polyClosureE}
                          onChange={(e) => setPolyClosureE(e.target.value)}
                          placeholder="Easting (ft)"
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-[10px] text-white font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Cards: Show in Canvas vs Generate Cadastral Plan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Option 1: Show in Canvas */}
              <button
                type="button"
                onClick={handleShowInCanvas}
                className="p-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-left transition-all group cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs">
                    <Layers className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                    <span>Show in Canvas</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Close the polygon and plot the parcel boundary with numbered corner beacons directly on the GIS map canvas.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-700/50 flex items-center justify-between text-[11px] font-bold text-cyan-300">
                  <span>Display on Map</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>

              {/* Option 2: Generate Cadastral Plan */}
              <button
                type="button"
                onClick={handleGenerateCadastralPlan}
                className="p-3.5 rounded-xl bg-gradient-to-br from-purple-950/40 via-indigo-950/40 to-slate-900 hover:from-purple-900/50 hover:to-indigo-900/50 border border-purple-500/50 hover:border-purple-400 text-left transition-all group cursor-pointer flex flex-col justify-between shadow-lg shadow-purple-950/20"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-purple-300 font-extrabold text-xs">
                    <FileSpreadsheet className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                    <span>Generate Cadastral Plan</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Generate the Cadastral Plan with parcel, Ghana Grid lines, values, and plan data table matching these corner coordinates.
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-purple-800/40 flex items-center justify-between text-[11px] font-extrabold text-purple-200">
                  <span>Generate Plan & Grid</span>
                  <Sparkles className="w-3.5 h-3.5 text-purple-300 group-hover:rotate-12 transition-transform" />
                </div>
              </button>
            </div>

            {/* Footer / Cancel */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800">
              <span className="text-[11px] text-slate-500">
                Ghana Technical Guidelines (2008) Cadastral Format
              </span>
              <button
                type="button"
                onClick={() => setIsClosePolyConfirmOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                Keep Editing Shape
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Distance / Area / Coordinate Tool Exit Option Modal */}
      {showMeasureExitModal && (
        <div data-export-hide="true" className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-amber-500/50 rounded-2xl p-5 max-w-md w-full shadow-2xl space-y-4 text-slate-100">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <Ruler className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">
                  Exit {activeDrawTool === 'measure_area' ? 'Area Measurement' : activeDrawTool === 'coord_extract' || extractedCoordinate ? 'Coordinate Generator' : 'Distance Measurement'} Tool?
                </h3>
                <p className="text-xs text-slate-400">
                  Press Enter or click Exit to finish, or press Esc to keep measuring.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMeasureExitModal(false)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer flex items-center gap-1.5"
              >
                <span>Resume (Esc)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveDrawTool('none');
                  setActiveVertices([]);
                  setMeasureDistanceNodes([]);
                  setExtractedCoordinate(null);
                  setShowMeasureExitModal(false);
                  setLastDrawnNotice('Exited measurement tool');
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shadow-lg cursor-pointer flex items-center gap-1.5"
              >
                <span>Exit Tool</span>
                <kbd className="px-1 py-0.2 rounded bg-amber-600 font-mono text-[9px] text-white">Enter</kbd>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
