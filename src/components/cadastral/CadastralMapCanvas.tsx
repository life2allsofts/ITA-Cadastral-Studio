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
  getPaperDimensions,
  computeAllRoadGeometries,
  ROAD_PRESETS,
  computeInwardOffsetPolygon,
  computeTrimmedSegments1D,
  DEFAULT_GRID_TEXT_HEIGHT,
  DEFAULT_CORNER_TEXT_HEIGHT,
} from '../../utils/cadastralPlan';
import { InquiryMode, InquiryPoint } from './inquiryTypes';
import { InlineText, SITE_PLAN_FONT_TYPES } from './InlineText';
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
  inquiryMode?: InquiryMode;
  clickedInquiryPoints?: InquiryPoint[];
  onCanvasClick?: (e: React.MouseEvent<SVGSVGElement>, snapTarget?: SnapTarget | null) => void;
  onBeaconClick?: (beacon: BeaconEntry, e: React.MouseEvent) => void;
  snapSettings?: SnapSettings;
  onUpdateSnapSettings?: (updated: Partial<SnapSettings>) => void;
  sheetFrameBounds?: { widthPx: number; heightPx: number };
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
  inquiryMode = 'none',
  clickedInquiryPoints = [],
  onCanvasClick,
  onBeaconClick,
  snapSettings: propSnapSettings,
  onUpdateSnapSettings,
  sheetFrameBounds,
}) => {
  const svgMapRef = useRef<SVGSVGElement>(null);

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

  // Double-Click Text Height & Font Adjustment State (v3.3.3)
  const [textHeightModal, setTextHeightModal] = useState<{
    type: 'grid' | 'corner';
    title: string;
    currentValue: number;
    beaconId?: string;
    beaconName?: string;
  } | null>(null);
  const [tempTextHeight, setTempTextHeight] = useState<number>(20);
  const [tempBeaconName, setTempBeaconName] = useState<string>('');
  const [tempFontFamily, setTempFontFamily] = useState<string>(SITE_PLAN_FONT_TYPES[2].value);

  const handleOpenGridTextModal = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const curVal = config.gridTextHeight ?? DEFAULT_GRID_TEXT_HEIGHT;
    setTempTextHeight(curVal);
    setTempFontFamily(config.gridFontFamily || SITE_PLAN_FONT_TYPES[2].value);
    setTextHeightModal({
      type: 'grid',
      title: 'Grid Coordinate Text Settings',
      currentValue: curVal,
    });
  }, [config.gridTextHeight, config.gridFontFamily]);

  const handleOpenCornerTextModal = useCallback((beacon: BeaconEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const curVal = config.cornerTextHeight ?? DEFAULT_CORNER_TEXT_HEIGHT;
    setTempTextHeight(curVal);
    setTempBeaconName(beacon.name);
    setTempFontFamily(config.cornerFontFamily || SITE_PLAN_FONT_TYPES[2].value);
    setTextHeightModal({
      type: 'corner',
      title: 'Plot Corner Label Settings',
      currentValue: curVal,
      beaconId: beacon.id,
      beaconName: beacon.name,
    });
  }, [config.cornerTextHeight, config.cornerFontFamily]);

  const handleSaveTextHeight = useCallback(() => {
    if (!textHeightModal) return;
    if (textHeightModal.type === 'grid') {
      onUpdateConfig({ gridTextHeight: tempTextHeight, gridFontFamily: tempFontFamily });
    } else if (textHeightModal.type === 'corner') {
      onUpdateConfig({ cornerTextHeight: tempTextHeight, cornerFontFamily: tempFontFamily });
      if (textHeightModal.beaconId && tempBeaconName && tempBeaconName !== textHeightModal.beaconName) {
        onRenameBeacon(textHeightModal.beaconId, tempBeaconName);
      }
    }
    setTextHeightModal(null);
  }, [textHeightModal, tempTextHeight, tempBeaconName, tempFontFamily, onUpdateConfig, onRenameBeacon]);

  // Dynamic canvas bounds based on paper format (A4 to A0)
  const { mapBoxWidth, mapBoxHeight, scaleFactor } = useMemo(
    () => getMapBoxDimensionsForPaper(config.paperSize),
    [config.paperSize]
  );

  // Dynamic font sizes based on configured text heights (v3.3.3: Grid text = 20 by default, Corner labels = 10 by default)
  const gridTextH = config.gridTextHeight !== undefined && config.gridTextHeight > 0
    ? config.gridTextHeight
    : DEFAULT_GRID_TEXT_HEIGHT;
  const cornerTextH = config.cornerTextHeight !== undefined && config.cornerTextHeight > 0
    ? config.cornerTextHeight
    : DEFAULT_CORNER_TEXT_HEIGHT;

  const gridFontSize = Math.max(6, Math.round(10 * scaleFactor * (gridTextH / 20)));
  const cornerFontSize = Math.max(6, Math.round(9 * scaleFactor * (cornerTextH / 10)));

  const layoutShiftX = config.layoutShiftX || 0;
  const layoutShiftY = config.layoutShiftY || 0;

  const gridInfo = useMemo(() => getGridLinesForPaperSize(config), [
    config.paperSize,
    config.eastingMin,
    config.eastingMax,
    config.northingMin,
    config.northingMax,
    config.gridInterval,
    config.beacons,
    config.truncated500FtMode,
    config.controlPoint,
    config.closurePoint,
    config.tieLines,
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

  // Raw Beacon SVG coordinates
  const rawBeaconSvgPoints = useMemo(() => {
    return config.beacons.map((b) => ({
      x: toSvgX(b.eastingFt),
      y: toSvgY(b.northingFt),
    }));
  }, [config.beacons, toSvgX, toSvgY]);

  // Polygon Path for parcel boundary
  const polygonPointsSvg = useMemo(() => {
    return rawBeaconSvgPoints.map((p) => `${p.x},${p.y}`).join(' ');
  }, [rawBeaconSvgPoints]);

  // Statutory Inset Edge Line (small offset into plot, making it look edged pink/red)
  const inwardEdgePointsSvg = useMemo(() => {
    if (config.beacons.length < 3 || config.showBoundaryEdge === false) return '';
    const offsetDist = (config.boundaryEdgeOffset ?? 3.5) * scaleFactor;
    const offsetPoints = computeInwardOffsetPolygon(rawBeaconSvgPoints, offsetDist);
    return offsetPoints.map((p) => `${p.x},${p.y}`).join(' ');
  }, [config.beacons.length, config.showBoundaryEdge, config.boundaryEdgeOffset, rawBeaconSvgPoints, scaleFactor]);

  // Centroid of parcel in SVG coordinates for outward label positioning
  const plotCentroidSvg = useMemo(() => {
    if (rawBeaconSvgPoints.length === 0) return { x: 0, y: 0 };
    const sumX = rawBeaconSvgPoints.reduce((acc, p) => acc + p.x, 0);
    const sumY = rawBeaconSvgPoints.reduce((acc, p) => acc + p.y, 0);
    return {
      x: sumX / rawBeaconSvgPoints.length,
      y: sumY / rawBeaconSvgPoints.length,
    };
  }, [rawBeaconSvgPoints]);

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
    onCanvasClick?.(e, activeSnap);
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
  const gridStyle = config.gridLineStyle || 'border_trimmed';

  // Inner sheet borders in SVG coordinates (Header bottom, Footer top, Left/Right sheet border)
  const paperDim = useMemo(() => getPaperDimensions(config.paperSize), [config.paperSize]);
  const sheetPadPx = Math.round(24 * scaleFactor);
  const sheetBorderPx = Math.max(2, Math.round(2.5 * scaleFactor));
  const fallbackFrameW = paperDim.previewWidthPx - 2 * sheetPadPx - 2 * sheetBorderPx;
  const fallbackFrameH = Math.max(
    mapBoxHeight + 60 * scaleFactor,
    paperDim.previewHeightPx - 2 * sheetPadPx - Math.round(310 * scaleFactor)
  );
  const effFrameW = sheetFrameBounds?.widthPx && sheetFrameBounds.widthPx > 0 ? sheetFrameBounds.widthPx : fallbackFrameW;
  const effFrameH = sheetFrameBounds?.heightPx && sheetFrameBounds.heightPx > 0 ? sheetFrameBounds.heightPx : fallbackFrameH;

  const borderLeftX = Math.min(gridLeft - 14 * scaleFactor, -(effFrameW - mapBoxWidth) / 2);
  const borderRightX = Math.max(gridRight + 14 * scaleFactor, mapBoxWidth + (effFrameW - mapBoxWidth) / 2);
  const borderTopY = Math.min(gridTop - 14 * scaleFactor, -(effFrameH - mapBoxHeight) / 2);
  const borderBottomY = Math.max(gridBottom + 14 * scaleFactor, mapBoxHeight + (effFrameH - mapBoxHeight) / 2);

  return (
    <div className="relative w-full h-full overflow-visible flex items-center justify-center">
      {/* SVG Map Rendering with Exact Intersecting Grid Lines & Crosshairs */}
      <svg
        id="cadastral-map-svg"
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
        {/* Grid Outer Neatlines (Interactive drag target; transparent stroke in border_trimmed mode when grid lines form the box) */}
        <rect
          x={gridLeft}
          y={gridTop}
          width={gridInnerWidth}
          height={gridInnerHeight}
          fill="none"
          stroke={gridStyle === 'border_trimmed' && config.showGridLines ? 'transparent' : '#000000'}
          strokeWidth={`${(1.5 * scaleFactor).toFixed(1)}`}
          className="cursor-grab active:cursor-grabbing hover:stroke-amber-600 transition-colors"
          onMouseDown={onLayoutMouseDown}
        />

        {/* Dynamic Vertical Grid Lines (Eastings) & Value Labels */}
        {gridInfo.eastings.map((e) => {
          const x = toSvgX(e);
          const topKey = `e_top_${e}`;
          const botKey = `e_bot_${e}`;
          const topOffset = config.gridTextOffsets?.[topKey] || { x: 0, y: 0 };
          const botOffset = config.gridTextOffsets?.[botKey] || { x: 0, y: 0 };
          const labelStr = gridStyle === 'border_trimmed' ? `${e} E` : `${e}`;
          const labelBoxW = Math.max(56 * scaleFactor, labelStr.length * gridFontSize * 0.65 + 10 * scaleFactor);
          const labelBoxH = Math.max(16 * scaleFactor, gridFontSize + 6 * scaleFactor);

          const defaultTopY = gridStyle === 'border_trimmed'
            ? Math.min(gridTop - 14 * scaleFactor, (borderTopY + gridTop) / 2 + gridFontSize * 0.35)
            : gridTop - (18 * scaleFactor);
          const defaultBotY = gridStyle === 'border_trimmed'
            ? Math.max(gridBottom + 20 * scaleFactor, (gridBottom + borderBottomY) / 2 + gridFontSize * 0.35)
            : gridBottom + (26 * scaleFactor);

          const topLabelX = x + topOffset.x * scaleFactor;
          const topLabelY = defaultTopY + topOffset.y * scaleFactor;

          const botLabelX = x + botOffset.x * scaleFactor;
          const botLabelY = defaultBotY + botOffset.y * scaleFactor;

          let lineY1 = gridStyle === 'border_trimmed'
            ? borderTopY
            : gridTop - (14 * scaleFactor) - (lineExtensionExtra * scaleFactor);
          let lineY2 = gridStyle === 'border_trimmed'
            ? borderBottomY
            : gridBottom + (14 * scaleFactor) + (lineExtensionExtra * scaleFactor);

          if (gridStyle === 'edge_ticks' && extendLines) {
            if (topOffset.y < 0) {
              lineY1 = Math.min(lineY1, topLabelY + (4 * scaleFactor));
            }
            if (botOffset.y > 0) {
              lineY2 = Math.max(lineY2, botLabelY - (14 * scaleFactor));
            }
          }

          const vertGaps: Array<[number, number]> = [];
          if (gridStyle === 'border_trimmed' && config.showGridValues) {
            const topCenterY = topLabelY - gridFontSize * 0.35;
            const botCenterY = botLabelY - gridFontSize * 0.35;
            if (Math.abs(topLabelX - x) < labelBoxW * 0.55) {
              vertGaps.push([topCenterY - labelBoxH * 0.52, topCenterY + labelBoxH * 0.52]);
            }
            if (Math.abs(botLabelX - x) < labelBoxW * 0.55) {
              vertGaps.push([botCenterY - labelBoxH * 0.52, botCenterY + labelBoxH * 0.52]);
            }
          }
          const eSegments = gridStyle === 'border_trimmed'
            ? computeTrimmedSegments1D(lineY1, lineY2, vertGaps)
            : [[lineY1, lineY2] as [number, number]];

          const isTopSelected = selectedRef === topKey;
          const isBotSelected = selectedRef === botKey;

          return (
            <React.Fragment key={`e_line_${e}`}>
              {config.showGridLines && eSegments.map(([sy1, sy2], sIdx) => (
                <line
                  key={`e_seg_${e}_${sIdx}`}
                  x1={x}
                  y1={sy1}
                  x2={x}
                  y2={sy2}
                  stroke="#000000"
                  strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                />
              ))}

              {config.showGridValues && (
                <>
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

                  {/* Top Grid Label */}
                  <g
                    data-testid={`grid-label-top-${topKey}`}
                    onMouseDown={(ev) => handleGridTextMouseDown(topKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(topKey, ev)}
                    onDoubleClick={handleOpenGridTextModal}
                    className="cursor-move group/gtext"
                  >
                    <title>Click and drag to move • Double-click to adjust text height (v3.3.3)</title>
                    <rect
                      x={topLabelX - labelBoxW / 2}
                      y={topLabelY - labelBoxH * 0.72}
                      width={labelBoxW}
                      height={labelBoxH}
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
                      style={{
                        fontSize: `${gridFontSize}px`,
                        ...(config.gridFontFamily ? { fontFamily: config.gridFontFamily } : {}),
                      }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {labelStr}
                    </text>
                  </g>

                  {/* Bottom Grid Label */}
                  <g
                    onMouseDown={(ev) => handleGridTextMouseDown(botKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(botKey, ev)}
                    onDoubleClick={handleOpenGridTextModal}
                    className="cursor-move group/gtext"
                  >
                    <title>Click and drag to move • Double-click to adjust text height (v3.3.3)</title>
                    <rect
                      x={botLabelX - labelBoxW / 2}
                      y={botLabelY - labelBoxH * 0.72}
                      width={labelBoxW}
                      height={labelBoxH}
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
                      style={{
                        fontSize: `${gridFontSize}px`,
                        ...(config.gridFontFamily ? { fontFamily: config.gridFontFamily } : {}),
                      }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {labelStr}
                    </text>
                  </g>
                </>
              )}
            </React.Fragment>
          );
        })}

        {/* Truncated 500 ft / Index Vertical Grid Lines (Eastings — NEVER cross the plot) */}
        {(gridInfo.truncatedEastings || []).map((te) => {
          const e = te.value;
          const x = toSvgX(e);
          const topKey = `e_top_${e}`;
          const botKey = `e_bot_${e}`;
          const topOffset = config.gridTextOffsets?.[topKey] || { x: 0, y: 0 };
          const botOffset = config.gridTextOffsets?.[botKey] || { x: 0, y: 0 };
          const labelStr = gridStyle === 'border_trimmed' ? `${e} E` : `${e}`;
          const labelBoxW = Math.max(56 * scaleFactor, labelStr.length * gridFontSize * 0.65 + 10 * scaleFactor);
          const labelBoxH = Math.max(16 * scaleFactor, gridFontSize + 6 * scaleFactor);

          const defaultTopY = gridStyle === 'border_trimmed'
            ? Math.min(gridTop - 14 * scaleFactor, (borderTopY + gridTop) / 2 + gridFontSize * 0.35)
            : gridTop - (18 * scaleFactor);
          const defaultBotY = gridStyle === 'border_trimmed'
            ? Math.max(gridBottom + 20 * scaleFactor, (gridBottom + borderBottomY) / 2 + gridFontSize * 0.35)
            : gridBottom + (26 * scaleFactor);

          const topLabelX = x + topOffset.x * scaleFactor;
          const topLabelY = defaultTopY + topOffset.y * scaleFactor;
          const botLabelX = x + botOffset.x * scaleFactor;
          const botLabelY = defaultBotY + botOffset.y * scaleFactor;

          const topOuterY = gridStyle === 'border_trimmed'
            ? borderTopY
            : gridTop - (14 * scaleFactor) - (lineExtensionExtra * scaleFactor);
          const topStubEndY = toSvgY(gridInfo.gridNorthingMax - te.maxSideStubFt);

          const botStubStartY = toSvgY(gridInfo.gridNorthingMin + te.minSideStubFt);
          const botOuterY = gridStyle === 'border_trimmed'
            ? borderBottomY
            : gridBottom + (14 * scaleFactor) + (lineExtensionExtra * scaleFactor);

          const topGaps: Array<[number, number]> = [];
          const botGaps: Array<[number, number]> = [];
          if (gridStyle === 'border_trimmed' && config.showGridValues) {
            const topCenterY = topLabelY - gridFontSize * 0.35;
            const botCenterY = botLabelY - gridFontSize * 0.35;
            if (Math.abs(topLabelX - x) < labelBoxW * 0.55) {
              topGaps.push([topCenterY - labelBoxH * 0.52, topCenterY + labelBoxH * 0.52]);
            }
            if (Math.abs(botLabelX - x) < labelBoxW * 0.55) {
              botGaps.push([botCenterY - labelBoxH * 0.52, botCenterY + labelBoxH * 0.52]);
            }
          }

          const topSegs = gridStyle === 'border_trimmed'
            ? computeTrimmedSegments1D(topOuterY, topStubEndY, topGaps)
            : [[topOuterY, topStubEndY] as [number, number]];
          const botSegs = gridStyle === 'border_trimmed'
            ? computeTrimmedSegments1D(botStubStartY, botOuterY, botGaps)
            : [[botStubStartY, botOuterY] as [number, number]];

          const isTopSelected = selectedRef === topKey;
          const isBotSelected = selectedRef === botKey;

          return (
            <React.Fragment key={`te_line_${e}`}>
              {config.showGridLines && (
                <g data-truncated-grid="true" data-testid={`truncated-grid-e-${e}`}>
                  {topSegs.map(([sy1, sy2], sIdx) => (
                    <line
                      key={`te_top_${e}_${sIdx}`}
                      x1={x}
                      y1={sy1}
                      x2={x}
                      y2={sy2}
                      stroke="#000000"
                      strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                    />
                  ))}
                  {botSegs.map(([sy1, sy2], sIdx) => (
                    <line
                      key={`te_bot_${e}_${sIdx}`}
                      x1={x}
                      y1={sy1}
                      x2={x}
                      y2={sy2}
                      stroke="#000000"
                      strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                    />
                  ))}
                </g>
              )}

              {config.showGridValues && (
                <>
                  <g
                    data-testid={`grid-label-top-${topKey}`}
                    onMouseDown={(ev) => handleGridTextMouseDown(topKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(topKey, ev)}
                    onDoubleClick={handleOpenGridTextModal}
                    className="cursor-move group/gtext"
                  >
                    <rect
                      x={topLabelX - labelBoxW / 2}
                      y={topLabelY - labelBoxH * 0.72}
                      width={labelBoxW}
                      height={labelBoxH}
                      fill={isTopSelected ? '#fef3c7' : 'transparent'}
                      stroke={isTopSelected ? '#f59e0b' : 'transparent'}
                      strokeWidth={`${1 * scaleFactor}`}
                      rx={`${3 * scaleFactor}`}
                    />
                    <text
                      x={topLabelX}
                      y={topLabelY}
                      textAnchor="middle"
                      style={{
                        fontSize: `${gridFontSize}px`,
                        ...(config.gridFontFamily ? { fontFamily: config.gridFontFamily } : {}),
                      }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {labelStr}
                    </text>
                  </g>

                  <g
                    onMouseDown={(ev) => handleGridTextMouseDown(botKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(botKey, ev)}
                    onDoubleClick={handleOpenGridTextModal}
                    className="cursor-move group/gtext"
                  >
                    <rect
                      x={botLabelX - labelBoxW / 2}
                      y={botLabelY - labelBoxH * 0.72}
                      width={labelBoxW}
                      height={labelBoxH}
                      fill={isBotSelected ? '#fef3c7' : 'transparent'}
                      stroke={isBotSelected ? '#f59e0b' : 'transparent'}
                      strokeWidth={`${1 * scaleFactor}`}
                      rx={`${3 * scaleFactor}`}
                    />
                    <text
                      x={botLabelX}
                      y={botLabelY}
                      textAnchor="middle"
                      style={{
                        fontSize: `${gridFontSize}px`,
                        ...(config.gridFontFamily ? { fontFamily: config.gridFontFamily } : {}),
                      }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {labelStr}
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
          const labelStr = gridStyle === 'border_trimmed' ? `${n} N` : `${n}`;
          const labelBoxW = Math.max(54 * scaleFactor, labelStr.length * gridFontSize * 0.65 + 10 * scaleFactor);
          const labelBoxH = Math.max(16 * scaleFactor, gridFontSize + 6 * scaleFactor);

          const defaultLeftX = gridStyle === 'border_trimmed'
            ? gridLeft - Math.min(34 * scaleFactor, Math.max(18 * scaleFactor, (gridLeft - borderLeftX) * 0.42))
            : gridLeft - (18 * scaleFactor);
          const defaultRightX = gridStyle === 'border_trimmed'
            ? gridRight + Math.min(34 * scaleFactor, Math.max(18 * scaleFactor, (borderRightX - gridRight) * 0.42))
            : gridRight + (18 * scaleFactor);

          const leftLabelX = defaultLeftX + leftOffset.x * scaleFactor;
          const leftLabelY = y + (gridStyle === 'border_trimmed' ? 3.5 * scaleFactor : 4 * scaleFactor) + leftOffset.y * scaleFactor;

          const rightLabelX = defaultRightX + rightOffset.x * scaleFactor;
          const rightLabelY = y + (gridStyle === 'border_trimmed' ? 3.5 * scaleFactor : 4 * scaleFactor) + rightOffset.y * scaleFactor;

          let lineX1 = gridStyle === 'border_trimmed'
            ? borderLeftX
            : gridLeft - (14 * scaleFactor) - (lineExtensionExtra * scaleFactor);
          let lineX2 = gridStyle === 'border_trimmed'
            ? borderRightX
            : gridRight + (14 * scaleFactor) + (lineExtensionExtra * scaleFactor);

          if (gridStyle === 'edge_ticks' && extendLines) {
            if (leftOffset.x < 0) {
              lineX1 = Math.min(lineX1, leftLabelX + (6 * scaleFactor));
            }
            if (rightOffset.x > 0) {
              lineX2 = Math.max(lineX2, rightLabelX - (6 * scaleFactor));
            }
          }

          const horizGaps: Array<[number, number]> = [];
          if (gridStyle === 'border_trimmed' && config.showGridValues) {
            if (Math.abs((leftLabelY - 3.5 * scaleFactor) - y) < labelBoxH * 0.65) {
              horizGaps.push([leftLabelX - labelBoxW * 0.52, leftLabelX + labelBoxW * 0.52]);
            }
            if (Math.abs((rightLabelY - 3.5 * scaleFactor) - y) < labelBoxH * 0.65) {
              horizGaps.push([rightLabelX - labelBoxW * 0.52, rightLabelX + labelBoxW * 0.52]);
            }
          }
          const nSegments = gridStyle === 'border_trimmed'
            ? computeTrimmedSegments1D(lineX1, lineX2, horizGaps)
            : [[lineX1, lineX2] as [number, number]];

          const isLeftSelected = selectedRef === leftKey;
          const isRightSelected = selectedRef === rightKey;

          return (
            <React.Fragment key={`n_line_${n}`}>
              {config.showGridLines && nSegments.map(([sx1, sx2], sIdx) => (
                <line
                  key={`n_seg_${n}_${sIdx}`}
                  x1={sx1}
                  y1={y}
                  x2={sx2}
                  y2={y}
                  stroke="#000000"
                  strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                />
              ))}

              {config.showGridValues && (
                <>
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

                  {/* Left Grid Label */}
                  <g
                    onMouseDown={(ev) => handleGridTextMouseDown(leftKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(leftKey, ev)}
                    onDoubleClick={handleOpenGridTextModal}
                    className="cursor-move group/gtext"
                  >
                    <title>Click and drag to move • Double-click to adjust text height (v3.3.3)</title>
                    <rect
                      x={gridStyle === 'border_trimmed' ? leftLabelX - labelBoxW / 2 : leftLabelX - 48 * scaleFactor}
                      y={leftLabelY - labelBoxH * 0.72}
                      width={gridStyle === 'border_trimmed' ? labelBoxW : 50 * scaleFactor}
                      height={labelBoxH}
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
                      textAnchor={gridStyle === 'border_trimmed' ? 'middle' : 'end'}
                      style={{
                        fontSize: `${gridFontSize}px`,
                        ...(config.gridFontFamily ? { fontFamily: config.gridFontFamily } : {}),
                      }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {labelStr}
                    </text>
                  </g>

                  {/* Right Grid Label */}
                  <g
                    onMouseDown={(ev) => handleGridTextMouseDown(rightKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(rightKey, ev)}
                    onDoubleClick={handleOpenGridTextModal}
                    className="cursor-move group/gtext"
                  >
                    <title>Click and drag to move • Double-click to adjust text height (v3.3.3)</title>
                    <rect
                      x={gridStyle === 'border_trimmed' ? rightLabelX - labelBoxW / 2 : rightLabelX - 2 * scaleFactor}
                      y={rightLabelY - labelBoxH * 0.72}
                      width={gridStyle === 'border_trimmed' ? labelBoxW : 50 * scaleFactor}
                      height={labelBoxH}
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
                      textAnchor={gridStyle === 'border_trimmed' ? 'middle' : 'start'}
                      style={{
                        fontSize: `${gridFontSize}px`,
                        ...(config.gridFontFamily ? { fontFamily: config.gridFontFamily } : {}),
                      }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {labelStr}
                    </text>
                  </g>
                </>
              )}
            </React.Fragment>
          );
        })}

        {/* Truncated 500 ft / Index Horizontal Grid Lines (Northings — NEVER cross the plot) */}
        {(gridInfo.truncatedNorthings || []).map((tn) => {
          const n = tn.value;
          const y = toSvgY(n);
          const leftKey = `n_left_${n}`;
          const rightKey = `n_right_${n}`;
          const leftOffset = config.gridTextOffsets?.[leftKey] || { x: 0, y: 0 };
          const rightOffset = config.gridTextOffsets?.[rightKey] || { x: 0, y: 0 };
          const labelStr = gridStyle === 'border_trimmed' ? `${n} N` : `${n}`;
          const labelBoxW = Math.max(54 * scaleFactor, labelStr.length * gridFontSize * 0.65 + 10 * scaleFactor);
          const labelBoxH = Math.max(16 * scaleFactor, gridFontSize + 6 * scaleFactor);

          const defaultLeftX = gridStyle === 'border_trimmed'
            ? gridLeft - Math.min(34 * scaleFactor, Math.max(18 * scaleFactor, (gridLeft - borderLeftX) * 0.42))
            : gridLeft - (18 * scaleFactor);
          const defaultRightX = gridStyle === 'border_trimmed'
            ? gridRight + Math.min(34 * scaleFactor, Math.max(18 * scaleFactor, (borderRightX - gridRight) * 0.42))
            : gridRight + (18 * scaleFactor);

          const leftLabelX = defaultLeftX + leftOffset.x * scaleFactor;
          const leftLabelY = y + (gridStyle === 'border_trimmed' ? 3.5 * scaleFactor : 4 * scaleFactor) + leftOffset.y * scaleFactor;
          const rightLabelX = defaultRightX + rightOffset.x * scaleFactor;
          const rightLabelY = y + (gridStyle === 'border_trimmed' ? 3.5 * scaleFactor : 4 * scaleFactor) + rightOffset.y * scaleFactor;

          const leftOuterX = gridStyle === 'border_trimmed'
            ? borderLeftX
            : gridLeft - (14 * scaleFactor) - (lineExtensionExtra * scaleFactor);
          const leftStubEndX = toSvgX(gridInfo.gridEastingMin + tn.minSideStubFt);

          const rightStubStartX = toSvgX(gridInfo.gridEastingMax - tn.maxSideStubFt);
          const rightOuterX = gridStyle === 'border_trimmed'
            ? borderRightX
            : gridRight + (14 * scaleFactor) + (lineExtensionExtra * scaleFactor);

          const leftGaps: Array<[number, number]> = [];
          const rightGaps: Array<[number, number]> = [];
          if (gridStyle === 'border_trimmed' && config.showGridValues) {
            if (Math.abs((leftLabelY - 3.5 * scaleFactor) - y) < labelBoxH * 0.65) {
              leftGaps.push([leftLabelX - labelBoxW * 0.52, leftLabelX + labelBoxW * 0.52]);
            }
            if (Math.abs((rightLabelY - 3.5 * scaleFactor) - y) < labelBoxH * 0.65) {
              rightGaps.push([rightLabelX - labelBoxW * 0.52, rightLabelX + labelBoxW * 0.52]);
            }
          }

          const leftSegs = gridStyle === 'border_trimmed'
            ? computeTrimmedSegments1D(leftOuterX, leftStubEndX, leftGaps)
            : [[leftOuterX, leftStubEndX] as [number, number]];
          const rightSegs = gridStyle === 'border_trimmed'
            ? computeTrimmedSegments1D(rightStubStartX, rightOuterX, rightGaps)
            : [[rightStubStartX, rightOuterX] as [number, number]];

          const isLeftSelected = selectedRef === leftKey;
          const isRightSelected = selectedRef === rightKey;

          return (
            <React.Fragment key={`tn_line_${n}`}>
              {config.showGridLines && (
                <g data-truncated-grid="true" data-testid={`truncated-grid-n-${n}`}>
                  {leftSegs.map(([sx1, sx2], sIdx) => (
                    <line
                      key={`tn_left_${n}_${sIdx}`}
                      x1={sx1}
                      y1={y}
                      x2={sx2}
                      y2={y}
                      stroke="#000000"
                      strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                    />
                  ))}
                  {rightSegs.map(([sx1, sx2], sIdx) => (
                    <line
                      key={`tn_right_${n}_${sIdx}`}
                      x1={sx1}
                      y1={y}
                      x2={sx2}
                      y2={y}
                      stroke="#000000"
                      strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                    />
                  ))}
                </g>
              )}

              {config.showGridValues && (
                <>
                  <g
                    onMouseDown={(ev) => handleGridTextMouseDown(leftKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(leftKey, ev)}
                    onDoubleClick={handleOpenGridTextModal}
                    className="cursor-move group/gtext"
                  >
                    <rect
                      x={gridStyle === 'border_trimmed' ? leftLabelX - labelBoxW / 2 : leftLabelX - 48 * scaleFactor}
                      y={leftLabelY - labelBoxH * 0.72}
                      width={gridStyle === 'border_trimmed' ? labelBoxW : 50 * scaleFactor}
                      height={labelBoxH}
                      fill={isLeftSelected ? '#fef3c7' : 'transparent'}
                      stroke={isLeftSelected ? '#f59e0b' : 'transparent'}
                      strokeWidth={`${1 * scaleFactor}`}
                      rx={`${3 * scaleFactor}`}
                    />
                    <text
                      x={leftLabelX}
                      y={leftLabelY}
                      textAnchor={gridStyle === 'border_trimmed' ? 'middle' : 'end'}
                      style={{
                        fontSize: `${gridFontSize}px`,
                        ...(config.gridFontFamily ? { fontFamily: config.gridFontFamily } : {}),
                      }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {labelStr}
                    </text>
                  </g>

                  <g
                    onMouseDown={(ev) => handleGridTextMouseDown(rightKey, ev)}
                    onTouchStart={(ev) => handleGridTextTouchStart(rightKey, ev)}
                    onDoubleClick={handleOpenGridTextModal}
                    className="cursor-move group/gtext"
                  >
                    <rect
                      x={gridStyle === 'border_trimmed' ? rightLabelX - labelBoxW / 2 : rightLabelX - 2 * scaleFactor}
                      y={rightLabelY - labelBoxH * 0.72}
                      width={gridStyle === 'border_trimmed' ? labelBoxW : 50 * scaleFactor}
                      height={labelBoxH}
                      fill={isRightSelected ? '#fef3c7' : 'transparent'}
                      stroke={isRightSelected ? '#f59e0b' : 'transparent'}
                      strokeWidth={`${1 * scaleFactor}`}
                      rx={`${3 * scaleFactor}`}
                    />
                    <text
                      x={rightLabelX}
                      y={rightLabelY}
                      textAnchor={gridStyle === 'border_trimmed' ? 'middle' : 'start'}
                      style={{
                        fontSize: `${gridFontSize}px`,
                        ...(config.gridFontFamily ? { fontFamily: config.gridFontFamily } : {}),
                      }}
                      className="font-mono font-bold select-none pointer-events-none"
                      fill="#000"
                    >
                      {labelStr}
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

        {/* Draw Parcel Polygon with Boundary Line & Inset Edging (v3.2.9) */}
        {config.beacons.length >= 3 && (
          <>
            {/* Interior Fill (optional, default transparent) */}
            {config.fillParcel && (
              <polygon
                points={polygonPointsSvg}
                fill={config.fillColor || '#fdf2f8'}
                fillOpacity={config.fillOpacity !== undefined ? config.fillOpacity : 0.5}
              />
            )}

            {/* Statutory Inset Edge Line (Offset into Plot: Red by default, giving authentic pink/red edged ribbon look) */}
            {inwardEdgePointsSvg && config.showBoundaryEdge !== false && (
              <polygon
                points={inwardEdgePointsSvg}
                fill="none"
                stroke={config.boundaryEdgeColor || config.colorEdge || '#ef4444'}
                strokeWidth={`${(1.8 * scaleFactor).toFixed(1)}`}
                strokeLinejoin="round"
                strokeLinecap="round"
                opacity="0.9"
              />
            )}

            {/* Main Parcel Boundary Line (Connecting Corner to Corner: normal, peg and dot, dashed; Black by default) */}
            {(() => {
              const lineType = config.boundaryLineType || 'normal';
              const lineColor = config.boundaryLineColor || '#000000';
              let strokeDasharray = 'none';
              if (lineType === 'peg_and_dot') {
                // Statutory Cadastral Peg-and-Dot pattern (peg = 8, gap = 2.5, dot = 1.8, gap = 2.5)
                strokeDasharray = `${(7.5 * scaleFactor).toFixed(1)}, ${(2.5 * scaleFactor).toFixed(1)}, ${(1.8 * scaleFactor).toFixed(1)}, ${(2.5 * scaleFactor).toFixed(1)}`;
              } else if (lineType === 'dashed') {
                strokeDasharray = `${(5 * scaleFactor).toFixed(1)}, ${(3 * scaleFactor).toFixed(1)}`;
              }

              return (
                <polygon
                  points={polygonPointsSvg}
                  fill="none"
                  stroke={lineColor}
                  strokeWidth={`${(1.4 * scaleFactor).toFixed(1)}`}
                  strokeDasharray={strokeDasharray}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              );
            })()}
          </>
        )}

        {/* Render Road Reservations (Lands Commission Standard: Line and Space, No color fill, Extended or flush line, Clean urban label only) */}
        {computedRoads.map((geom, rIdx) => {
          // Use extended offset line coordinates (ends at plot if extension is 0, or extends beyond plot)
          const ox1 = toSvgX(geom.offsetLine.extendedStart.eastingFt);
          const oy1 = toSvgY(geom.offsetLine.extendedStart.northingFt);
          const ox2 = toSvgX(geom.offsetLine.extendedEnd.eastingFt);
          const oy2 = toSvgY(geom.offsetLine.extendedEnd.northingFt);

          // Centerline coordinates
          const cx1 = toSvgX(geom.centerline.extendedStart.eastingFt);
          const cy1 = toSvgY(geom.centerline.extendedStart.northingFt);
          const cx2 = toSvgX(geom.centerline.extendedEnd.eastingFt);
          const cy2 = toSvgY(geom.centerline.extendedEnd.northingFt);

          // Label placement in the road corridor between parcel edge and offset line
          const b1x = toSvgX(geom.fromBeacon.eastingFt);
          const b1y = toSvgY(geom.fromBeacon.northingFt);
          const b2x = toSvgX(geom.toBeacon.eastingFt);
          const b2y = toSvgY(geom.toBeacon.northingFt);

          const midParcelX = (b1x + b2x) / 2;
          const midParcelY = (b1y + b2y) / 2;
          const midOffsetX = (toSvgX(geom.offsetLine.start.eastingFt) + toSvgX(geom.offsetLine.end.eastingFt)) / 2;
          const midOffsetY = (toSvgY(geom.offsetLine.start.northingFt) + toSvgY(geom.offsetLine.end.northingFt)) / 2;

          // Exact midpoint in the road corridor space
          const labelX = (midParcelX + midOffsetX) / 2;
          const labelY = (midParcelY + midOffsetY) / 2;

          // Road angle along the corridor for upright readable text
          const dx = b2x - b1x;
          const dy = b2y - b1y;
          let angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
          if (angleDeg > 90) angleDeg -= 180;
          if (angleDeg < -90) angleDeg += 180;

          // Line stroke color (default to crisp statutory black/slate ink)
          const strokeColor = geom.road.color && geom.road.color !== '#f59e0b' ? geom.road.color : '#0f172a';

          return (
            <g key={geom.road.id || `road_${rIdx}`} className="cadastral-road-reservation">
              {/* Parallel Road Line (Line and Space without color fill) */}
              <line
                x1={ox1}
                y1={oy1}
                x2={ox2}
                y2={oy2}
                stroke={strokeColor}
                strokeWidth={`${(1.5 * scaleFactor).toFixed(1)}`}
                strokeLinecap="round"
              />

              {/* Optional Centerline (if toggled on) */}
              {geom.road.showCenterline && (
                <line
                  x1={cx1}
                  y1={cy1}
                  x2={cx2}
                  y2={cy2}
                  stroke="#64748b"
                  strokeWidth={`${(0.8 * scaleFactor).toFixed(1)}`}
                  strokeDasharray={`${6 * scaleFactor}, ${4 * scaleFactor}`}
                  opacity="0.75"
                />
              )}

              {/* Clean Urban Road Name Label (Lands Commission: Only show label if urban road; No label if proposed road) */}
              {geom.effectiveLabel ? (
                <g transform={`translate(${labelX}, ${labelY}) rotate(${angleDeg})`}>
                  <text
                    x={0}
                    y={0}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={`${(8 * scaleFactor).toFixed(1)}px`}
                    fontWeight="bold"
                    fill="#0f172a"
                    letterSpacing="0.08em"
                    paintOrder="stroke"
                    stroke="#ffffff"
                    strokeWidth={`${(2.2 * scaleFactor).toFixed(1)}`}
                    strokeLinejoin="round"
                    className="select-none font-mono pointer-events-none"
                  >
                    {geom.effectiveLabel.toUpperCase()}
                  </text>
                </g>
              ) : null}
            </g>
          );
        })}

        {/* Render Beacons (Circles & Movable / Double-Click Editable Corner Labels: Aligned outward by default) */}
        {config.beacons.map((b, idx) => {
          const bx = toSvgX(b.eastingFt);
          const by = toSvgY(b.northingFt);
          const isCurrentlyEditing = editingBeaconId === b.id;
          const isDraggingThis = draggingBeaconId === b.id;
          const offX = (b.offsetX || 0) * scaleFactor;
          const offY = (b.offsetY || 0) * scaleFactor;

          // Outward-pointing vector from parcel centroid to ensure corner label never enters into the plot
          const dx = bx - plotCentroidSvg.x;
          const dy = by - plotCentroidSvg.y;
          const distFromCentroid = Math.hypot(dx, dy) || 1;
          const dirX = dx / distFromCentroid;
          const dirY = dy / distFromCentroid;

          // Default offset distance = text height (e.g. 10 * scaleFactor)
          const defaultLabelOffset = 10 * scaleFactor;
          const baseX = bx + dirX * defaultLabelOffset;
          const baseY = by + dirY * defaultLabelOffset;

          // Align text outward so text flows away from the plot interior
          const textAnchor: 'start' | 'end' | 'middle' =
            dirX > 0.25 ? 'start' : dirX < -0.25 ? 'end' : 'middle';
          const dominantBaseline: 'hanging' | 'alphabetic' | 'central' =
            dirY > 0.25 ? 'hanging' : dirY < -0.25 ? 'alphabetic' : 'central';

          // Rendered text position with drag offsets
          const textX = baseX + offX;
          const textY = baseY + offY;

          // Hit box / rect dimensions
          const boxWidth = 92 * scaleFactor;
          const boxHeight = 18 * scaleFactor;
          const rectX =
            textAnchor === 'start'
              ? textX - 4 * scaleFactor
              : textAnchor === 'end'
              ? textX - boxWidth + 4 * scaleFactor
              : textX - boxWidth / 2;
          const rectY =
            dominantBaseline === 'hanging'
              ? textY - 3 * scaleFactor
              : dominantBaseline === 'alphabetic'
              ? textY - boxHeight + 4 * scaleFactor
              : textY - boxHeight / 2;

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
                onClick={(e) => onBeaconClick?.(b, e)}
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
                  x={rectX}
                  y={rectY}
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
                  data-testid={`beacon-label-group-${b.id}`}
                  onMouseDown={(e) => onLabelMouseDown(b.id, e)}
                  onTouchStart={(e) => handleBeaconTouchStart(b.id, e)}
                  onTouchMove={(e) => handleBeaconTouchMove(b.id, e)}
                  onTouchEnd={handleBeaconTouchEnd}
                  onDoubleClick={(e) => handleOpenCornerTextModal(b, e)}
                  className={`cursor-grab ${isDraggingThis ? 'cursor-grabbing' : ''}`}
                >
                  <title>Drag to reposition • Double-click to adjust corner text height & label (v3.3.3)</title>
                  <rect
                    x={rectX}
                    y={rectY}
                    width={boxWidth}
                    height={boxHeight}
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
                    textAnchor={textAnchor}
                    dominantBaseline={dominantBaseline}
                    style={{
                      fontSize: `${cornerFontSize}px`,
                      ...(config.cornerFontFamily ? { fontFamily: config.cornerFontFamily } : {}),
                    }}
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
                transform: 'translateX(-50%)',
              }
            : gridStyle === 'border_trimmed' && (gridInfo.truncatedNorthings?.length ?? 0) > 0
            ? {
                position: 'absolute',
                left: `${Math.round(Math.max(borderLeftX + 46 * scaleFactor, toSvgX(gridInfo.gridEastingMin - 118)))}px`,
                top: `${Math.round(gridTop + (gridBottom - gridTop) * 0.25 - 38 * scaleFactor)}px`,
                transform: 'translateX(-50%)',
              }
            : {
                position: 'absolute',
                // In the middle of the 236 ft distance between layout neatline and grid = 118 ft from eastings grid line on the left (v3.3.5)
                left: `${Math.round(toSvgX(gridInfo.gridEastingMin - 118))}px`,
                top: `${Math.round((gridTop + gridBottom) / 2 - 36 * scaleFactor)}px`,
                transform: 'translateX(-50%)',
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
          data-testid="north-arrow-meridian-text"
          style={{
            fontSize: `${(7.5 * scaleFactor).toFixed(1)}px`,
            maxWidth: `${Math.round(92 * scaleFactor)}px`,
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

      {/* Interactive Double-Click Text Height Adjustment Dialog (v3.3.3) */}
      {textHeightModal && (
        <div
          data-testid="text-height-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 no-print animate-in fade-in duration-100"
          onClick={() => setTextHeightModal(null)}
        >
          <div
            data-testid="text-height-modal-container"
            className="bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-2xl max-w-sm w-full space-y-4 text-slate-100 select-none animate-in zoom-in-95 duration-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-amber-400" />
                <h4 className="text-sm font-bold text-amber-400">{textHeightModal.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setTextHeightModal(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {textHeightModal.type === 'corner' && (
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-300">Beacon / Corner Label Name</label>
                <input
                  type="text"
                  value={tempBeaconName}
                  onChange={(e) => setTempBeaconName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-500"
                  placeholder="e.g. SGGA.C3335/26/1"
                />
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">
                  {textHeightModal.type === 'grid' ? 'Grid Text Height' : 'Corner Label Text Height'}
                </label>
                <div className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono font-extrabold text-xs">
                  {tempTextHeight} {textHeightModal.type === 'grid' ? '(Default: 20)' : '(Default: 10)'}
                </div>
              </div>

              {/* Number Input & Step Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTempTextHeight((prev) => Math.max(2, prev - 1))}
                  className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-base flex items-center justify-center cursor-pointer border border-slate-700"
                >
                  -
                </button>
                <input
                  type="number"
                  min="2"
                  max="100"
                  value={tempTextHeight}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!isNaN(val) && val > 0) setTempTextHeight(val);
                  }}
                  className="flex-1 text-center bg-slate-950 border border-slate-700 rounded-xl py-1.5 text-sm font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setTempTextHeight((prev) => prev + 1)}
                  className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-base flex items-center justify-center cursor-pointer border border-slate-700"
                >
                  +
                </button>
              </div>

              {/* Slider */}
              <input
                type="range"
                min={textHeightModal.type === 'grid' ? 6 : 4}
                max={textHeightModal.type === 'grid' ? 50 : 30}
                step={1}
                value={tempTextHeight}
                onChange={(e) => setTempTextHeight(Number(e.target.value))}
                className="w-full accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />

              {/* Quick Presets */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                {(textHeightModal.type === 'grid'
                  ? [15, 18, 20, 24, 28, 32]
                  : [6, 8, 10, 12, 14, 16]
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTempTextHeight(preset)}
                    className={`px-2.5 py-1 text-xs font-mono rounded-lg border transition-all cursor-pointer ${
                      tempTextHeight === preset
                        ? 'bg-amber-500 text-slate-950 font-bold border-amber-400 shadow-sm'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {preset} {preset === (textHeightModal.type === 'grid' ? 20 : 10) ? '★' : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Font Type Selection */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">Font Type</label>
                <span className="text-[10px] text-amber-300 font-medium">
                  {SITE_PLAN_FONT_TYPES.find((f) => f.value === tempFontFamily)?.label || 'Default'}
                </span>
              </div>
              <select
                value={tempFontFamily}
                onChange={(e) => setTempFontFamily(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                {SITE_PLAN_FONT_TYPES.map((font) => (
                  <option key={font.label} value={font.value}>
                    {font.label} ({font.category})
                  </option>
                ))}
              </select>
            </div>

            <p className="text-[11px] text-slate-400 leading-tight">
              Adjusts text font and size on live plan canvas and exports to DXF and DWG with exact matching dimensions.
            </p>

            {/* Buttons */}
            <div className="flex items-center gap-2 pt-1 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setTextHeightModal(null)}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveTextHeight}
                className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer shadow-md shadow-amber-500/20"
              >
                Apply Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
