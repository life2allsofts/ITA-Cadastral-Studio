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
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Drawing state (e.g. line from one beacon to another)
  const [activeStartBeaconId, setActiveStartBeaconId] = useState<string | null>(null);
  const [draggingBeaconId, setDraggingBeaconId] = useState<string | null>(null);

  // Convert Canvas Screen (pixel) Coordinates to Ghana Grid (Easting, Northing in Feet)
  const screenToWorld = (screenX: number, screenY: number): { easting: number; northing: number } => {
    if (!containerRef.current) return { easting: 0, northing: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Anchor center in world coordinates (based on project center or active sheet center)
    const worldCenterE = activeSheet?.centerEasting || 1311500;
    const worldCenterN = activeSheet?.centerNorthing || 390500;

    // Scale: 1 world foot = zoom pixels
    const relX = (screenX - rect.left - centerX - panOffset.x) / zoom;
    const relY = (screenY - rect.top - centerY - panOffset.y) / zoom;

    // In SVG Y is downwards, whereas in surveying Northing is upwards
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

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
    setZoom((prev) => Math.min(Math.max(prev * zoomFactor, 0.1), 15));
  };

  // Mouse Down
  const handleMouseDown = (e: React.MouseEvent) => {
    // Middle click or Space/Pan tool -> start panning
    if (e.button === 1 || activeTool === 'pan' || (e.button === 0 && e.altKey)) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      return;
    }

    if (e.button === 0) {
      const worldPos = screenToWorld(e.clientX, e.clientY);

      if (activeTool === 'beacon') {
        // Snap to grid if enabled
        let placeE = worldPos.easting;
        let placeN = worldPos.northing;
        if (snapMode === 'grid' || snapMode === 'all') {
          placeE = Math.round(placeE / gridIntervalFt) * gridIntervalFt;
          placeN = Math.round(placeN / gridIntervalFt) * gridIntervalFt;
        }
        onAddBeacon(placeE, placeN);
      } else if (activeTool === 'measure') {
        onMeasureClick(worldPos.easting, worldPos.northing);
      } else if (activeTool === 'select') {
        // Deselect if clicking on empty canvas
        onSelectElement(null, null);
      }
    }
  };

  // Mouse Move
  const handleMouseMove = (e: React.MouseEvent) => {
    const worldPos = screenToWorld(e.clientX, e.clientY);
    setCursorPos({ eastingFt: worldPos.easting, northingFt: worldPos.northing });

    if (isPanning) {
      setPanOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    if (draggingBeaconId) {
      onUpdateBeaconPos(draggingBeaconId, worldPos.easting, worldPos.northing);
    }
  };

  // Mouse Up
  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggingBeaconId(null);
  };

  // Render Beacon Symbology
  const renderBeaconSymbol = (beacon: CadBeacon, isSelected: boolean) => {
    const { x, y } = worldToScreen(beacon.eastingFt, beacon.northingFt);
    const size = 12;

    let symbolElement = null;
    switch (beacon.beaconType) {
      case 'control_station': // Triangle ▲
        symbolElement = (
          <polygon
            points={`${x},${y - size} ${x - size},${y + size * 0.8} ${x + size},${y + size * 0.8}`}
            fill="#eab308"
            stroke="#000000"
            strokeWidth="1.5"
          />
        );
        break;
      case 'tbm': // Circle with cross ⊕
        symbolElement = (
          <g>
            <circle cx={x} cy={y} r={size * 0.8} fill="#38bdf8" stroke="#000000" strokeWidth="1.5" />
            <line x1={x - size} y1={y} x2={x + size} y2={y} stroke="#000000" strokeWidth="1.5" />
            <line x1={x} y1={y - size} x2={x} y2={y + size} stroke="#000000" strokeWidth="1.5" />
          </g>
        );
        break;
      case 'iron_pin': // Small filled diamond ❖
        symbolElement = (
          <polygon
            points={`${x},${y - size * 0.8} ${x + size * 0.8},${y} ${x},${y + size * 0.8} ${x - size * 0.8},${y}`}
            fill="#a855f7"
            stroke="#000000"
            strokeWidth="1.5"
          />
        );
        break;
      case 'boundary_tree': // Tree icon circle with center mark
        symbolElement = (
          <circle cx={x} cy={y} r={size * 0.8} fill="#22c55e" stroke="#000000" strokeWidth="1.5" />
        );
        break;
      case 'concrete_pillar':
      default: // Traditional Concrete Pillar: circle with central dot ⨂
        symbolElement = (
          <g>
            <circle cx={x} cy={y} r={size * 0.7} fill="#ffffff" stroke="#000000" strokeWidth="1.8" />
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
          if (activeTool === 'select') {
            e.stopPropagation();
            setDraggingBeaconId(beacon.id);
            onSelectElement('beacon', beacon.id);
          }
        }}
      >
        {/* Highlight halo when selected or line start point */}
        {(isSelected || activeStartBeaconId === beacon.id) && (
          <circle
            cx={x}
            cy={y}
            r={size + 5}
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
              x="-2"
              y="-10"
              width={beacon.name.length * 6.5 + 4}
              height="14"
              fill="rgba(15, 23, 42, 0.85)"
              rx="3"
              className="group-hover:fill-slate-900"
            />
            <text
              x="0"
              y="0"
              fill="#f8fafc"
              fontSize="10"
              fontWeight="bold"
              fontFamily="monospace"
              className="select-none"
            >
              {beacon.name}
            </text>
          </g>
        )}
      </g>
    );
  };

  // Generate background grid lines in world coordinates
  const renderGridLines = () => {
    if (!showGrid || !containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();

    const topLeft = screenToWorld(0, 0);
    const botRight = screenToWorld(rect.width, rect.height);

    const minE = Math.min(topLeft.easting, botRight.easting);
    const maxE = Math.max(topLeft.easting, botRight.easting);
    const minN = Math.min(topLeft.northing, botRight.northing);
    const maxN = Math.max(topLeft.northing, botRight.northing);

    const startE = Math.floor(minE / gridIntervalFt) * gridIntervalFt;
    const endE = Math.ceil(maxE / gridIntervalFt) * gridIntervalFt;
    const startN = Math.floor(minN / gridIntervalFt) * gridIntervalFt;
    const endN = Math.ceil(maxN / gridIntervalFt) * gridIntervalFt;

    const gridLines = [];

    // Vertical Easting lines
    for (let e = startE; e <= endE; e += gridIntervalFt) {
      const pTop = worldToScreen(e, maxN);
      const pBot = worldToScreen(e, minN);
      gridLines.push(
        <g key={`e_${e}`}>
          <line
            x1={pTop.x}
            y1={pTop.y}
            x2={pBot.x}
            y2={pBot.y}
            stroke={e % (gridIntervalFt * 5) === 0 ? 'rgba(148, 163, 184, 0.25)' : 'rgba(148, 163, 184, 0.1)'}
            strokeWidth={e % (gridIntervalFt * 5) === 0 ? '1.5' : '1'}
          />
          <text
            x={pTop.x + 4}
            y={20}
            fill="rgba(148, 163, 184, 0.5)"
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
    for (let n = startN; n <= endN; n += gridIntervalFt) {
      const pLeft = worldToScreen(minE, n);
      const pRight = worldToScreen(maxE, n);
      gridLines.push(
        <g key={`n_${n}`}>
          <line
            x1={pLeft.x}
            y1={pLeft.y}
            x2={pRight.x}
            y2={pRight.y}
            stroke={n % (gridIntervalFt * 5) === 0 ? 'rgba(148, 163, 184, 0.25)' : 'rgba(148, 163, 184, 0.1)'}
            strokeWidth={n % (gridIntervalFt * 5) === 0 ? '1.5' : '1'}
          />
          <text
            x={10}
            y={pLeft.y - 4}
            fill="rgba(148, 163, 184, 0.5)"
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

  // Render Paper Sheet Layout Frame (A4, A3, etc.)
  const renderLayoutSheetFrame = () => {
    if (!activeSheet) return null;
    const centerE = activeSheet.centerEasting;
    const centerN = activeSheet.centerNorthing;

    // Convert paper dimensions (mm) at scale into ground feet
    // scaleRatio: 1:2500 => 1 mm on paper = 2500 mm = 2.5 m = 8.2021 ft on ground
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
        {/* Outer Paper Neatline */}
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
        {/* Paper Size Label */}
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
        activeTool === 'pan' ? (isPanning ? 'grabbing' : 'grab') : activeTool === 'beacon' ? 'crosshair' : 'default'
      }`}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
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
                className="cursor-pointer hover:stroke-amber-400"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectElement('line', line.id);
                }}
              />

              {/* Bearing & Distance Text along line */}
              {showDimensions && (
                <g transform={`translate(${midX}, ${midY})`}>
                  <rect
                    x="-45"
                    y="-8"
                    width="90"
                    height="14"
                    fill="rgba(15, 23, 42, 0.9)"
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
      </svg>

      {/* Floating Canvas Controls Overlay (Zoom, Center, Snap Mode) */}
      <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-800 p-1.5 rounded-xl shadow-2xl text-xs">
        <button
          onClick={() => setZoom((z) => Math.min(z * 1.25, 15))}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(z * 0.8, 0.1))}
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
          title="Reset View (1:1)"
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
          <div className="text-[10px] text-amber-400 font-bold border-l border-slate-700 pl-2">
            EPSG:2136
          </div>
        </div>
      )}
    </div>
  );
};
