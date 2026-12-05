import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Spline,
  Hexagon,
  X,
  Plus,
  Check,
  Undo2,
  Minimize2,
  Maximize2,
  Crosshair,
  Sparkles,
  ArrowRight,
  HelpCircle,
  RotateCcw,
  GripHorizontal,
  Move,
} from 'lucide-react';
import { MapPoint, MapLine } from '../types';
import { ghanaGridToWGS84, wgs84ToGhanaGrid, detectCoordinateType } from '../utils/ghanaGrid';
import { useDraggable } from '../utils/useDraggable';

export type EntryMode = 'point' | 'line' | 'polygon';
export type CoordSys = 'ghana_grid' | 'wgs84';

interface CoordinateEntryToolProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPoint: (point: MapPoint) => void;
  onAddLine: (line: MapLine, points?: MapPoint[]) => void;
  onZoomTo: (lat: number, lon: number) => void;
  onUpdateDraftGeometry: (points: MapPoint[], mode: EntryMode | 'none') => void;
}

export const CoordinateEntryTool: React.FC<CoordinateEntryToolProps> = ({
  isOpen,
  onClose,
  onAddPoint,
  onAddLine,
  onZoomTo,
  onUpdateDraftGeometry,
}) => {
  const [entryMode, setEntryMode] = useState<EntryMode>('point');
  const [coordSys, setCoordSys] = useState<CoordSys>('ghana_grid');

  // Input state
  const [rawPair, setRawPair] = useState<string>('');
  const [field1, setField1] = useState<string>(''); // Easting or Lat
  const [field2, setField2] = useState<string>(''); // Northing or Lon
  const [featureName, setFeatureName] = useState<string>('');

  // Draft vertices state for Line / Polygon
  const [draftPoints, setDraftPoints] = useState<MapPoint[]>([]);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Movable Coordinate Entry Tool Hook (v3.1.9) - Lift & Position anywhere on screen
  const coordEntryDrag = useDraggable({
    storageKey: 'ita_cadastral_studio_coord_entry_pos',
  });

  const rawInputRef = useRef<HTMLInputElement>(null);

  // Sync draft geometry to parent map live preview whenever draftPoints or entryMode changes
  useEffect(() => {
    onUpdateDraftGeometry(draftPoints, isOpen ? entryMode : 'none');
  }, [draftPoints, entryMode, isOpen]);

  // Focus input when tool opens or mode changes
  useEffect(() => {
    if (isOpen && !isMinimized) {
      setTimeout(() => rawInputRef.current?.focus(), 150);
    }
  }, [isOpen, entryMode, isMinimized]);

  // Keyboard Escape / Enter exit handler
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter') {
        const target = e.target as HTMLElement;
        const isTyping = target && target.tagName === 'INPUT' && (target as HTMLInputElement).value.trim();
        if (!isTyping && !rawPair.trim() && !field1.trim() && !field2.trim()) {
          e.preventDefault();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, rawPair, field1, field2, onClose]);

  // Auto-fill example or clear on mode switch
  const handleModeSwitch = (mode: EntryMode) => {
    setEntryMode(mode);
    setDraftPoints([]);
    setFeedback(null);
    setRawPair('');
    setField1('');
    setField2('');
    setFeatureName('');
  };

  // Helper to parse input values
  const parseCurrentInputs = (): {
    lat: number;
    lon: number;
    eastingFt: number;
    northingFt: number;
    sysUsed: CoordSys;
  } | null => {
    let num1 = NaN;
    let num2 = NaN;

    // Check single raw input pair e.g. "1196151.212,334302.564" or "1196151.212 334302.564"
    if (rawPair.trim()) {
      const parts = rawPair.trim().split(/[\s,/;]+/);
      if (parts.length >= 2) {
        num1 = parseFloat(parts[0]);
        num2 = parseFloat(parts[1]);
      }
    }

    // Fallback to individual fields if rawPair split failed
    if (isNaN(num1) || isNaN(num2)) {
      if (field1.trim() && field2.trim()) {
        num1 = parseFloat(field1.trim());
        num2 = parseFloat(field2.trim());
      }
    }

    if (isNaN(num1) || isNaN(num2)) {
      setFeedback({
        type: 'error',
        text: 'Please enter a valid coordinate pair (e.g. 1196151.212, 334302.564 or 5.6037, -0.1870)',
      });
      return null;
    }

    // Auto-detect coordinate type in case user typed WGS84 while in Ghana Grid mode or vice-versa
    const detected = detectCoordinateType(num1, num2);

    let lat = 0;
    let lon = 0;
    let eastingFt = 0;
    let northingFt = 0;
    let effectiveSys = coordSys;

    if (coordSys === 'ghana_grid' || detected === 'ghana_grid_ft' || detected === 'ghana_grid_m') {
      // Ghana Grid (Easting = num1, Northing = num2)
      eastingFt = num1;
      northingFt = num2;
      try {
        const res = ghanaGridToWGS84(eastingFt, northingFt, true);
        lat = res.lat;
        lon = res.lon;
        effectiveSys = 'ghana_grid';
      } catch (err) {
        setFeedback({ type: 'error', text: 'Error calculating Ghana Grid projection conversion.' });
        return null;
      }
    } else {
      // WGS84 Geo (num1 = Lat, num2 = Lon)
      lat = num1;
      lon = num2;
      try {
        const res = wgs84ToGhanaGrid(lat, lon);
        eastingFt = res.eastingFt;
        northingFt = res.northingFt;
        effectiveSys = 'wgs84';
      } catch (err) {
        setFeedback({ type: 'error', text: 'Error calculating WGS84 conversion.' });
        return null;
      }
    }

    return { lat, lon, eastingFt, northingFt, sysUsed: effectiveSys };
  };

  // 1. Point Submit Action
  const handleShowPointOnMap = () => {
    const coords = parseCurrentInputs();
    if (!coords) return;

    const ptName = featureName.trim() || `Point ${Date.now().toString().slice(-4)}`;
    const newPoint: MapPoint = {
      id: `pt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: ptName,
      lat: coords.lat,
      lon: coords.lon,
      eastingFt: coords.eastingFt,
      northingFt: coords.northingFt,
      color: '#10b981',
      group: 'Manual Coordinates',
    };

    onAddPoint(newPoint);
    onZoomTo(coords.lat, coords.lon);

    setFeedback({
      type: 'success',
      text: `✓ Added ${ptName} on map at E: ${coords.eastingFt.toLocaleString()} ft, N: ${coords.northingFt.toLocaleString()} ft (${coords.lat.toFixed(5)}°, ${coords.lon.toFixed(5)}°)`,
    });

    // Clear inputs for next point
    setRawPair('');
    setField1('');
    setField2('');
    setFeatureName('');
  };

  // 2. Line Vertex Submit Action
  const handleAddLineVertex = () => {
    const coords = parseCurrentInputs();
    if (!coords) return;

    const ptIndex = draftPoints.length + 1;
    const ptName = featureName.trim() || `P${ptIndex}`;

    const newPoint: MapPoint = {
      id: `line-pt-${Date.now()}-${ptIndex}`,
      name: ptName,
      lat: coords.lat,
      lon: coords.lon,
      eastingFt: coords.eastingFt,
      northingFt: coords.northingFt,
      color: '#3b82f6',
    };

    const nextDraft = [...draftPoints, newPoint];
    setDraftPoints(nextDraft);
    onZoomTo(coords.lat, coords.lon);

    if (nextDraft.length === 1) {
      setFeedback({
        type: 'info',
        text: `✓ Point 1 (${ptName}) placed! Now enter next point to form a line segment.`,
      });
    } else {
      setFeedback({
        type: 'success',
        text: `✓ Point ${nextDraft.length} connected! Add next point or click "Finish Line".`,
      });
    }

    setRawPair('');
    setField1('');
    setField2('');
    setFeatureName('');
  };

  // Commit Line Feature
  const handleFinishLine = () => {
    if (draftPoints.length < 2) {
      setFeedback({ type: 'error', text: 'You need at least 2 points to form a line.' });
      return;
    }

    const lineName = featureName.trim() || `Transect Line (${draftPoints.length} pts)`;
    const newLine: MapLine = {
      id: `line-${Date.now()}`,
      name: lineName,
      coordinates: draftPoints.map((p) => [p.lat, p.lon]),
      strokeColor: '#3b82f6',
      strokeWidth: 3,
      dashed: false,
    };

    onAddLine(newLine, draftPoints);

    setFeedback({
      type: 'success',
      text: `🎉 Line "${lineName}" saved successfully with ${draftPoints.length} vertices!`,
    });

    setDraftPoints([]);
    setFeatureName('');
  };

  // 3. Polygon Vertex Submit Action
  const handleAddPolygonVertex = () => {
    const coords = parseCurrentInputs();
    if (!coords) return;

    const ptIndex = draftPoints.length + 1;
    const ptName = featureName.trim() || `V${ptIndex}`;

    const newPoint: MapPoint = {
      id: `poly-pt-${Date.now()}-${ptIndex}`,
      name: ptName,
      lat: coords.lat,
      lon: coords.lon,
      eastingFt: coords.eastingFt,
      northingFt: coords.northingFt,
      color: '#8b5cf6',
    };

    const nextDraft = [...draftPoints, newPoint];
    setDraftPoints(nextDraft);
    onZoomTo(coords.lat, coords.lon);

    if (nextDraft.length < 3) {
      setFeedback({
        type: 'info',
        text: `✓ Vertex ${nextDraft.length} placed. Enter vertex ${nextDraft.length + 1}.`,
      });
    } else {
      setFeedback({
        type: 'success',
        text: `✓ Vertex ${nextDraft.length} placed! You can now click "Close Polygon" or add more vertices.`,
      });
    }

    setRawPair('');
    setField1('');
    setField2('');
    setFeatureName('');
  };

  // Close & Commit Polygon Feature
  const handleClosePolygon = () => {
    if (draftPoints.length < 3) {
      setFeedback({ type: 'error', text: 'You need at least 3 vertices to close a polygon.' });
      return;
    }

    // Connect last point back to first point to close polygon ring
    const closedCoords: [number, number][] = draftPoints.map((p) => [p.lat, p.lon]);
    closedCoords.push([draftPoints[0].lat, draftPoints[0].lon]);

    const polyName = featureName.trim() || `Polygon Boundary (${draftPoints.length} vertices)`;
    const newPoly: MapLine = {
      id: `poly-${Date.now()}`,
      name: polyName,
      coordinates: closedCoords,
      strokeColor: '#8b5cf6',
      strokeWidth: 3,
      isPolygon: true,
      fillColor: '#8b5cf6',
    };

    onAddLine(newPoly, draftPoints);

    setFeedback({
      type: 'success',
      text: `🎉 Polygon "${polyName}" closed and saved with ${draftPoints.length} vertices!`,
    });

    setDraftPoints([]);
    setFeatureName('');
  };

  // Undo Last Vertex
  const handleUndoLast = () => {
    if (draftPoints.length === 0) return;
    const updated = draftPoints.slice(0, -1);
    setDraftPoints(updated);
    setFeedback({ type: 'info', text: `↩️ Undid last point. ${updated.length} points remaining.` });
  };

  // Handle Quick Paste/Insert sample coordinates for quick testing
  const handleInsertSample = () => {
    if (coordSys === 'ghana_grid') {
      setRawPair('1196151.212, 334302.564');
    } else {
      setRawPair('5.6037, -0.1870');
    }
  };

  if (!isOpen) return null;

  // Minimized Widget View (Movable)
  if (isMinimized) {
    return (
      <div
        ref={coordEntryDrag.elementRef}
        style={coordEntryDrag.draggableStyle}
        className={`absolute bottom-16 left-4 z-40 bg-slate-900/95 border border-amber-500/60 rounded-full px-3.5 py-1.5 shadow-2xl backdrop-blur flex items-center gap-2.5 animate-in fade-in zoom-in-95 duration-200 ${
          coordEntryDrag.isDragging ? 'ring-2 ring-amber-400 shadow-amber-500/30' : ''
        }`}
      >
        <div
          {...coordEntryDrag.dragHandleProps}
          className="flex items-center gap-1.5 cursor-grab active:cursor-grabbing select-none text-slate-400 hover:text-amber-300"
          title="Drag to lift and position capsule anywhere on screen"
        >
          <GripHorizontal className="w-3.5 h-3.5" />
        </div>
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setIsMinimized(false)}>
          <Crosshair className="w-4 h-4 text-amber-400 animate-spin-slow" />
          <span className="text-xs font-bold text-amber-300">
            Coordinate Entry ({entryMode.toUpperCase()})
          </span>
          {draftPoints.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-400 text-slate-950">
              {draftPoints.length} pts
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 border-l border-slate-800 pl-2" data-no-drag>
          {coordEntryDrag.position && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                coordEntryDrag.resetPosition();
              }}
              className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Reset position to bottom-left corner"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => setIsMinimized(false)}
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Expand Window"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close Tool"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={coordEntryDrag.elementRef}
      style={coordEntryDrag.draggableStyle}
      className={`absolute bottom-16 left-4 z-40 w-80 sm:w-96 bg-slate-900/95 border border-amber-500/50 rounded-2xl shadow-2xl backdrop-blur flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200 ${
        coordEntryDrag.isDragging ? 'ring-2 ring-amber-400 shadow-amber-500/30' : ''
      }`}
    >
      {/* Widget Header - Movable Drag Handle */}
      <div
        {...coordEntryDrag.dragHandleProps}
        className="px-3.5 py-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between select-none cursor-grab active:cursor-grabbing"
        title="Click and drag to lift and position Coordinate Entry tool anywhere on screen"
      >
        <div className="flex items-center gap-2">
          <div className="p-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center gap-1">
            <GripHorizontal className="w-3.5 h-3.5" />
            <Crosshair className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="font-extrabold text-xs text-white flex items-center gap-1.5">
              <span>Coordinate Entry</span>
              <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-800 font-normal">
                Movable
              </span>
            </div>
            <div className="text-[10px] text-amber-300/70 font-mono">
              EPSG:2136 Ghana War Office
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1" data-no-drag>
          {coordEntryDrag.position && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                coordEntryDrag.resetPosition();
              }}
              className="p-1 rounded-lg text-amber-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer text-xs"
              title="Reset position to bottom-left corner"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => setIsMinimized(true)}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Minimize Panel"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close Tool"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mode Tabs (Point / Line / Polygon) */}
      <div className="p-2 bg-slate-950/60 border-b border-slate-800 grid grid-cols-3 gap-1">
        <button
          onClick={() => handleModeSwitch('point')}
          className={`py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            entryMode === 'point'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
          <span>Point</span>
        </button>

        <button
          onClick={() => handleModeSwitch('line')}
          className={`py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            entryMode === 'line'
              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <Spline className="w-3.5 h-3.5 text-blue-400" />
          <span>Line</span>
        </button>

        <button
          onClick={() => handleModeSwitch('polygon')}
          className={`py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            entryMode === 'polygon'
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <Hexagon className="w-3.5 h-3.5 text-purple-400" />
          <span>Polygon</span>
        </button>
      </div>

      {/* Form Content */}
      <div className="p-3.5 space-y-3 max-h-96 overflow-y-auto">
        {/* Coordinate System Selector */}
        <div className="flex items-center justify-between bg-slate-950/80 p-1.5 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-1">
            Mode:
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setCoordSys('ghana_grid')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer ${
                coordSys === 'ghana_grid'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Ghana Grid (ft)
            </button>
            <button
              type="button"
              onClick={() => setCoordSys('wgs84')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer ${
                coordSys === 'wgs84'
                  ? 'bg-cyan-400 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Geo WGS84 (°)
            </button>
          </div>
        </div>

        {/* Feature Label / Name Optional Input */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            {entryMode === 'point' ? 'Point Label / Name (Optional)' : 'Feature Name / Tag'}
          </label>
          <input
            type="text"
            value={featureName}
            onChange={(e) => setFeatureName(e.target.value)}
            placeholder={
              entryMode === 'point'
                ? 'e.g., P1, Boundary Pillar 4, Accra Control'
                : entryMode === 'line'
                ? 'e.g., Transect Line A'
                : 'e.g., Land Parcel Boundary'
            }
            className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-400"
          />
        </div>

        {/* Single Pair Input Field (e.g. "1196151.212, 334302.564") */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-[10px] font-bold text-amber-400 uppercase tracking-wider">
              {coordSys === 'ghana_grid'
                ? 'Enter Easting, Northing (e.g. 1196151.212, 334302.564)'
                : 'Enter Latitude, Longitude (e.g. 5.6037, -0.1870)'}
            </label>
            <button
              type="button"
              onClick={handleInsertSample}
              className="text-[9px] text-cyan-400 hover:underline font-mono"
            >
              Paste Sample
            </button>
          </div>
          <input
            ref={rawInputRef}
            type="text"
            value={rawPair}
            onChange={(e) => setRawPair(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (entryMode === 'point') handleShowPointOnMap();
                else if (entryMode === 'line') handleAddLineVertex();
                else if (entryMode === 'polygon') handleAddPolygonVertex();
              }
            }}
            placeholder={
              coordSys === 'ghana_grid'
                ? '1196151.212, 334302.564'
                : '5.6037, -0.1870'
            }
            className="w-full px-3 py-2 bg-slate-950 border border-amber-500/50 rounded-xl font-mono text-xs text-amber-300 placeholder-slate-600 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 shadow-inner"
          />
        </div>

        {/* OR Separate Dual Fields */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              {coordSys === 'ghana_grid' ? 'Easting (ft)' : 'Latitude (°N)'}
            </label>
            <input
              type="text"
              value={field1}
              onChange={(e) => setField1(e.target.value)}
              placeholder={coordSys === 'ghana_grid' ? '1196151.212' : '5.6037'}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-400"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              {coordSys === 'ghana_grid' ? 'Northing (ft)' : 'Longitude (°W)'}
            </label>
            <input
              type="text"
              value={field2}
              onChange={(e) => setField2(e.target.value)}
              placeholder={coordSys === 'ghana_grid' ? '334302.564' : '-0.1870'}
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        {/* Active Draft Points Summary for Line & Polygon */}
        {draftPoints.length > 0 && (
          <div className="p-2.5 bg-slate-950/90 rounded-xl border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-amber-400 uppercase">
                {entryMode === 'line' ? 'Connected Line Points' : 'Polygon Vertices'} ({draftPoints.length}):
              </span>
              <button
                type="button"
                onClick={handleUndoLast}
                className="text-[10px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
              >
                <Undo2 className="w-3 h-3" /> Undo Last
              </button>
            </div>
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto pr-1">
              {draftPoints.map((pt, idx) => (
                <span
                  key={pt.id}
                  className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300 flex items-center gap-1"
                >
                  <span className="font-bold text-amber-400">#{idx + 1}</span>
                  <span>{pt.name}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons based on mode */}
        <div className="space-y-2 pt-1">
          {entryMode === 'point' && (
            <button
              type="button"
              onClick={handleShowPointOnMap}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Show Point on Map</span>
            </button>
          )}

          {entryMode === 'line' && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleAddLineVertex}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white font-extrabold text-xs shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {draftPoints.length === 0 ? 'Show Point 1 on Map' : 'Add Next Point to Line'}
                </span>
              </button>

              {draftPoints.length >= 2 && (
                <button
                  type="button"
                  onClick={handleFinishLine}
                  className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Finish Line ({draftPoints.length} points)</span>
                </button>
              )}
            </div>
          )}

          {entryMode === 'polygon' && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleAddPolygonVertex}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-400 hover:to-violet-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {draftPoints.length === 0
                    ? 'Show Vertex 1 on Map'
                    : `Add Vertex ${draftPoints.length + 1}`}
                </span>
              </button>

              {draftPoints.length >= 3 && (
                <button
                  type="button"
                  onClick={handleClosePolygon}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer animate-pulse"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Close Polygon? ({draftPoints.length} vertices)</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Feedback Message Banner */}
        {feedback && (
          <div
            className={`p-2.5 rounded-xl text-xs font-semibold leading-relaxed border animate-in fade-in duration-200 ${
              feedback.type === 'error'
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>
    </div>
  );
};
