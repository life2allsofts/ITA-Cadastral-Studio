import React, { useRef, useState } from 'react';
import { CadastralPlanConfig, BeaconEntry } from '../../utils/cadastralPlan';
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
  onCanvasClick: (e: React.MouseEvent<SVGSVGElement>) => void;
  onBeaconClick: (beacon: BeaconEntry, e: React.MouseEvent) => void;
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
}) => {
  const svgMapRef = useRef<SVGSVGElement>(null);
  const [showLayoutPopup, setShowLayoutPopup] = useState(false);
  const [stepDistance, setStepDistance] = useState<number>(10);

  // SVG Coordinate Conversion for Canvas Rendering inside the 4-grid intersection box
  // mapBoxWidth: 520, mapBoxHeight: 560
  const mapBoxWidth = 520;
  const mapBoxHeight = 560;

  // Movable / adjustable Grid Box layout framing
  // Allows user to move layout up/down/left/right to create room at top/bottom/left/right
  // without changing the coordinates of the plot or shifting plot relative to grid lines.
  const layoutShiftX = config.layoutShiftX || 0;
  const layoutShiftY = config.layoutShiftY || 0;

  const baseMarginTop = config.gridMarginTop !== undefined ? config.gridMarginTop : 100;
  const baseMarginBottom = config.gridMarginBottom !== undefined ? config.gridMarginBottom : 40;
  const baseMarginLeft = config.gridMarginLeft !== undefined ? config.gridMarginLeft : 60;
  const baseMarginRight = config.gridMarginRight !== undefined ? config.gridMarginRight : 60;

  // Effective Margins after layout shift
  const gridMarginLeft = Math.max(10, baseMarginLeft + layoutShiftX);
  const gridMarginRight = Math.max(10, baseMarginRight - layoutShiftX);
  const gridMarginTop = Math.max(15, baseMarginTop + layoutShiftY);
  const gridMarginBottom = Math.max(15, baseMarginBottom - layoutShiftY);

  const gridInnerWidth = Math.max(120, mapBoxWidth - gridMarginLeft - gridMarginRight);
  const gridInnerHeight = Math.max(120, mapBoxHeight - gridMarginTop - gridMarginBottom);

  const toSvgX = (eastingFt: number) => {
    const eMin = config.eastingMin;
    const eMax = config.eastingMax;
    const ratio = (eastingFt - eMin) / (eMax - eMin);
    return gridMarginLeft + ratio * gridInnerWidth;
  };

  const toSvgY = (northingFt: number) => {
    const nMin = config.northingMin;
    const nMax = config.northingMax;
    // Y-axis inverted in SVG (North goes up)
    const ratio = (northingFt - nMin) / (nMax - nMin);
    return mapBoxHeight - gridMarginBottom - ratio * gridInnerHeight;
  };

  // Polygon Path for parcel boundary
  const polygonPointsSvg = config.beacons
    .map((b) => `${toSvgX(b.eastingFt)},${toSvgY(b.northingFt)}`)
    .join(' ');

  return (
    <div className="relative flex-1 flex flex-col items-center justify-center min-h-[500px] w-full overflow-visible">
      {/* Interactive Layout Floating Bar & Quick Controls (Hidden in Print) */}
      <div className="no-print absolute top-1 right-2 z-30 flex items-center gap-1.5 opacity-90 hover:opacity-100 transition-opacity">
        {/* Manual Drag Button */}
        <button
          type="button"
          onMouseDown={onLayoutMouseDown}
          className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all select-none flex items-center gap-1.5 shadow-sm ${
            isDraggingLayout
              ? 'bg-amber-500 text-slate-950 border-amber-300 ring-2 ring-amber-400 cursor-grabbing'
              : 'bg-slate-900/90 hover:bg-slate-800 text-amber-300 border-amber-500/40 cursor-grab'
          }`}
          title="Click and drag to freely reposition the grid layout frame on the sheet (ground coordinates stay locked)"
        >
          <Move className={`w-3.5 h-3.5 ${isDraggingLayout ? 'animate-bounce' : 'text-amber-400'}`} />
          <span>{isDraggingLayout ? 'Dragging Frame...' : 'Drag Layout Frame'}</span>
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
          <span>{showLayoutPopup ? 'Hide Pop-up' : 'Move Bar & Pop-up'}</span>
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
        onClick={onCanvasClick}
        className={`overflow-visible ${
          inquiryMode !== 'none' ? 'cursor-crosshair' : isDraggingLayout ? 'cursor-grabbing' : 'cursor-default'
        }`}
      >
        {/* Grid Outer Neatlines (Interactive drag target) */}
        <rect
          x={gridMarginLeft}
          y={gridMarginTop}
          width={gridInnerWidth}
          height={gridInnerHeight}
          fill="none"
          stroke="#000000"
          strokeWidth="1.5"
          className="cursor-grab active:cursor-grabbing hover:stroke-amber-600 transition-colors"
          onMouseDown={onLayoutMouseDown}
        />

        {/* 4 Intersecting Grid Lines with Full Neatline Crossing & Outer Ticks */}
        {/* Vertical Left Line (Easting Min) */}
        <line
          x1={toSvgX(config.eastingMin)}
          y1={gridMarginTop - 14}
          x2={toSvgX(config.eastingMin)}
          y2={mapBoxHeight - gridMarginBottom + 14}
          stroke="#000000"
          strokeWidth="0.8"
        />
        {/* Vertical Right Line (Easting Max) */}
        <line
          x1={toSvgX(config.eastingMax)}
          y1={gridMarginTop - 14}
          x2={toSvgX(config.eastingMax)}
          y2={mapBoxHeight - gridMarginBottom + 14}
          stroke="#000000"
          strokeWidth="0.8"
        />

        {/* Horizontal Top Line (Northing Max) */}
        <line
          x1={gridMarginLeft - 14}
          y1={toSvgY(config.northingMax)}
          x2={mapBoxWidth - gridMarginRight + 14}
          y2={toSvgY(config.northingMax)}
          stroke="#000000"
          strokeWidth="0.8"
        />
        {/* Horizontal Bottom Line (Northing Min) */}
        <line
          x1={gridMarginLeft - 14}
          y1={toSvgY(config.northingMin)}
          x2={mapBoxWidth - gridMarginRight + 14}
          y2={toSvgY(config.northingMin)}
          stroke="#000000"
          strokeWidth="0.8"
        />

        {/* 4 Grid Intersection Crosshairs (+) */}
        {[
          [toSvgX(config.eastingMin), toSvgY(config.northingMax)],
          [toSvgX(config.eastingMax), toSvgY(config.northingMax)],
          [toSvgX(config.eastingMin), toSvgY(config.northingMin)],
          [toSvgX(config.eastingMax), toSvgY(config.northingMin)],
        ].map(([ix, iy], cIdx) => (
          <g key={`cross_${cIdx}`}>
            <line x1={ix - 6} y1={iy} x2={ix + 6} y2={iy} stroke="#000" strokeWidth="1.2" />
            <line x1={ix} y1={iy - 6} x2={ix} y2={iy + 6} stroke="#000" strokeWidth="1.2" />
          </g>
        ))}

        {/* Top Grid Labels */}
        <text
          x={toSvgX(config.eastingMin)}
          y={gridMarginTop - 18}
          textAnchor="middle"
          className="text-[11px] font-mono font-bold"
          fill="#000"
        >
          {config.eastingMin}
        </text>
        <text
          x={toSvgX(config.eastingMax)}
          y={gridMarginTop - 18}
          textAnchor="middle"
          className="text-[11px] font-mono font-bold"
          fill="#000"
        >
          {config.eastingMax}
        </text>

        {/* Bottom Grid Labels */}
        <text
          x={toSvgX(config.eastingMin)}
          y={mapBoxHeight - gridMarginBottom + 26}
          textAnchor="middle"
          className="text-[11px] font-mono font-bold"
          fill="#000"
        >
          {config.eastingMin}
        </text>
        <text
          x={toSvgX(config.eastingMax)}
          y={mapBoxHeight - gridMarginBottom + 26}
          textAnchor="middle"
          className="text-[11px] font-mono font-bold"
          fill="#000"
        >
          {config.eastingMax}
        </text>

        {/* Left Grid Labels */}
        <text
          x={gridMarginLeft - 18}
          y={toSvgY(config.northingMax) + 4}
          textAnchor="end"
          className="text-[11px] font-mono font-bold"
          fill="#000"
        >
          {config.northingMax}
        </text>
        <text
          x={gridMarginLeft - 18}
          y={toSvgY(config.northingMin) + 4}
          textAnchor="end"
          className="text-[11px] font-mono font-bold"
          fill="#000"
        >
          {config.northingMin}
        </text>

        {/* Right Grid Labels */}
        <text
          x={mapBoxWidth - gridMarginRight + 18}
          y={toSvgY(config.northingMax) + 4}
          textAnchor="start"
          className="text-[11px] font-mono font-bold"
          fill="#000"
        >
          {config.northingMax}
        </text>
        <text
          x={mapBoxWidth - gridMarginRight + 18}
          y={toSvgY(config.northingMin) + 4}
          textAnchor="start"
          className="text-[11px] font-mono font-bold"
          fill="#000"
        >
          {config.northingMin}
        </text>

        {/* Draw Parcel Polygon with Standard Edging */}
        {config.beacons.length >= 3 && (
          <>
            <polygon
              points={polygonPointsSvg}
              fill="#fdf2f8"
              fillOpacity="0.5"
              stroke="#ec4899"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <polygon
              points={polygonPointsSvg}
              fill="none"
              stroke="#000000"
              strokeWidth="1.2"
              strokeDasharray="4, 3"
            />
          </>
        )}

        {/* Render Beacons (Circles & Movable / Double-Click Editable Corner Labels) */}
        {config.beacons.map((b, idx) => {
          const bx = toSvgX(b.eastingFt);
          const by = toSvgY(b.northingFt);
          const isEven = idx % 2 === 0;
          const isCurrentlyEditing = editingBeaconId === b.id;
          const isDraggingThis = draggingBeaconId === b.id;
          const offX = b.offsetX || 0;
          const offY = b.offsetY || 0;

          // Default un-offset position
          const baseX = isEven ? bx - 8 : bx + 8;
          const baseY = by - 6;

          // Rendered text position with drag offsets
          const textX = baseX + offX;
          const textY = baseY + offY;

          return (
            <g key={b.id || idx} className="group">
              <circle
                cx={bx}
                cy={by}
                r="4.5"
                fill="#000"
                stroke="#fff"
                strokeWidth="1.5"
                className="cursor-pointer hover:fill-amber-500 transition-colors"
                onClick={(e) => onBeaconClick(b, e)}
              />

              {/* Connecting leader line when label is dragged away from beacon anchor */}
              {(Math.abs(offX) > 10 || Math.abs(offY) > 10) && (
                <line
                  x1={bx}
                  y1={by}
                  x2={textX}
                  y2={textY}
                  stroke="#94a3b8"
                  strokeWidth="0.8"
                  strokeDasharray="2, 2"
                />
              )}

              {isCurrentlyEditing ? (
                <foreignObject
                  x={textX - (isEven ? 132 : 8)}
                  y={textY - 18}
                  width="140"
                  height="32"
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
                    className="w-full bg-amber-50 text-neutral-900 border-2 border-amber-500 rounded px-1.5 py-0.5 text-[10px] font-serif font-bold shadow-md outline-none"
                  />
                </foreignObject>
              ) : (
                <g
                  onMouseDown={(e) => onLabelMouseDown(b.id, e)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingBeaconId(b.id);
                  }}
                  className={`cursor-grab ${isDraggingThis ? 'cursor-grabbing' : ''}`}
                >
                  <rect
                    x={textX - (isEven ? 82 : 4)}
                    y={textY - 12}
                    width="86"
                    height="16"
                    fill="transparent"
                    className="hover:stroke-amber-400 hover:stroke-[1px] hover:stroke-dashed"
                  />
                  <text
                    x={textX}
                    y={textY}
                    textAnchor={isEven ? 'end' : 'start'}
                    className="text-[9px] font-mono font-bold tracking-tight select-none pointer-events-none"
                    fill="#000"
                  >
                    {b.name}
                  </text>
                </g>
              )}
            </g>
          );
        })}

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
                top: '135px', // Default: positioned cleanly at the left beside the grid line without table collision
                left: '16px',
              }
        }
        className="flex flex-col items-center z-30 select-none group"
      >
        <div
          onMouseDown={onNorthArrowMouseDown}
          className="flex flex-col items-center cursor-move p-1 rounded hover:bg-slate-200/60 active:cursor-grabbing transition-colors"
          title="Click and drag to lift and position North Arrow anywhere on the cadastral plan"
        >
          <svg width="28" height="50" viewBox="0 0 28 50" className="overflow-visible pointer-events-none drop-shadow-sm">
            {/* Traditional Lands Commission Star/Fletched North Arrow */}
            <path d="M 14 2 L 20 38 L 14 30 L 8 38 Z" fill="#000000" stroke="#000000" strokeWidth="1" />
            <path d="M 14 2 L 14 30 L 8 38 Z" fill="#ffffff" stroke="#000000" strokeWidth="0.8" />
            <line x1="14" y1="30" x2="14" y2="46" stroke="#000000" strokeWidth="1.5" />
          </svg>
          <span className="font-serif font-black text-sm -mt-1 pointer-events-none">N</span>
        </div>
        <div className="text-[7.5px] italic font-serif leading-tight mt-0.5 text-center whitespace-pre-line text-neutral-800 max-w-[95px]">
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
