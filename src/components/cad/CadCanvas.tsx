import React, { useRef, useState, useEffect } from 'react';
import {
  CadProject,
  CadBeacon,
  CadLine,
  CadParcel,
  CadLayoutSheet,
  CadToolType,
  SnapMode,
  BeaconSymbology,
} from '../../types/cadSurveyTypes';
import { calculateBearingAndDistance } from '../../utils/cadastralPlan';
import { findSnapCandidate, SnapSettings, SnapTarget } from '../../utils/cadSnapEngine';
import { ContextMenuState } from './CadContextMenu';

interface CadCanvasProps {
  project: CadProject;
  activeTool: CadToolType;
  snapMode: SnapMode;
  selectedElementId: string | null;
  selectedElementType: 'beacon' | 'line' | 'parcel' | 'annotation' | 'sheet' | null;
  onSelectElement: (type: 'beacon' | 'line' | 'parcel' | 'annotation' | 'sheet' | null, id: string | null) => void;
  onAddBeacon: (eastingFt: number, northingFt: number) => void;
  onUpdateBeaconPos: (id: string, eastingFt: number, northingFt: number) => void;
  onAddLineFromTo: (fromId: string, toId: string) => void;
  onMeasureClick: (eastingFt: number, northingFt: number) => void;
  cursorPos: { eastingFt: number; northingFt: number } | null;
  setCursorPos: (pos: { eastingFt: number; northingFt: number } | null) => void;
  zoom: number;
  panOffset: { x: number; y: number };
  setPanOffset: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  showGrid: boolean;
  gridIntervalFt: number;
  showDimensions: boolean;
  showBeaconLabels: boolean;
  activeSheet: CadLayoutSheet | null;
  onOpenContextMenu: (state: ContextMenuState) => void;
  // CAD Editing Actions
  onMoveElements: (deltaE: number, deltaN: number) => void;
  onCopyElements: (deltaE: number, deltaN: number) => void;
  onRotateElements: (baseE: number, baseN: number, angleDeg: number) => void;
  onTrimLine: (subjectId: string, boundaryId: string, clickE: number, clickN: number) => void;
  onExtendLine: (subjectId: string, boundaryId: string) => void;
  onOffsetLine: (lineId: string, distanceFt: number, side: 'left' | 'right') => void;
  onSplitLine: (lineId: string, splitE: number, splitN: number) => void;
  onJoinLines: (line1Id: string, line2Id: string) => void;
  onUpdateLayoutCorners: (corners: { eastingMin: number; eastingMax: number; northingMin: number; northingMax: number }) => void;
}

export const CadCanvas: React.FC<CadCanvasProps> = ({
  project,
  activeTool,
  snapMode,
  selectedElementId,
  selectedElementType,
  onSelectElement,
  onAddBeacon,
  onUpdateBeaconPos,
  onAddLineFromTo,
  onMeasureClick,
  cursorPos,
  setCursorPos,
  zoom,
  panOffset,
  setPanOffset,
  setZoom,
  showGrid,
  gridIntervalFt,
  showDimensions,
  showBeaconLabels,
  activeSheet,
  onOpenContextMenu,
  onMoveElements,
  onCopyElements,
  onRotateElements,
  onTrimLine,
  onExtendLine,
  onOffsetLine,
  onSplitLine,
  onJoinLines,
  onUpdateLayoutCorners,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Tool-specific interaction states
  const [activeStartBeaconId, setActiveStartBeaconId] = useState<string | null>(null);
  const [draggingBeaconId, setDraggingBeaconId] = useState<string | null>(null);
  const [basePoint, setBasePoint] = useState<{ easting: number; northing: number } | null>(null);
  const [firstSelectedLineId, setFirstSelectedLineId] = useState<string | null>(null);
  const [fourCornerPoints, setFourCornerPoints] = useState<{ easting: number; northing: number }[]>([]);

  // Snapping state
  const [activeSnap, setActiveSnap] = useState<SnapTarget | null>(null);

  // Convert screen coordinates to world coordinates (Ghana Grid in Feet)
  const screenToWorld = (screenX: number, screenY: number): { easting: number; northing: number } => {
    if (!containerRef.current) return { easting: 0, northing: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const worldCenterE = activeSheet?.centerEasting || 1311500;
    const worldCenterN = activeSheet?.centerNorthing || 390500;

    const relX = (screenX - rect.left - centerX - panOffset.x) / zoom;
    const relY = (screenY - rect.top - centerY - panOffset.y) / zoom;

    const easting = worldCenterE + relX;
    const northing = worldCenterN - relY;

    return {
      easting: Math.round(easting * 100) / 100,
      northing: Math.round(northing * 100) / 100,
    };
  };

  // Convert Ghana Grid Coordinates (Easting, Northing) to Screen Pixels
  const worldToScreen = (easting: number, northing: number): { x: number; y: number } => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const worldCenterE = activeSheet?.centerEasting || 1311500;
    const worldCenterN = activeSheet?.centerNorthing || 390500;

    const relX = (easting - worldCenterE) * zoom;
    const relY = -(northing - worldCenterN) * zoom;

    return {
      x: centerX + panOffset.x + relX,
      y: centerY + panOffset.y + relY,
    };
  };

  // Wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
    setZoom((prev) => Math.min(Math.max(prev * zoomFactor, 0.05), 20));
  };

  // Mouse Move: Coordinate Tracking & Snapping
  const handleMouseMove = (e: React.MouseEvent) => {
    const rawPos = screenToWorld(e.clientX, e.clientY);

    // Run snap engine
    if (snapMode !== 'none') {
      const snapConfig: SnapSettings = {
        grid: snapMode === 'grid' || snapMode === 'all',
        gridIntervalFt: gridIntervalFt || 1000,
        endpoint: snapMode === 'endpoint' || snapMode === 'all',
        midpoint: snapMode === 'midpoint' || snapMode === 'all',
        intersection: snapMode === 'intersection' || snapMode === 'all',
        perpendicular: snapMode === 'all',
        polarAngle: snapMode === 'polar_angle' || snapMode === 'all',
        polarAngleStepDeg: 45,
        snapRadiusPx: 16,
      };

      const anchor = basePoint
        ? { eastingFt: basePoint.easting, northingFt: basePoint.northing }
        : activeStartBeaconId
        ? (() => {
            const b = project.beacons.find((item) => item.id === activeStartBeaconId);
            return b ? { eastingFt: b.eastingFt, northingFt: b.northingFt } : undefined;
          })()
        : undefined;

      const snap = findSnapCandidate(rawPos.easting, rawPos.northing, project.beacons, project.lines, zoom, snapConfig, anchor);
      setActiveSnap(snap);

      if (snap) {
        setCursorPos({ eastingFt: snap.eastingFt, northingFt: snap.northingFt });
      } else {
        setCursorPos({ eastingFt: rawPos.easting, northingFt: rawPos.northing });
      }
    } else {
      setActiveSnap(null);
      setCursorPos({ eastingFt: rawPos.easting, northingFt: rawPos.northing });
    }

    if (isPanning) {
      setPanOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    if (draggingBeaconId) {
      const targetE = activeSnap ? activeSnap.eastingFt : rawPos.easting;
      const targetN = activeSnap ? activeSnap.northingFt : rawPos.northing;
      onUpdateBeaconPos(draggingBeaconId, targetE, targetN);
    }
  };

  // Mouse Down
  const handleMouseDown = (e: React.MouseEvent) => {
    // Middle click or Alt-click -> pan
    if (e.button === 1 || activeTool === 'pan' || (e.button === 0 && e.altKey)) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      return;
    }

    if (e.button === 0) {
      const rawPos = screenToWorld(e.clientX, e.clientY);
      const effectivePos = activeSnap ? { easting: activeSnap.eastingFt, northing: activeSnap.northingFt } : rawPos;

      // 1. BEACON TOOL
      if (activeTool === 'beacon') {
        onAddBeacon(effectivePos.easting, effectivePos.northing);
        return;
      }

      // 2. MEASURE TOOL
      if (activeTool === 'measure') {
        onMeasureClick(effectivePos.easting, effectivePos.northing);
        return;
      }

      // 3. MOVE TOOL (Basepoint -> Second point)
      if (activeTool === 'move') {
        if (!basePoint) {
          setBasePoint(effectivePos);
        } else {
          const deltaE = effectivePos.easting - basePoint.easting;
          const deltaN = effectivePos.northing - basePoint.northing;
          onMoveElements(deltaE, deltaN);
          setBasePoint(null);
        }
        return;
      }

      // 4. COPY TOOL
      if (activeTool === 'copy') {
        if (!basePoint) {
          setBasePoint(effectivePos);
        } else {
          const deltaE = effectivePos.easting - basePoint.easting;
          const deltaN = effectivePos.northing - basePoint.northing;
          onCopyElements(deltaE, deltaN);
          setBasePoint(null);
        }
        return;
      }

      // 5. ROTATE TOOL
      if (activeTool === 'rotate') {
        if (!basePoint) {
          setBasePoint(effectivePos);
        } else {
          const dx = effectivePos.easting - basePoint.easting;
          const dy = effectivePos.northing - basePoint.northing;
          let angleDeg = (Math.atan2(dx, dy) * 180) / Math.PI; // Survey bearing angle
          if (angleDeg < 0) angleDeg += 360;
          onRotateElements(basePoint.easting, basePoint.northing, angleDeg);
          setBasePoint(null);
        }
        return;
      }

      // 6. FOUR CORNER LAYOUT POSITIONING TOOL
      if (activeTool === 'four_corner') {
        const nextPts = [...fourCornerPoints, effectivePos];
        if (nextPts.length >= 4) {
          const eMin = Math.min(...nextPts.map((p) => p.easting));
          const eMax = Math.max(...nextPts.map((p) => p.easting));
          const nMin = Math.min(...nextPts.map((p) => p.northing));
          const nMax = Math.max(...nextPts.map((p) => p.northing));
          onUpdateLayoutCorners({ eastingMin: eMin, eastingMax: eMax, northingMin: nMin, northingMax: nMax });
          setFourCornerPoints([]);
        } else {
          setFourCornerPoints(nextPts);
        }
        return;
      }

      // 7. SELECT TOOL: Click canvas background -> deselect
      if (activeTool === 'select') {
        onSelectElement(null, null);
      }
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggingBeaconId(null);
  };

  // Right-click Context Menu
  const handleContextMenu = (e: React.MouseEvent, targetType: 'beacon' | 'line' | 'parcel' | 'canvas', targetId?: string) => {
    e.preventDefault();
    e.stopPropagation();
    const rawPos = screenToWorld(e.clientX, e.clientY);
    onOpenContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      worldEasting: rawPos.easting,
      worldNorthing: rawPos.northing,
      targetType,
      targetId,
    });
  };

  // Render Beacon Symbology
  const renderBeaconSymbol = (beacon: CadBeacon, isSelected: boolean) => {
    const { x, y } = worldToScreen(beacon.eastingFt, beacon.northingFt);
    const size = 13;

    let symbolElement = null;
    switch (beacon.beaconType) {
      case 'control_station':
        symbolElement = (
          <polygon
            points={`${x},${y - size} ${x - size},${y + size * 0.8} ${x + size},${y + size * 0.8}`}
            fill="#eab308"
            stroke="#000000"
            strokeWidth="1.8"
          />
        );
        break;
      case 'tbm':
        symbolElement = (
          <g>
            <circle cx={x} cy={y} r={size * 0.8} fill="#38bdf8" stroke="#000000" strokeWidth="1.8" />
            <line x1={x - size} y1={y} x2={x + size} y2={y} stroke="#000000" strokeWidth="1.8" />
            <line x1={x} y1={y - size} x2={x} y2={y + size} stroke="#000000" strokeWidth="1.8" />
          </g>
        );
        break;
      case 'iron_pin':
        symbolElement = (
          <polygon
            points={`${x},${y - size * 0.8} ${x + size * 0.8},${y} ${x},${y + size * 0.8} ${x - size * 0.8},${y}`}
            fill="#a855f7"
            stroke="#000000"
            strokeWidth="1.8"
          />
        );
        break;
      case 'boundary_tree':
        symbolElement = (
          <circle cx={x} cy={y} r={size * 0.8} fill="#22c55e" stroke="#000000" strokeWidth="1.8" />
        );
        break;
      case 'concrete_pillar':
      default:
        symbolElement = (
          <g>
            <circle cx={x} cy={y} r={size * 0.7} fill="#ffffff" stroke="#000000" strokeWidth="2" />
            <circle cx={x} cy={y} r={2.5} fill="#000000" />
          </g>
        );
        break;
    }

    return (
      <g
        key={beacon.id}
        className="cursor-pointer transition-transform group"
        onClick={(e) => {
          e.stopPropagation();
          if (activeTool === 'line') {
            if (!activeStartBeaconId) {
              setActiveStartBeaconId(beacon.id);
            } else if (activeStartBeaconId !== beacon.id) {
              onAddLineFromTo(activeStartBeaconId, beacon.id);
              setActiveStartBeaconId(null);
            }
          } else {
            onSelectElement('beacon', beacon.id);
          }
        }}
        onMouseDown={(e) => {
          if (activeTool === 'select' && e.button === 0) {
            e.stopPropagation();
            setDraggingBeaconId(beacon.id);
            onSelectElement('beacon', beacon.id);
          }
        }}
        onContextMenu={(e) => handleContextMenu(e, 'beacon', beacon.id)}
      >
        {/* Selection / Active Halo */}
        {(isSelected || activeStartBeaconId === beacon.id) && (
          <circle
            cx={x}
            cy={y}
            r={size + 6}
            fill="none"
            stroke={activeStartBeaconId === beacon.id ? '#22c55e' : '#f59e0b'}
            strokeWidth="2.5"
            strokeDasharray="4 2"
            className="animate-pulse"
          />
        )}

        {symbolElement}

        {/* Beacon Name Label */}
        {showBeaconLabels && (
          <g transform={`translate(${x + 10 + (beacon.offsetX || 0)}, ${y - 8 + (beacon.offsetY || 0)})`}>
            <rect
              x="-3"
              y="-11"
              width={beacon.name.length * 6.8 + 6}
              height="15"
              fill="rgba(15, 23, 42, 0.88)"
              rx="4"
              className="group-hover:fill-slate-900"
            />
            <text
              x="0"
              y="0"
              fill="#f8fafc"
              fontSize="10"
              fontWeight="bold"
              fontFamily="monospace"
              className="select-none pointer-events-none"
            >
              {beacon.name}
            </text>
          </g>
        )}
      </g>
    );
  };

  // Render Background Grid
  const renderGridLines = () => {
    if (!showGrid || !containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();

    const topLeft = screenToWorld(0, 0);
    const botRight = screenToWorld(rect.width, rect.height);

    const minE = Math.min(topLeft.easting, botRight.easting);
    const maxE = Math.max(topLeft.easting, botRight.easting);
    const minN = Math.min(topLeft.northing, botRight.northing);
    const maxN = Math.max(topLeft.northing, botRight.northing);

    const interval = gridIntervalFt || 1000;
    const startE = Math.floor(minE / interval) * interval;
    const endE = Math.ceil(maxE / interval) * interval;
    const startN = Math.floor(minN / interval) * interval;
    const endN = Math.ceil(maxN / interval) * interval;

    const gridLines = [];

    // Vertical Easting lines
    for (let e = startE; e <= endE; e += interval) {
      const pTop = worldToScreen(e, maxN);
      const pBot = worldToScreen(e, minN);
      gridLines.push(
        <g key={`e_${e}`}>
          <line
            x1={pTop.x}
            y1={pTop.y}
            x2={pBot.x}
            y2={pBot.y}
            stroke={e % (interval * 5) === 0 ? 'rgba(148, 163, 184, 0.28)' : 'rgba(148, 163, 184, 0.12)'}
            strokeWidth={e % (interval * 5) === 0 ? '1.5' : '1'}
          />
          <text
            x={pTop.x + 4}
            y={20}
            fill="rgba(148, 163, 184, 0.55)"
            fontSize="9"
            fontFamily="monospace"
            className="select-none"
          >
            {e.toLocaleString()} ft E
          </text>
        </g>
      );
    }

    // Horizontal Northing lines
    for (let n = startN; n <= endN; n += interval) {
      const pLeft = worldToScreen(minE, n);
      const pRight = worldToScreen(maxE, n);
      gridLines.push(
        <g key={`n_${n}`}>
          <line
            x1={pLeft.x}
            y1={pLeft.y}
            x2={pRight.x}
            y2={pRight.y}
            stroke={n % (interval * 5) === 0 ? 'rgba(148, 163, 184, 0.28)' : 'rgba(148, 163, 184, 0.12)'}
            strokeWidth={n % (interval * 5) === 0 ? '1.5' : '1'}
          />
          <text
            x={10}
            y={pLeft.y - 4}
            fill="rgba(148, 163, 184, 0.55)"
            fontSize="9"
            fontFamily="monospace"
            className="select-none"
          >
            {n.toLocaleString()} ft N
          </text>
        </g>
      );
    }

    return <g className="grid-layer pointer-events-none">{gridLines}</g>;
  };

  // Render Visual Snap Indicators (OSNAP Glyphs)
  const renderSnapIndicator = () => {
    if (!activeSnap) return null;
    const { x, y } = worldToScreen(activeSnap.eastingFt, activeSnap.northingFt);

    let glyph = null;
    switch (activeSnap.type) {
      case 'endpoint': // 🟩 Green Square
        glyph = (
          <rect
            x={x - 6}
            y={y - 6}
            width="12"
            height="12"
            fill="none"
            stroke="#22c55e"
            strokeWidth="2"
          />
        );
        break;
      case 'midpoint': // 🔺 Cyan Triangle
        glyph = (
          <polygon
            points={`${x},${y - 7} ${x - 6},${y + 5} ${x + 6},${y + 5}`}
            fill="none"
            stroke="#06b6d4"
            strokeWidth="2"
          />
        );
        break;
      case 'intersection': // ❌ Amber Cross / X
        glyph = (
          <g>
            <line x1={x - 6} y1={y - 6} x2={x + 6} y2={y + 6} stroke="#f59e0b" strokeWidth="2" />
            <line x1={x - 6} y1={y + 6} x2={x + 6} y2={y - 6} stroke="#f59e0b" strokeWidth="2" />
          </g>
        );
        break;
      case 'polar_angle': // 🔶 Dashed Guide Line & Angle Badge
        glyph = (
          <g>
            {activeSnap.guideLine && (
              (() => {
                const p1 = worldToScreen(activeSnap.guideLine.startE, activeSnap.guideLine.startN);
                const p2 = worldToScreen(activeSnap.guideLine.endE, activeSnap.guideLine.endN);
                return (
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#ec4899"
                    strokeWidth="1.5"
                    strokeDasharray="6 3"
                  />
                );
              })()
            )}
            <circle cx={x} cy={y} r="5" fill="none" stroke="#ec4899" strokeWidth="2" />
          </g>
        );
        break;
      case 'grid':
      default: // Violet Ring
        glyph = <circle cx={x} cy={y} r="5" fill="none" stroke="#a855f7" strokeWidth="1.8" />;
        break;
    }

    return (
      <g className="snap-indicator pointer-events-none">
        {glyph}
        {/* Tooltip Label */}
        <g transform={`translate(${x + 10}, ${y + 12})`}>
          <rect
            x="-2"
            y="-10"
            width={activeSnap.label.length * 6.5 + 6}
            height="14"
            fill="rgba(15, 23, 42, 0.95)"
            rx="3"
            stroke="#475569"
            strokeWidth="1"
          />
          <text x="2" y="1" fill="#f8fafc" fontSize="9" fontWeight="bold" fontFamily="monospace">
            {activeSnap.label}
          </text>
        </g>
      </g>
    );
  };

  // Render Paper Layout Sheet Frame
  const renderLayoutSheetFrame = () => {
    if (!activeSheet) return null;
    const centerE = activeSheet.centerEasting;
    const centerN = activeSheet.centerNorthing;

    const scaleFactorFtPerMm = (activeSheet.scaleRatio / 1000) * 3.28084;
    const groundWidthFt = activeSheet.widthMm * scaleFactorFtPerMm;
    const groundHeightFt = activeSheet.heightMm * scaleFactorFtPerMm;

    const minE = centerE - groundWidthFt / 2;
    const maxE = centerE + groundWidthFt / 2;
    const minN = centerN - groundHeightFt / 2;
    const maxN = centerN + groundHeightFt / 2;

    const pTL = worldToScreen(minE, maxN);
    const pBR = worldToScreen(maxE, minN);
    const widthPx = Math.abs(pBR.x - pTL.x);
    const heightPx = Math.abs(pBR.y - pTL.y);

    return (
      <g className="layout-sheet-frame pointer-events-none">
        <rect
          x={pTL.x}
          y={pTL.y}
          width={widthPx}
          height={heightPx}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2"
          strokeDasharray="8 4"
        />
        <text
          x={pTL.x + 8}
          y={pTL.y + 18}
          fill="#f59e0b"
          fontSize="11"
          fontWeight="bold"
          fontFamily="monospace"
        >
          {activeSheet.name} ({activeSheet.paperSize}) - {activeSheet.scaleText}
        </text>
      </g>
    );
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full bg-slate-950 overflow-hidden select-none cursor-${
        activeTool === 'pan'
          ? isPanning
            ? 'grabbing'
            : 'grab'
          : activeTool === 'beacon' || activeTool === 'four_corner'
          ? 'crosshair'
          : activeTool === 'move' || activeTool === 'copy'
          ? 'move'
          : 'default'
      }`}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onContextMenu={(e) => handleContextMenu(e, 'canvas')}
    >
      <svg ref={svgRef} className="w-full h-full block">
        {/* Background Grid */}
        {renderGridLines()}

        {/* Paper Layout Neatline Frame */}
        {renderLayoutSheetFrame()}

        {/* Render Parcels (Polygons) */}
        {project.parcels.map((parcel) => {
          const parcelBeacons = parcel.beaconIds
            .map((id) => project.beacons.find((b) => b.id === id))
            .filter(Boolean) as CadBeacon[];

          if (parcelBeacons.length < 3) return null;

          const pointsStr = parcelBeacons
            .map((b) => {
              const { x, y } = worldToScreen(b.eastingFt, b.northingFt);
              return `${x},${y}`;
            })
            .join(' ');

          const isSelected = selectedElementType === 'parcel' && selectedElementId === parcel.id;

          return (
            <g key={parcel.id}>
              <polygon
                points={pointsStr}
                fill={parcel.fillColor || 'rgba(236, 72, 153, 0.15)'}
                stroke={parcel.color || '#ec4899'}
                strokeWidth={isSelected ? '3.5' : '2'}
                className="cursor-pointer transition-all hover:fill-pink-500/25"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectElement('parcel', parcel.id);
                }}
                onContextMenu={(e) => handleContextMenu(e, 'parcel', parcel.id)}
              />
            </g>
          );
        })}

        {/* Render Lines */}
        {project.lines.map((line) => {
          const p1 = worldToScreen(line.startEasting, line.startNorthing);
          const p2 = worldToScreen(line.endEasting, line.endNorthing);
          const isSelected = selectedElementType === 'line' && selectedElementId === line.id;

          const midX = (p1.x + p2.x) / 2;
          const midY = (p1.y + p2.y) / 2;

          const { bearingFormatted, distanceFt } = calculateBearingAndDistance(
            line.startEasting,
            line.startNorthing,
            line.endEasting,
            line.endNorthing
          );

          return (
            <g key={line.id}>
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={line.color || (line.lineType === 'offset_setback' ? '#38bdf8' : '#e2e8f0')}
                strokeWidth={isSelected ? '3' : line.strokeWidth || 1.5}
                strokeDasharray={line.lineType === 'offset_setback' ? '5 3' : undefined}
                className="cursor-pointer hover:stroke-amber-400 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  // Multi-step editing tool handling
                  if (activeTool === 'trim') {
                    if (!firstSelectedLineId) {
                      setFirstSelectedLineId(line.id);
                    } else {
                      const rawPos = screenToWorld(e.clientX, e.clientY);
                      onTrimLine(firstSelectedLineId, line.id, rawPos.easting, rawPos.northing);
                      setFirstSelectedLineId(null);
                    }
                  } else if (activeTool === 'extend') {
                    if (!firstSelectedLineId) {
                      setFirstSelectedLineId(line.id);
                    } else {
                      onExtendLine(firstSelectedLineId, line.id);
                      setFirstSelectedLineId(null);
                    }
                  } else if (activeTool === 'join') {
                    if (!firstSelectedLineId) {
                      setFirstSelectedLineId(line.id);
                    } else {
                      onJoinLines(firstSelectedLineId, line.id);
                      setFirstSelectedLineId(null);
                    }
                  } else if (activeTool === 'split') {
                    const rawPos = screenToWorld(e.clientX, e.clientY);
                    onSplitLine(line.id, rawPos.easting, rawPos.northing);
                  } else if (activeTool === 'offset') {
                    onOffsetLine(line.id, 50, 'left');
                  } else {
                    onSelectElement('line', line.id);
                  }
                }}
                onContextMenu={(e) => handleContextMenu(e, 'line', line.id)}
              />

              {/* Bearing & Distance Dimensions */}
              {showDimensions && (
                <g transform={`translate(${midX}, ${midY})`}>
                  <rect
                    x="-48"
                    y="-8"
                    width="96"
                    height="14"
                    fill="rgba(15, 23, 42, 0.92)"
                    rx="3"
                  />
                  <text
                    x="0"
                    y="2"
                    textAnchor="middle"
                    fill="#38bdf8"
                    fontSize="9"
                    fontFamily="monospace"
                    fontWeight="bold"
                    className="select-none pointer-events-none"
                  >
                    {bearingFormatted} | {distanceFt.toFixed(1)}'
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Render Beacons */}
        {project.beacons.map((beacon) =>
          renderBeaconSymbol(beacon, selectedElementType === 'beacon' && selectedElementId === beacon.id)
        )}

        {/* Active Snapping Glyph */}
        {renderSnapIndicator()}
      </svg>

      {/* Floating Canvas Controls Overlay (Zoom, Center, Snap Mode) */}
      <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-800 p-1.5 rounded-xl shadow-2xl text-xs">
        <button
          onClick={() => setZoom((z) => Math.min(z * 1.25, 20))}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(z * 0.8, 0.05))}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
          title="Zoom Out"
        >
          -
        </button>
        <button
          onClick={() => {
            setZoom(1.0);
            setPanOffset({ x: 0, y: 0 });
          }}
          className="px-2 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px]"
          title="Reset View (1:1 Extents)"
        >
          100%
        </button>
        <div className="h-4 w-px bg-slate-700 mx-1" />
        <span className="text-[10px] text-slate-400 font-mono">
          Snap: <strong className="text-amber-400 uppercase">{snapMode}</strong>
        </span>
      </div>

      {/* Real-time Cursor Coordinates Badge at Top Right of Canvas */}
      {cursorPos && (
        <div className="absolute top-3 right-3 z-20 bg-slate-900/95 border border-slate-800 px-3 py-1.5 rounded-lg shadow-xl text-[11px] font-mono text-slate-300 flex items-center gap-3">
          <div>
            <span className="text-slate-500">E: </span>
            <strong className="text-emerald-400">{cursorPos.eastingFt.toLocaleString()} ft</strong>
          </div>
          <div>
            <span className="text-slate-500">N: </span>
            <strong className="text-cyan-400">{cursorPos.northingFt.toLocaleString()} ft</strong>
          </div>
          {activeSnap && (
            <div className="text-[10px] text-pink-400 font-bold border-l border-slate-700 pl-2">
              {activeSnap.label}
            </div>
          )}
          <div className="text-[10px] text-amber-400 font-bold border-l border-slate-700 pl-2">
            EPSG:2136
          </div>
        </div>
      )}
    </div>
  );
};
