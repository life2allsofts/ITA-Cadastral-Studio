import React, { useRef, useState, useMemo, useCallback, useEffect } from 'react';
import {
  CadastralPlanConfig,
  BeaconEntry,
  getGridLinesForPaperSize,
  computeCadastralCanvasLayout,
  findNearestSnapTarget,
  SnapTarget,
  SnapSettings,
  DEFAULT_SNAP_SETTINGS,
  getMapBoxDimensionsForPaper,
  getPaperScaleRatio,
  computeAllRoadGeometries,
  ROAD_PRESETS,
} from '../../utils/cadastralPlan';
import { InquiryMode, InquiryPoint } from './inquiryTypes';
import { InlineText } from './InlineText';
import {
  Move,
  Sliders,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  X,
  Settings2,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Check,
  Magnet,
  Target,
  Eye,
  Lock,
  Unlock,
} from 'lucide-react';

interface CadastralMapCanvasProps {
  config: CadastralPlanConfig;
  showEditHints: boolean;
  onUpdateConfig: (updated: Partial<CadastralPlanConfig>) => void;
  onRenameBeacon: (beaconId: string, newName: string) => void;
  // Label dragging props
  editingBeaconId: string | null;
  setEditingBeaconId: (id: string | null) => void;
  draggingBeaconId: string | null;
  onLabelMouseDown: (beaconId: string, e: React.MouseEvent) => void;
  onNorthArrowMouseDown?: (e: React.MouseEvent) => void;
  onLayoutMouseDown?: (e: React.MouseEvent) => void;
  isDraggingLayout?: boolean;
  // Inquiry tool props
  inquiryMode: InquiryMode;
  clickedInquiryPoints: InquiryPoint[];
  onCanvasClick: (e: React.MouseEvent<SVGSVGElement>, snapTarget?: SnapTarget | null) => void;
  onBeaconClick: (beacon: BeaconEntry, e: React.MouseEvent) => void;
  snapSettings?: SnapSettings;
  onUpdateSnapSettings?: (updated: Partial<SnapSettings>) => void;
}

export const CadastralMapCanvas: React.FC<CadastralMapCanvasProps> = ({
  config,
  showEditHints,
  onUpdateConfig,
  onRenameBeacon,
  editingBeaconId,
  setEditingBeaconId,
  draggingBeaconId,
  onLabelMouseDown,
  onNorthArrowMouseDown,
  onLayoutMouseDown,
  isDraggingLayout,
  inquiryMode,
  clickedInquiryPoints,
  onCanvasClick,
  onBeaconClick,
  snapSettings: propSnapSettings,
  onUpdateSnapSettings,
}) => {
  const svgMapRef = useRef<SVGSVGElement>(null);
  const [showLayoutPopup, setShowLayoutPopup] = useState(false);
  const [showSnapToolbar, setShowSnapToolbar] = useState(true);
  const [stepDistance, setStepDistance] = useState<number>(10);

  // Snapping state
  const [localSnapSettings, setLocalSnapSettings] = useState<SnapSettings>(DEFAULT_SNAP_SETTINGS);
  const activeSnapSettings = propSnapSettings || localSnapSettings;
  const [activeSnap, setActiveSnap] = useState<SnapTarget | null>(null);

  const updateSnap = (partial: Partial<SnapSettings>) => {
    if (onUpdateSnapSettings) {
      onUpdateSnapSettings(partial);
    } else {
      setLocalSnapSettings((prev) => ({ ...prev, ...partial }));
    }
  };

  // Active Grid Text Dragging & Reference Selection State
  const [draggingGridTextKey, setDraggingGridTextKey] = useState<string | null>(null);
  const [gridTextDragStart, setGridTextDragStart] = useState<{ x: number; y: number } | null>(null);
  const [gridTextInitialOffset, setGridTextInitialOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Mobile Double-tap and touch drag state for beacon labels
  const [activeMobileMoveBeaconId, setActiveMobileMoveBeaconId] = useState<string | null>(null);
  const lastBeaconTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const touchInitialOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Dynamic canvas bounds based on paper format (A4 to A0)
  const { mapBoxWidth, mapBoxHeight, scaleFactor } = useMemo(
    () => getMapBoxDimensionsForPaper(config.paperSize),
    [config.paperSize]
  );

  const layoutShiftX = config.layoutShiftX || 0;
  const layoutShiftY = config.layoutShiftY || 0;

  const gridInfo = useMemo(() => getGridLinesForPaperSize(config), [
    config.paperSize,
    config.eastingMin,
    config.eastingMax,
    config.northingMin,
    config.northingMax,
    config.gridInterval,
  ]);

  // Isotropic square grid layout computation: maintains 100% square aspect ratio and exact grid interval across A4-A0
  const layout = useMemo(() => {
    return computeCadastralCanvasLayout(config, gridInfo, mapBoxWidth, mapBoxHeight);
  }, [config, gridInfo, mapBoxWidth, mapBoxHeight]);

  const {
    gridLeft,
    gridTop,
    gridRight,
    gridBottom,
    gridInnerWidth,
    gridInnerHeight,
    toSvgX,
    toSvgY,
  } = layout;

  // Polygon Path for parcel boundary
  const polygonPointsSvg = config.beacons
    .map((b) => `${toSvgX(b.eastingFt)},${toSvgY(b.northingFt)}`)
    .join(' ');

  // Computed road reservations geometry
  const computedRoads = useMemo(() => {
    return computeAllRoadGeometries(config.roads, config.beacons);
  }, [config.roads, config.beacons]);

  // Mouse move handler on SVG canvas to detect magnetic snapping
  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgMapRef.current) return;
    const rect = svgMapRef.current.getBoundingClientRect();
    const scaleX = mapBoxWidth / rect.width;
    const scaleY = mapBoxHeight / rect.height;
    const svgX = (e.clientX - rect.left) * scaleX;
    const svgY = (e.clientY - rect.top) * scaleY;

    if (activeSnapSettings.enabled) {
      const snap = findNearestSnapTarget(svgX, svgY, config, gridInfo, layout, activeSnapSettings);
      setActiveSnap(snap);
    } else if (activeSnap) {
      setActiveSnap(null);
    }
  };

  const handleSvgMouseLeave = () => {
    setActiveSnap(null);
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    onCanvasClick(e, activeSnap);
  };

  // Grid Text Drag Handler (Mouse & Touch) - Disabled if Grid is Locked
  const handleGridTextMouseDown = (key: string, e: React.MouseEvent) => {
    if (config.isGridLocked) return;
    e.stopPropagation();
    const currentOffset = config.gridTextOffsets?.[key] || { x: 0, y: 0 };
    setDraggingGridTextKey(key);
    setGridTextDragStart({ x: e.clientX, y: e.clientY });
    setGridTextInitialOffset(currentOffset);
    onUpdateConfig({ selectedGridTextRef: key });
  };

  const handleGridTextTouchStart = (key: string, e: React.TouchEvent) => {
    if (config.isGridLocked) return;
    e.stopPropagation();
    const touch = e.touches[0];
    if (!touch) return;
    const currentOffset = config.gridTextOffsets?.[key] || { x: 0, y: 0 };
    setDraggingGridTextKey(key);
    setGridTextDragStart({ x: touch.clientX, y: touch.clientY });
    setGridTextInitialOffset(currentOffset);
    onUpdateConfig({ selectedGridTextRef: key });
  };

  // Window listeners for moving grid text
  const handleGridTextMouseMove = useCallback(
    (e: MouseEvent | TouchEvent) => {
      if (config.isGridLocked || !draggingGridTextKey || !gridTextDragStart) return;
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;

      const dx = clientX - gridTextDragStart.x;
      const dy = clientY - gridTextDragStart.y;

      const newOffsets = {
        ...(config.gridTextOffsets || {}),
        [draggingGridTextKey]: {
          x: Math.round(gridTextInitialOffset.x + dx),
          y: Math.round(gridTextInitialOffset.y + dy),
        },
      };

      onUpdateConfig({ gridTextOffsets: newOffsets });
    },
    [config.isGridLocked, draggingGridTextKey, gridTextDragStart, gridTextInitialOffset, config.gridTextOffsets, onUpdateConfig]
  );

  const handleGridTextMouseUp = useCallback(() => {
    setDraggingGridTextKey(null);
    setGridTextDragStart(null);
  }, []);

  useEffect(() => {
    if (draggingGridTextKey) {
      window.addEventListener('mousemove', handleGridTextMouseMove);
      window.addEventListener('mouseup', handleGridTextMouseUp);
      window.addEventListener('touchmove', handleGridTextMouseMove, { passive: false });
      window.addEventListener('touchend', handleGridTextMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleGridTextMouseMove);
        window.removeEventListener('mouseup', handleGridTextMouseUp);
        window.removeEventListener('touchmove', handleGridTextMouseMove);
        window.removeEventListener('touchend', handleGridTextMouseUp);
      };
    }
  }, [draggingGridTextKey, handleGridTextMouseMove, handleGridTextMouseUp]);

  // Mobile Touch & Double-Tap on Beacon Labels (Toggles Move Mode instead of editing)
  const handleBeaconTouchStart = (beaconId: string, e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    const now = Date.now();
    touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
    const beacon = config.beacons.find((b) => b.id === beaconId);
    touchInitialOffsetRef.current = { x: beacon?.offsetX || 0, y: beacon?.offsetY || 0 };

    // Detect double-tap on mobile (< 350ms)
    if (now - lastBeaconTapRef.current.time < 350 && lastBeaconTapRef.current.id === beaconId) {
      e.preventDefault();
      e.stopPropagation();
      setActiveMobileMoveBeaconId((prev) => (prev === beaconId ? null : beaconId));
      lastBeaconTapRef.current = { id: '', time: 0 };
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(30);
      }
      return;
    }
    lastBeaconTapRef.current = { id: beaconId, time: now };
  };

  const handleBeaconTouchMove = (beaconId: string, e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch && touchStartPosRef.current) {
      const dx = touch.clientX - touchStartPosRef.current.x;
      const dy = touch.clientY - touchStartPosRef.current.y;
      if (Math.hypot(dx, dy) > 5) {
        e.preventDefault();
        onUpdateConfig({
          beacons: config.beacons.map((b) =>
            b.id === beaconId
              ? {
                  ...b,
                  offsetX: Math.round(touchInitialOffsetRef.current.x + dx),
                  offsetY: Math.round(touchInitialOffsetRef.current.y + dy),
                }
              : b
          ),
        });
      }
    }
  };

  const handleBeaconTouchEnd = () => {
    touchStartPosRef.current = null;
  };

  const extendLines = config.extendGridLinesToText ?? true;
  const lineExtensionExtra = config.gridLineExtension || 0;
  const selectedRef = config.selectedGridTextRef;

  return (
    <div className="relative flex-1 flex flex-col items-center justify-center min-h-[500px] w-full overflow-visible">
      {/* Interactive Layout Floating Bar & Snapping Quick Controls (Hidden in Print) */}
      <div className="no-print absolute top-1 right-2 z-30 flex items-center gap-1.5 opacity-90 hover:opacity-100 transition-opacity flex-wrap justify-end">
        {/* Snapping Engine Quick Toggle */}
        <div className="flex items-center bg-slate-900/95 border border-slate-700 rounded-lg p-0.5 shadow-md">
          <button
            type="button"
            onClick={() => updateSnap({ enabled: !activeSnapSettings.enabled })}
            className={`px-2 py-1 rounded-md text-[10px] font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSnapSettings.enabled
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Toggle Smart Magnetic Snapping (Grid intersections, plot corner nodes, boundary midpoints)"
          >
            <Magnet className={`w-3.5 h-3.5 ${activeSnapSettings.enabled ? 'text-slate-950' : 'text-slate-500'}`} />
            <span>Snap: {activeSnapSettings.enabled ? 'ON' : 'OFF'}</span>
          </button>

          {activeSnapSettings.enabled && (
            <button
              type="button"
              onClick={() => setShowSnapToolbar((prev) => !prev)}
              className="p-1 text-slate-300 hover:text-amber-300 rounded cursor-pointer"
              title="Configure Snapping Modes & Targets"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Lock / Unlock Grid Values Toggle */}
        <button
          type="button"
          onClick={() => onUpdateConfig({ isGridLocked: !config.isGridLocked })}
          className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all select-none flex items-center gap-1.5 shadow-sm cursor-pointer ${
            config.isGridLocked
              ? 'bg-amber-500 text-slate-950 border-amber-300 ring-2 ring-amber-400 font-bold'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border-slate-700 hover:text-amber-300'
          }`}
          title={config.isGridLocked ? 'Grid values & layout frame are LOCKED (click to unlock)' : 'Lock grid values and layout frame'}
        >
          {config.isGridLocked ? (
            <>
              <Lock className="w-3.5 h-3.5 text-slate-950" />
              <span>Grid: LOCKED</span>
            </>
          ) : (
            <>
              <Unlock className="w-3.5 h-3.5 text-slate-400" />
              <span>Grid: Unlocked</span>
            </>
          )}
        </button>

        {/* Manual Drag Button */}
        <button
          type="button"
          onMouseDown={config.isGridLocked ? undefined : onLayoutMouseDown}
          disabled={config.isGridLocked}
          className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all select-none flex items-center gap-1.5 shadow-sm ${
            config.isGridLocked
              ? 'bg-slate-900/50 text-slate-500 border-slate-800 cursor-not-allowed opacity-60'
              : isDraggingLayout
              ? 'bg-amber-500 text-slate-950 border-amber-300 ring-2 ring-amber-400 cursor-grabbing'
              : 'bg-slate-900/90 hover:bg-slate-800 text-amber-300 border-amber-500/40 cursor-grab'
          }`}
          title={
            config.isGridLocked
              ? 'Unlock grid values to drag or reposition layout frame'
              : 'Click and drag to freely reposition the grid layout frame on the sheet (ground coordinates stay locked)'
          }
        >
          {config.isGridLocked ? (
            <Lock className="w-3.5 h-3.5 text-slate-500" />
          ) : (
            <Move className={`w-3.5 h-3.5 ${isDraggingLayout ? 'animate-bounce' : 'text-amber-400'}`} />
          )}
          <span>{config.isGridLocked ? 'Frame Locked' : isDraggingLayout ? 'Dragging Frame...' : 'Drag Layout Frame'}</span>
          {(layoutShiftX !== 0 || layoutShiftY !== 0) && (
            <span className="text-[9px] px-1 py-0.2 rounded bg-amber-400/20 text-amber-300 font-sans">
              X:{layoutShiftX} Y:{layoutShiftY}
            </span>
          )}
        </button>

        {/* Pop-up Distance & Sliders Toggle */}
        <button
          type="button"
          onClick={() => setShowLayoutPopup((prev) => !prev)}
          className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all select-none flex items-center gap-1 shadow-sm cursor-pointer ${
            showLayoutPopup
              ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md'
              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-200 border-slate-700 hover:text-amber-300'
          }`}
          title="Open Layout Sliders and Distance Pop-up tool"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>{showLayoutPopup ? 'Hide Pop-up' : 'Move Bar'}</span>
        </button>

        {/* Quick Reset if Shifted */}
        {(layoutShiftX !== 0 || layoutShiftY !== 0) && (
          <button
            type="button"
            onClick={() => onUpdateConfig({ layoutShiftX: 0, layoutShiftY: 0 })}
            className="p-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-400 hover:text-amber-300 border border-slate-700 transition-colors cursor-pointer"
            title="Reset layout shift to center (0, 0)"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Floating Snapping Targets Config Toolbar (when enabled) */}
      {activeSnapSettings.enabled && showSnapToolbar && (
        <div className="no-print absolute top-10 right-2 z-40 bg-slate-900/95 backdrop-blur-md border border-emerald-500/40 rounded-xl p-2.5 shadow-2xl space-y-2 text-slate-200 text-xs animate-in fade-in duration-100 max-w-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-[11px]">
              <Magnet className="w-3.5 h-3.5" />
              <span>Smart Snapping Targets</span>
            </div>
            <button
              type="button"
              onClick={() => setShowSnapToolbar(false)}
              className="text-slate-400 hover:text-slate-200 p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateSnap({ snapToGridIntersections: !activeSnapSettings.snapToGridIntersections })}
              className={`px-2 py-1 rounded text-[10px] font-mono flex items-center justify-between border cursor-pointer ${
                activeSnapSettings.snapToGridIntersections
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <span>[+] Grid Cross</span>
              {activeSnapSettings.snapToGridIntersections && <Check className="w-3 h-3 text-amber-400" />}
            </button>

            <button
              type="button"
              onClick={() => updateSnap({ snapToCorners: !activeSnapSettings.snapToCorners })}
              className={`px-2 py-1 rounded text-[10px] font-mono flex items-center justify-between border cursor-pointer ${
                activeSnapSettings.snapToCorners
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 font-bold'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <span>[●] Plot Corner</span>
              {activeSnapSettings.snapToCorners && <Check className="w-3 h-3 text-cyan-400" />}
            </button>

            <button
              type="button"
              onClick={() => updateSnap({ snapToMidpoints: !activeSnapSettings.snapToMidpoints })}
              className={`px-2 py-1 rounded text-[10px] font-mono flex items-center justify-between border cursor-pointer ${
                activeSnapSettings.snapToMidpoints
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <span>[▲] Midpoint</span>
              {activeSnapSettings.snapToMidpoints && <Check className="w-3 h-3 text-emerald-400" />}
            </button>

            <button
              type="button"
              onClick={() => updateSnap({ snapToGridLines: !activeSnapSettings.snapToGridLines })}
              className={`px-2 py-1 rounded text-[10px] font-mono flex items-center justify-between border cursor-pointer ${
                activeSnapSettings.snapToGridLines
                  ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 font-bold'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <span>[—] Grid Line</span>
              {activeSnapSettings.snapToGridLines && <Check className="w-3 h-3 text-sky-400" />}
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[10px] text-slate-400">
            <span>Radius:</span>
            <div className="flex gap-1">
              {[12, 18, 25].map((tol) => (
                <button
                  key={tol}
                  type="button"
                  onClick={() => updateSnap({ tolerance: tol })}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono cursor-pointer ${
                    activeSnapSettings.tolerance === tol
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {tol}px
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Floating Layout Positioning & Distance Adjustment Pop-up Dialog */}
      {showLayoutPopup && (
        <div className="no-print absolute top-10 right-2 z-40 w-80 bg-slate-900/95 backdrop-blur-md border border-amber-500/40 rounded-2xl p-4 shadow-2xl space-y-3.5 text-slate-200 animate-in fade-in zoom-in-95 duration-150">
          {/* Pop-up Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-100">Layout Position & Distance</h4>
                <p className="text-[10px] text-slate-400">Move frame without altering coordinates</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowLayoutPopup(false)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 1. Interactive Sliders / Move Bars */}
          <div className="space-y-3 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
            {/* Horizontal Bar (Left / Right) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-300 flex items-center gap-1">
                  <ArrowLeft className="w-3 h-3 text-amber-400" />
                  Horizontal (Left ↔ Right)
                  <ArrowRight className="w-3 h-3 text-amber-400" />
                </span>
                <span className="font-mono text-amber-400 font-bold text-[10px]">
                  {layoutShiftX > 0 ? `+${layoutShiftX}px (Right)` : layoutShiftX < 0 ? `${layoutShiftX}px (Left)` : '0px (Center)'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ layoutShiftX: layoutShiftX - stepDistance })}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
                  title="Move Left"
                >
                  -
                </button>
                <input
                  type="range"
                  min={-160}
                  max={160}
                  step={1}
                  value={layoutShiftX}
                  onChange={(e) => onUpdateConfig({ layoutShiftX: Number(e.target.value) })}
                  className="flex-1 accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ layoutShiftX: layoutShiftX + stepDistance })}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
                  title="Move Right"
                >
                  +
                </button>
              </div>
            </div>

            {/* Vertical Bar (Top / Down) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-300 flex items-center gap-1">
                  <ArrowUp className="w-3 h-3 text-cyan-400" />
                  Vertical (Top ↕ Down)
                  <ArrowDown className="w-3 h-3 text-cyan-400" />
                </span>
                <span className="font-mono text-cyan-400 font-bold text-[10px]">
                  {layoutShiftY > 0 ? `+${layoutShiftY}px (Down)` : layoutShiftY < 0 ? `${layoutShiftY}px (Up)` : '0px (Center)'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ layoutShiftY: layoutShiftY - stepDistance })}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
                  title="Move Up"
                >
                  -
                </button>
                <input
                  type="range"
                  min={-160}
                  max={160}
                  step={1}
                  value={layoutShiftY}
                  onChange={(e) => onUpdateConfig({ layoutShiftY: Number(e.target.value) })}
                  className="flex-1 accent-cyan-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ layoutShiftY: layoutShiftY + stepDistance })}
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
                  title="Move Down"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* 2. Directional Nudge Pad with Configurable Distance */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[10px] text-slate-400 uppercase font-bold">
              <span>Directional Distance Nudge</span>
              <div className="flex items-center gap-1">
                <span>Step:</span>
                {[5, 10, 25, 50].map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setStepDistance(step)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono cursor-pointer transition-colors ${
                      stepDistance === step
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {step}px
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-center gap-1.5 py-1">
              <button
                type="button"
                onClick={() => onUpdateConfig({ layoutShiftX: layoutShiftX - stepDistance })}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 transition-colors cursor-pointer flex flex-col items-center text-[9px] font-bold"
                title={`Move Left by ${stepDistance}px`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Left</span>
              </button>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ layoutShiftY: layoutShiftY - stepDistance })}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition-colors cursor-pointer flex flex-col items-center text-[9px] font-bold"
                  title={`Move Up by ${stepDistance}px`}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Top</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ layoutShiftY: layoutShiftY + stepDistance })}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition-colors cursor-pointer flex flex-col items-center text-[9px] font-bold"
                  title={`Move Down by ${stepDistance}px`}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>Bottom</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => onUpdateConfig({ layoutShiftX: layoutShiftX + stepDistance })}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 transition-colors cursor-pointer flex flex-col items-center text-[9px] font-bold"
                title={`Move Right by ${stepDistance}px`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>Right</span>
              </button>
            </div>
          </div>

          {/* 3. Framing Presets */}
          <div className="pt-1 border-t border-slate-800 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateConfig({ layoutShiftX: 0, layoutShiftY: 0 })}
              className="flex-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-medium transition-colors cursor-pointer text-center"
            >
              Balanced (0,0)
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ layoutShiftX: 0, layoutShiftY: 45 })}
              className="flex-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-medium transition-colors cursor-pointer text-center"
            >
              Top Room (+45)
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ layoutShiftX: 0, layoutShiftY: -45 })}
              className="flex-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[10px] font-medium transition-colors cursor-pointer text-center"
            >
              Bottom Room (-45)
            </button>
          </div>
        </div>
      )}

      {/* SVG Map Rendering with Exact Intersecting Grid Lines & Crosshairs */}
      <svg
        ref={svgMapRef}
        width={mapBoxWidth}
        height={mapBoxHeight}
        viewBox={`0 0 ${mapBoxWidth} ${mapBoxHeight}`}
        onClick={handleSvgClick}
        onMouseMove={handleSvgMouseMove}
        onMouseLeave={handleSvgMouseLeave}
        className={`overflow-visible ${
          inquiryMode !== 'none' ? 'cursor-crosshair' : isDraggingLayout ? 'cursor-grabbing' : 'cursor-default'
        }`}
      >
        {/* Grid Outer Neatlines (Interactive drag target) */}
        <rect
          x={gridLeft}
          y={gridTop}
          width={gridInnerWidth}
          height={gridInnerHeight}
          fill="none"
          stroke="#000000"
          strokeWidth={`${(1.5 * scaleFactor).toFixed(1)}`}
          className="cursor-grab active:cursor-grabbing hover:stroke-amber-600 transition-colors"
          onMouseDown={onLayoutMouseDown}
        />

        {/* Multi-Grid Intersecting Lines with Full Neatline Crossing & Outer Ticks (v3.2.0: Hidden by default, shown only when toggled on) */}
        {/* Dynamic Vertical Grid Lines (Eastings) & Value Labels */}
        {gridInfo.eastings.map((e) => {
          const x = toSvgX(e);
          const topKey = `e_top_${e}`;
          const botKey = `e_bot_${e}`;
          const topOffset = config.gridTextOffsets?.[topKey] || { x: 0, y: 0 };
          const botOffset = config.gridTextOffsets?.[botKey] || { x: 0, y: 0 };

          const topLabelX = x + topOffset.x * scaleFactor;
          const topLabelY = gridTop - (18 * scaleFactor) + topOffset.y * scaleFactor;

          const botLabelX = x + botOffset.x * scaleFactor;
          const botLabelY = gridBottom + (26 * scaleFactor) + botOffset.y * scaleFactor;

          // Extend ends of grid lines to hit the grid text when requested
          let lineY1 = gridTop - (14 * scaleFactor) - (lineExtensionExtra * scaleFactor);
          let lineY2 = gridBottom + (14 * scaleFactor) + (lineExtensionExtra * scaleFactor);

          if (extendLines) {
            if (topOffset.y < 0) {
              lineY1 = Math.min(lineY1, topLabelY + (4 * scaleFactor));
            }
            if (botOffset.y > 0) {
              lineY2 = Math.max(lineY2, botLabelY - (14 * scaleFactor));
            }
          }

          const isTopSelected = selectedRef === topKey;
          const isBotSelected = selectedRef === botKey;

          return (
            <React.Fragment key={`e_line_${e}`}>
              {config.showGridLines && (
                <line
                  x1={x}
                  y1={lineY1}
                  x2={x}
                  y2={lineY2}
                  stroke="#000000"
                  strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                />
              )}

              {config.showGridValues && (
                <>
                  {/* Connecting leader lines if grid text is moved horizontally */}
                  {Math.abs(topOffset.x) > 6 && (
                    <line
                      x1={x}
                      y1={lineY1}
                      x2={topLabelX}
                      y2={topLabelY}
                      stroke="#94a3b8"
                      strokeWidth={`${(0.6 * scaleFactor).toFixed(1)}`}
                      strokeDasharray={`${2 * scaleFactor},${2 * scaleFactor}`}
                    />
                  )}
                  {Math.abs(botOffset.x) > 6 && (
                    <line
                      x1={x}
                      y1={lineY2}
                      x2={botLabelX}
                      y2={botLabelY}
                      stroke="#94a3b8"
                      strokeWidth={`${(0.6 * scaleFactor).toFixed(1)}`}
                      strokeDasharray={`${2 * scaleFactor},${2 * scaleFactor}`}
                    />
                  )}

                  {/* Top Grid Label (Movable & Selectable) */}
                  <g
                    onMouseDown={(ev) => handleGridTextMouseDown(topKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(topKey, ev)}
                    className="cursor-move group/gtext"
                  >
                    <rect
                      x={topLabelX - 28 * scaleFactor}
                      y={topLabelY - 12 * scaleFactor}
                      width={56 * scaleFactor}
                      height={16 * scaleFactor}
                      fill={isTopSelected ? '#fef3c7' : 'transparent'}
                      stroke={isTopSelected ? '#f59e0b' : 'transparent'}
                      strokeWidth={`${1 * scaleFactor}`}
                      strokeDasharray={isTopSelected ? `${2 * scaleFactor},${2 * scaleFactor}` : undefined}
                      rx={`${3 * scaleFactor}`}
                      className="group-hover/gtext:stroke-amber-400 group-hover/gtext:stroke-[1px] group-hover/gtext:stroke-dashed"
                    />
                    <text
                      x={topLabelX}
                      y={topLabelY}
                      textAnchor="middle"
                      style={{ fontSize: `${(10 * scaleFactor).toFixed(1)}px` }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {e}
                    </text>
                  </g>

                  {/* Bottom Grid Label (Movable & Selectable) */}
                  <g
                    onMouseDown={(ev) => handleGridTextMouseDown(botKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(botKey, ev)}
                    className="cursor-move group/gtext"
                  >
                    <rect
                      x={botLabelX - 28 * scaleFactor}
                      y={botLabelY - 12 * scaleFactor}
                      width={56 * scaleFactor}
                      height={16 * scaleFactor}
                      fill={isBotSelected ? '#fef3c7' : 'transparent'}
                      stroke={isBotSelected ? '#f59e0b' : 'transparent'}
                      strokeWidth={`${1 * scaleFactor}`}
                      strokeDasharray={isBotSelected ? `${2 * scaleFactor},${2 * scaleFactor}` : undefined}
                      rx={`${3 * scaleFactor}`}
                      className="group-hover/gtext:stroke-amber-400 group-hover/gtext:stroke-[1px] group-hover/gtext:stroke-dashed"
                    />
                    <text
                      x={botLabelX}
                      y={botLabelY}
                      textAnchor="middle"
                      style={{ fontSize: `${(10 * scaleFactor).toFixed(1)}px` }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {e}
                    </text>
                  </g>
                </>
              )}
            </React.Fragment>
          );
        })}

        {/* Dynamic Horizontal Grid Lines (Northings) & Value Labels */}
        {gridInfo.northings.map((n) => {
          const y = toSvgY(n);
          const leftKey = `n_left_${n}`;
          const rightKey = `n_right_${n}`;
          const leftOffset = config.gridTextOffsets?.[leftKey] || { x: 0, y: 0 };
          const rightOffset = config.gridTextOffsets?.[rightKey] || { x: 0, y: 0 };

          const leftLabelX = gridLeft - (18 * scaleFactor) + leftOffset.x * scaleFactor;
          const leftLabelY = y + (4 * scaleFactor) + leftOffset.y * scaleFactor;

          const rightLabelX = gridRight + (18 * scaleFactor) + rightOffset.x * scaleFactor;
          const rightLabelY = y + (4 * scaleFactor) + rightOffset.y * scaleFactor;

          // Extend ends of grid lines to hit the grid text when requested
          let lineX1 = gridLeft - (14 * scaleFactor) - (lineExtensionExtra * scaleFactor);
          let lineX2 = gridRight + (14 * scaleFactor) + (lineExtensionExtra * scaleFactor);

          if (extendLines) {
            if (leftOffset.x < 0) {
              lineX1 = Math.min(lineX1, leftLabelX + (6 * scaleFactor));
            }
            if (rightOffset.x > 0) {
              lineX2 = Math.max(lineX2, rightLabelX - (6 * scaleFactor));
            }
          }

          const isLeftSelected = selectedRef === leftKey;
          const isRightSelected = selectedRef === rightKey;

          return (
            <React.Fragment key={`n_line_${n}`}>
              {config.showGridLines && (
                <line
                  x1={lineX1}
                  y1={y}
                  x2={lineX2}
                  y2={y}
                  stroke="#000000"
                  strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                />
              )}

              {config.showGridValues && (
                <>
                  {/* Connecting leader lines if northing text moved vertically */}
                  {Math.abs(leftOffset.y) > 6 && (
                    <line
                      x1={lineX1}
                      y1={y}
                      x2={leftLabelX}
                      y2={leftLabelY}
                      stroke="#94a3b8"
                      strokeWidth={`${(0.6 * scaleFactor).toFixed(1)}`}
                      strokeDasharray={`${2 * scaleFactor},${2 * scaleFactor}`}
                    />
                  )}
                  {Math.abs(rightOffset.y) > 6 && (
                    <line
                      x1={lineX2}
                      y1={y}
                      x2={rightLabelX}
                      y2={rightLabelY}
                      stroke="#94a3b8"
                      strokeWidth={`${(0.6 * scaleFactor).toFixed(1)}`}
                      strokeDasharray={`${2 * scaleFactor},${2 * scaleFactor}`}
                    />
                  )}

                  {/* Left Grid Label (Movable & Selectable) */}
                  <g
                    onMouseDown={(ev) => handleGridTextMouseDown(leftKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(leftKey, ev)}
                    className="cursor-move group/gtext"
                  >
                    <rect
                      x={leftLabelX - (48 * scaleFactor)}
                      y={leftLabelY - (12 * scaleFactor)}
                      width={50 * scaleFactor}
                      height={16 * scaleFactor}
                      fill={isLeftSelected ? '#fef3c7' : 'transparent'}
                      stroke={isLeftSelected ? '#f59e0b' : 'transparent'}
                      strokeWidth={`${1 * scaleFactor}`}
                      strokeDasharray={isLeftSelected ? `${2 * scaleFactor},${2 * scaleFactor}` : undefined}
                      rx={`${3 * scaleFactor}`}
                      className="group-hover/gtext:stroke-amber-400 group-hover/gtext:stroke-[1px] group-hover/gtext:stroke-dashed"
                    />
                    <text
                      x={leftLabelX}
                      y={leftLabelY}
                      textAnchor="end"
                      style={{ fontSize: `${(10 * scaleFactor).toFixed(1)}px` }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {n}
                    </text>
                  </g>

                  {/* Right Grid Label (Movable & Selectable) */}
                  <g
                    onMouseDown={(ev) => handleGridTextMouseDown(rightKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(rightKey, ev)}
                    className="cursor-move group/gtext"
                  >
                    <rect
                      x={rightLabelX - (2 * scaleFactor)}
                      y={rightLabelY - (12 * scaleFactor)}
                      width={50 * scaleFactor}
                      height={16 * scaleFactor}
                      fill={isRightSelected ? '#fef3c7' : 'transparent'}
                      stroke={isRightSelected ? '#f59e0b' : 'transparent'}
                      strokeWidth={`${1 * scaleFactor}`}
                      strokeDasharray={isRightSelected ? `${2 * scaleFactor},${2 * scaleFactor}` : undefined}
                      rx={`${3 * scaleFactor}`}
                      className="group-hover/gtext:stroke-amber-400 group-hover/gtext:stroke-[1px] group-hover/gtext:stroke-dashed"
                    />
                    <text
                      x={rightLabelX}
                      y={rightLabelY}
                      textAnchor="start"
                      style={{ fontSize: `${(10 * scaleFactor).toFixed(1)}px` }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {n}
                    </text>
                  </g>
                </>
              )}
            </React.Fragment>
          );
        })}

        {/* Dynamic Grid Intersection Crosshairs (+) */}
        {config.showGridLines && gridInfo.crosshairs.map((ch, cIdx) => {
          const ix = toSvgX(ch.easting);
          const iy = toSvgY(ch.northing);
          const tickLen = 6 * scaleFactor;
          return (
            <g key={`cross_${cIdx}`}>
              <line x1={ix - tickLen} y1={iy} x2={ix + tickLen} y2={iy} stroke="#000" strokeWidth={`${(1.2 * scaleFactor).toFixed(1)}`} />
              <line x1={ix} y1={iy - tickLen} x2={ix} y2={iy + tickLen} stroke="#000" strokeWidth={`${(1.2 * scaleFactor).toFixed(1)}`} />
            </g>
          );
        })}

        {/* Draw Parcel Polygon with Standard Edging */}
        {config.beacons.length >= 3 && (
          <>
            <polygon
              points={polygonPointsSvg}
              fill="#fdf2f8"
              fillOpacity="0.5"
              stroke="#ec4899"
              strokeWidth={`${4 * scaleFactor}`}
              strokeLinejoin="round"
            />
            <polygon
              points={polygonPointsSvg}
              fill="none"
              stroke="#000000"
              strokeWidth={`${(1.2 * scaleFactor).toFixed(1)}`}
              strokeDasharray={`${4 * scaleFactor}, ${3 * scaleFactor}`}
            />
          </>
        )}

        {/* Render Road Reservations (Color-coded overlay, dashed borders, centerline, offset lines, and labels) */}
        {computedRoads.map((geom, rIdx) => {
          const ptsSvg = geom.polygonCoords
            .map((p) => `${toSvgX(p.eastingFt)},${toSvgY(p.northingFt)}`)
            .join(' ');

          const cx1 = toSvgX(geom.centerline.start.eastingFt);
          const cy1 = toSvgY(geom.centerline.start.northingFt);
          const cx2 = toSvgX(geom.centerline.end.eastingFt);
          const cy2 = toSvgY(geom.centerline.end.northingFt);

          const ox1 = toSvgX(geom.offsetLine.start.eastingFt);
          const oy1 = toSvgY(geom.offsetLine.start.northingFt);
          const ox2 = toSvgX(geom.offsetLine.end.eastingFt);
          const oy2 = toSvgY(geom.offsetLine.end.northingFt);

          const midX = (cx1 + cx2) / 2;
          const midY = (cy1 + cy2) / 2;

          // Road angle for text label
          const dx = cx2 - cx1;
          const dy = cy2 - cy1;
          let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
          if (angleDeg > 90) angleDeg -= 180;
          if (angleDeg < -90) angleDeg += 180;

          const preset = ROAD_PRESETS[geom.road.type] || ROAD_PRESETS.custom;
          const strokeColor = geom.road.color || preset.strokeColor;
          const fillColor = geom.road.fillColor || preset.fillColor;
          const crossSize = 3 * scaleFactor;

          return (
            <g key={geom.road.id || `road_${rIdx}`} className="cadastral-road-reservation">
              {/* Road Polygon Fill */}
              <polygon
                points={ptsSvg}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={`${(1.4 * scaleFactor).toFixed(1)}`}
                strokeDasharray={`${5 * scaleFactor}, ${3 * scaleFactor}`}
                strokeLinejoin="round"
              />

              {/* Parallel Offset Boundary Line (Solid outer edge of road) */}
              <line
                x1={ox1}
                y1={oy1}
                x2={ox2}
                y2={oy2}
                stroke={strokeColor}
                strokeWidth={`${(1.6 * scaleFactor).toFixed(1)}`}
              />

              {/* Centerline */}
              <line
                x1={cx1}
                y1={cy1}
                x2={cx2}
                y2={cy2}
                stroke={strokeColor}
                strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                strokeDasharray={`${6 * scaleFactor}, ${4 * scaleFactor}`}
                opacity="0.75"
              />

              {/* Corner cross markers (+) at offset vertices */}
              <line
                x1={ox1 - crossSize}
                y1={oy1}
                x2={ox1 + crossSize}
                y2={oy1}
                stroke={strokeColor}
                strokeWidth={`${(1.2 * scaleFactor).toFixed(1)}`}
              />
              <line
                x1={ox1}
                y1={oy1 - crossSize}
                x2={ox1}
                y2={oy1 + crossSize}
                stroke={strokeColor}
                strokeWidth={`${(1.2 * scaleFactor).toFixed(1)}`}
              />
              <line
                x1={ox2 - crossSize}
                y1={oy2}
                x2={ox2 + crossSize}
                y2={oy2}
                stroke={strokeColor}
                strokeWidth={`${(1.2 * scaleFactor).toFixed(1)}`}
              />
              <line
                x1={ox2}
                y1={oy2 - crossSize}
                x2={ox2}
                y2={oy2 + crossSize}
                stroke={strokeColor}
                strokeWidth={`${(1.2 * scaleFactor).toFixed(1)}`}
              />

              {/* Road Label Badge */}
              <g transform={`translate(${midX}, ${midY}) rotate(${angleDeg})`}>
                <rect
                  x={-60 * scaleFactor}
                  y={-7 * scaleFactor}
                  width={120 * scaleFactor}
                  height={14 * scaleFactor}
                  rx={3 * scaleFactor}
                  fill="#ffffff"
                  fillOpacity="0.88"
                  stroke={strokeColor}
                  strokeWidth={`${(0.7 * scaleFactor).toFixed(1)}`}
                />
                <text
                  x={0}
                  y={0}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={`${(7.5 * scaleFactor).toFixed(1)}px`}
                  fontWeight="bold"
                  fill={strokeColor}
                  letterSpacing="0.04em"
                  className="select-none font-mono pointer-events-none"
                >
                  {geom.road.name.toUpperCase()} • {geom.widthFt} FT ({geom.side === 'inner' ? 'RES.' : 'ADJ.'})
                </text>
              </g>
            </g>
          );
        })}

        {/* Render Beacons (Circles & Movable / Double-Click Editable Corner Labels) */}
        {config.beacons.map((b, idx) => {
          const bx = toSvgX(b.eastingFt);
          const by = toSvgY(b.northingFt);
          const isEven = idx % 2 === 0;
          const isCurrentlyEditing = editingBeaconId === b.id;
          const isDraggingThis = draggingBeaconId === b.id;
          const offX = (b.offsetX || 0) * scaleFactor;
          const offY = (b.offsetY || 0) * scaleFactor;

          // Default un-offset position
          const baseX = isEven ? bx - (8 * scaleFactor) : bx + (8 * scaleFactor);
          const baseY = by - (6 * scaleFactor);

          // Rendered text position with drag offsets
          const textX = baseX + offX;
          const textY = baseY + offY;

          return (
            <g key={b.id || idx} className="group">
              <circle
                cx={bx}
                cy={by}
                r={`${(4.5 * scaleFactor).toFixed(1)}`}
                fill="#000"
                stroke="#fff"
                strokeWidth={`${(1.5 * scaleFactor).toFixed(1)}`}
                className="cursor-pointer hover:fill-amber-500 transition-colors"
                onClick={(e) => onBeaconClick(b, e)}
              />

              {/* Connecting leader line when label is dragged away from beacon anchor */}
              {(Math.abs(offX) > 10 * scaleFactor || Math.abs(offY) > 10 * scaleFactor) && (
                <line
                  x1={bx}
                  y1={by}
                  x2={textX}
                  y2={textY}
                  stroke="#94a3b8"
                  strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                  strokeDasharray={`${2 * scaleFactor}, ${2 * scaleFactor}`}
                />
              )}

              {isCurrentlyEditing ? (
                <foreignObject
                  x={textX - (isEven ? 132 * scaleFactor : 8 * scaleFactor)}
                  y={textY - (18 * scaleFactor)}
                  width={140 * scaleFactor}
                  height={32 * scaleFactor}
                  className="overflow-visible"
                >
                  <input
                    type="text"
                    autoFocus
                    defaultValue={b.name}
                    onBlur={(e) => onRenameBeacon(b.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') onRenameBeacon(b.id, (e.target as HTMLInputElement).value);
                      if (e.key === 'Escape') setEditingBeaconId(null);
                    }}
                    style={{ fontSize: `${Math.round(10 * scaleFactor)}px` }}
                    className="w-full bg-amber-50 text-neutral-900 border-2 border-amber-500 rounded px-1.5 py-0.5 font-serif font-bold shadow-md outline-none"
                  />
                </foreignObject>
              ) : (
                <g
                  onMouseDown={(e) => onLabelMouseDown(b.id, e)}
                  onTouchStart={(e) => handleBeaconTouchStart(b.id, e)}
                  onTouchMove={(e) => handleBeaconTouchMove(b.id, e)}
                  onTouchEnd={handleBeaconTouchEnd}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    // On desktop/mobile, double-tap toggles move mode
                    setActiveMobileMoveBeaconId((prev) => (prev === b.id ? null : b.id));
                  }}
                  className={`cursor-grab ${isDraggingThis ? 'cursor-grabbing' : ''}`}
                >
                  <rect
                    x={textX - (isEven ? 82 * scaleFactor : 4 * scaleFactor)}
                    y={textY - (12 * scaleFactor)}
                    width={86 * scaleFactor}
                    height={16 * scaleFactor}
                    fill={activeMobileMoveBeaconId === b.id ? '#fef3c7' : 'transparent'}
                    stroke={activeMobileMoveBeaconId === b.id ? '#f59e0b' : 'transparent'}
                    strokeWidth={activeMobileMoveBeaconId === b.id ? `${1.5 * scaleFactor}` : `${1 * scaleFactor}`}
                    strokeDasharray={activeMobileMoveBeaconId === b.id ? `${2 * scaleFactor},${2 * scaleFactor}` : 'none'}
                    rx={`${3 * scaleFactor}`}
                    className="hover:stroke-amber-400 hover:stroke-[1px] hover:stroke-dashed"
                  />
                  <text
                    x={textX}
                    y={textY}
                    textAnchor={isEven ? 'end' : 'start'}
                    style={{ fontSize: `${Math.round(9 * scaleFactor)}px` }}
                    className={`font-mono font-bold tracking-tight select-none pointer-events-none ${
                      activeMobileMoveBeaconId === b.id ? 'fill-amber-900 font-extrabold' : 'fill-black'
                    }`}
                  >
                    {b.name} {activeMobileMoveBeaconId === b.id ? '✥' : ''}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* VISUAL MAGNETIC SNAP INDICATOR OVERLAY */}
        {activeSnap && activeSnapSettings.enabled && (
          <g className="snap-indicator pointer-events-none select-none">
            {activeSnap.type === 'grid_intersection' && (
              <g>
                <circle
                  cx={activeSnap.svgX}
                  cy={activeSnap.svgY}
                  r="10"
                  fill="#f59e0b"
                  fillOpacity="0.25"
                  stroke="#d97706"
                  strokeWidth="2"
                  strokeDasharray="3,2"
                />
                <circle
                  cx={activeSnap.svgX}
                  cy={activeSnap.svgY}
                  r="3.5"
                  fill="#b45309"
                />
                <path
                  d={`M ${activeSnap.svgX - 14} ${activeSnap.svgY} L ${activeSnap.svgX + 14} ${activeSnap.svgY} M ${activeSnap.svgX} ${activeSnap.svgY - 14} L ${activeSnap.svgX} ${activeSnap.svgY + 14}`}
                  stroke="#b45309"
                  strokeWidth="1.2"
                />
              </g>
            )}

            {activeSnap.type === 'corner' && (
              <g>
                <circle
                  cx={activeSnap.svgX}
                  cy={activeSnap.svgY}
                  r="11"
                  fill="#06b6d4"
                  fillOpacity="0.3"
                  stroke="#0891b2"
                  strokeWidth="2.2"
                />
                <circle
                  cx={activeSnap.svgX}
                  cy={activeSnap.svgY}
                  r="4"
                  fill="#0e7490"
                />
              </g>
            )}

            {activeSnap.type === 'midpoint' && (
              <g>
                <polygon
                  points={`${activeSnap.svgX},${activeSnap.svgY - 9} ${activeSnap.svgX + 8},${activeSnap.svgY + 7} ${activeSnap.svgX - 8},${activeSnap.svgY + 7}`}
                  fill="#10b981"
                  fillOpacity="0.35"
                  stroke="#059669"
                  strokeWidth="2"
                />
                <circle
                  cx={activeSnap.svgX}
                  cy={activeSnap.svgY}
                  r="3"
                  fill="#047857"
                />
              </g>
            )}

            {activeSnap.type === 'grid_line' && (
              <g>
                <circle
                  cx={activeSnap.svgX}
                  cy={activeSnap.svgY}
                  r="7"
                  fill="#38bdf8"
                  fillOpacity="0.3"
                  stroke="#0284c7"
                  strokeWidth="1.8"
                />
              </g>
            )}

            {/* Snap floating badge */}
            <g transform={`translate(${Math.min(activeSnap.svgX + 12, mapBoxWidth - 170)}, ${Math.max(activeSnap.svgY - 18, 16)})`}>
              <rect
                x="0"
                y="0"
                width={Math.max(140, activeSnap.label.length * 6 + 24)}
                height="22"
                rx="5"
                fill="#020617"
                fillOpacity="0.95"
                stroke={activeSnap.type === 'grid_intersection' ? '#f59e0b' : activeSnap.type === 'corner' ? '#06b6d4' : '#10b981'}
                strokeWidth="1.2"
                className="drop-shadow-lg"
              />
              <text
                x="8"
                y="15"
                className="text-[9px] font-mono font-bold"
                fill={activeSnap.type === 'grid_intersection' ? '#fbbf24' : activeSnap.type === 'corner' ? '#67e8f9' : '#6ee7b7'}
              >
                {activeSnap.type === 'grid_intersection' ? '⌖ Grid ' : activeSnap.type === 'corner' ? '● Node ' : '▲ Mid '}
                {activeSnap.label}
              </text>
            </g>
          </g>
        )}

        {/* INQUIRY TOOL OVERLAY: Clicked Points, Measurement Lines & Rubber-banding */}
        {clickedInquiryPoints.length > 0 && (
          <g className="inquiry-overlay pointer-events-none">
            {/* Draw connecting lines for measurement / area */}
            {clickedInquiryPoints.length >= 2 && (
              <polyline
                points={clickedInquiryPoints.map((p) => `${p.svgX},${p.svgY}`).join(' ')}
                fill={inquiryMode === 'area' || inquiryMode === 'volume' ? '#10b98125' : 'none'}
                stroke={inquiryMode === 'distance' ? '#f59e0b' : inquiryMode === 'area' ? '#10b981' : inquiryMode === 'volume' ? '#a855f7' : '#06b6d4'}
                strokeWidth="2"
                strokeDasharray="4, 3"
              />
            )}

            {/* Render markers on clicked points */}
            {clickedInquiryPoints.map((p, pIdx) => (
              <g key={`inquiry_pt_${pIdx}`}>
                <circle
                  cx={p.svgX}
                  cy={p.svgY}
                  r="6"
                  fill={inquiryMode === 'distance' ? '#f59e0b' : inquiryMode === 'area' ? '#10b981' : inquiryMode === 'volume' ? '#a855f7' : '#06b6d4'}
                  stroke="#fff"
                  strokeWidth="2"
                />
                <circle
                  cx={p.svgX}
                  cy={p.svgY}
                  r="2"
                  fill="#000"
                />
                <rect
                  x={p.svgX + 8}
                  y={p.svgY - 16}
                  width={p.label.length * 6 + 10}
                  height="14"
                  rx="3"
                  fill="#0f172a"
                  fillOpacity="0.9"
                  stroke="#38bdf8"
                  strokeWidth="0.8"
                />
                <text
                  x={p.svgX + 13}
                  y={p.svgY - 6}
                  className="text-[8px] font-mono font-bold"
                  fill="#38bdf8"
                >
                  {p.label}
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>

      {/* Standard Cadastral True North Arrow & Reference Meridian Indicator (Movable) */}
      <div
        style={
          config.northArrowPosition
            ? {
                position: 'absolute',
                left: `${config.northArrowPosition.x}px`,
                top: `${config.northArrowPosition.y}px`,
              }
            : {
                position: 'absolute',
                top: `${Math.round(135 * scaleFactor)}px`, // Default: positioned cleanly at the left beside the grid line without table collision
                left: `${Math.round(16 * scaleFactor)}px`,
              }
        }
        className="flex flex-col items-center z-30 select-none group"
      >
        <div
          onMouseDown={onNorthArrowMouseDown}
          className="flex flex-col items-center cursor-move p-1 rounded hover:bg-slate-200/60 active:cursor-grabbing transition-colors"
          title="Click and drag to lift and position North Arrow anywhere on the cadastral plan"
        >
          <svg
            width={`${Math.round(28 * scaleFactor)}`}
            height={`${Math.round(50 * scaleFactor)}`}
            viewBox="0 0 28 50"
            className="overflow-visible pointer-events-none drop-shadow-sm"
          >
            {/* Traditional Lands Commission Star/Fletched North Arrow */}
            <path d="M 14 2 L 20 38 L 14 30 L 8 38 Z" fill="#000000" stroke="#000000" strokeWidth="1" />
            <path d="M 14 2 L 14 30 L 8 38 Z" fill="#ffffff" stroke="#000000" strokeWidth="0.8" />
            <line x1="14" y1="30" x2="14" y2="46" stroke="#000000" strokeWidth="1.5" />
          </svg>
          <span
            style={{ fontSize: `${Math.round(14 * scaleFactor)}px` }}
            className="font-serif font-black -mt-1 pointer-events-none"
          >
            N
          </span>
        </div>
        <div
          style={{
            fontSize: `${(7.5 * scaleFactor).toFixed(1)}px`,
            maxWidth: `${Math.round(95 * scaleFactor)}px`,
          }}
          className="italic font-serif leading-tight mt-0.5 text-center whitespace-pre-line text-neutral-800"
        >
          <InlineText
            value={config.referenceMeridian}
            onChange={(val) => onUpdateConfig({ referenceMeridian: val })}
            multiline
            isEditingGlobal={showEditHints}
          />
        </div>
      </div>
    </div>
  );
};
