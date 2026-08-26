import React, { useRef } from 'react';
import { CadastralPlanConfig, BeaconEntry } from '../../utils/cadastralPlan';
import { InquiryMode, InquiryPoint } from './inquiryTypes';
import { InlineText } from './InlineText';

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
  inquiryMode,
  clickedInquiryPoints,
  onCanvasClick,
  onBeaconClick,
}) => {
  const svgMapRef = useRef<SVGSVGElement>(null);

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
      {/* Interactive Layout Drag Bar & Notice (Hidden in Print) */}
      <div className="no-print absolute top-1 right-2 z-30 flex items-center gap-1.5 opacity-80 hover:opacity-100 transition-opacity">
        <button
          type="button"
          onMouseDown={onLayoutMouseDown}
          className="px-2 py-0.5 rounded bg-slate-800/80 hover:bg-slate-900 text-amber-300 text-[9px] font-mono font-bold border border-amber-500/40 cursor-move flex items-center gap-1 shadow-sm select-none"
          title="Click and drag to move grid layout frame up/down/left/right on the sheet (preserves coordinates)"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
          Drag Layout Frame
        </button>
      </div>

      {/* SVG Map Rendering with Exact Intersecting Grid Lines & Crosshairs */}
      <svg
        ref={svgMapRef}
        width={mapBoxWidth}
        height={mapBoxHeight}
        viewBox={`0 0 ${mapBoxWidth} ${mapBoxHeight}`}
        onClick={onCanvasClick}
        className={`overflow-visible ${
          inquiryMode !== 'none' ? 'cursor-crosshair' : 'cursor-default'
        }`}
      >
        {/* Grid Outer Neatlines (Transparent fill so map background and moved elements are never obscured) */}
        <rect
          x={gridMarginLeft}
          y={gridMarginTop}
          width={gridInnerWidth}
          height={gridInnerHeight}
          fill="none"
          stroke="#000000"
          strokeWidth="1.5"
          className="cursor-move group-hover:stroke-amber-600"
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
