import React from 'react';
import { Ruler, X } from 'lucide-react';
import { InquiryMode, InquiryPoint } from './inquiryTypes';
import { calculateBearingAndDistance } from '../../utils/cadastralPlan';

interface CadastralSheetInquiryOverlayProps {
  inquiryMode: InquiryMode;
  clickedInquiryPoints: InquiryPoint[];
  sheetHoverPos: {
    screenX: number;
    screenY: number;
    svgX: number;
    svgY: number;
    eastingFt: number;
    northingFt: number;
  } | null;
  activeSheetSnap: {
    screenX: number;
    screenY: number;
    svgX?: number;
    svgY?: number;
    eastingFt: number;
    northingFt: number;
    label: string;
    sheetXmm?: number;
    sheetYmm?: number;
  } | null;
  scaleRatio: number;
  showInquiryExitPrompt: boolean;
  onMouseMove: (e: React.MouseEvent<SVGSVGElement>) => void;
  onMouseLeave: () => void;
  onClick: (e: React.MouseEvent<SVGSVGElement>) => void;
  onExitTool: () => void;
  onResumeTool: () => void;
}

export const CadastralSheetInquiryOverlay: React.FC<CadastralSheetInquiryOverlayProps> = ({
  inquiryMode,
  clickedInquiryPoints,
  sheetHoverPos,
  activeSheetSnap,
  scaleRatio,
  showInquiryExitPrompt,
  onMouseMove,
  onMouseLeave,
  onClick,
  onExitTool,
  onResumeTool,
}) => {
  if (inquiryMode === 'none') return null;

  return (
    <>
      {/* Interactive Full-Sheet Inquiry Overlay */}
      <svg
        className="absolute inset-0 w-full h-full z-40 cursor-crosshair no-print pointer-events-auto select-none"
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        onClick={onClick}
      >
        <defs>
          <filter id="inquiryGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="1" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.6" />
          </filter>
        </defs>

        {/* 1. Polygon preview for Area and Volume calculation modes */}
        {(inquiryMode === 'area' || inquiryMode === 'volume') && clickedInquiryPoints.length >= 2 && (
          <polygon
            points={[
              ...clickedInquiryPoints.map((p) => `${p.screenX ?? 0},${p.screenY ?? 0}`),
              ...(sheetHoverPos ? [`${sheetHoverPos.screenX},${sheetHoverPos.screenY}`] : []),
            ].join(' ')}
            fill={inquiryMode === 'area' ? 'rgba(16, 185, 129, 0.18)' : 'rgba(168, 85, 247, 0.18)'}
            stroke={inquiryMode === 'area' ? '#10b981' : '#a855f7'}
            strokeWidth="2.5"
            strokeDasharray="6,4"
          />
        )}

        {/* 2. Rubber-band line for Distance mode (1 point selected, hovering to second point) */}
        {inquiryMode === 'distance' && clickedInquiryPoints.length === 1 && sheetHoverPos && (
          <g>
            <line
              x1={clickedInquiryPoints[0].screenX ?? 0}
              y1={clickedInquiryPoints[0].screenY ?? 0}
              x2={activeSheetSnap ? activeSheetSnap.screenX : sheetHoverPos.screenX}
              y2={activeSheetSnap ? activeSheetSnap.screenY : sheetHoverPos.screenY}
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeDasharray="6,4"
              filter="url(#inquiryGlow)"
            />
            {(() => {
              const p1 = clickedInquiryPoints[0];
              const curE = activeSheetSnap ? activeSheetSnap.eastingFt : sheetHoverPos.eastingFt;
              const curN = activeSheetSnap ? activeSheetSnap.northingFt : sheetHoverPos.northingFt;
              const { distanceFt } = calculateBearingAndDistance(
                p1.eastingFt,
                p1.northingFt,
                curE,
                curN
              );
              const activeScale = scaleRatio || 2500;
              const distM = distanceFt * 0.3048;
              const paperMm = (distM / activeScale) * 1000;
              const mx =
                ((p1.screenX ?? 0) + (activeSheetSnap ? activeSheetSnap.screenX : sheetHoverPos.screenX)) / 2;
              const my =
                ((p1.screenY ?? 0) + (activeSheetSnap ? activeSheetSnap.screenY : sheetHoverPos.screenY)) / 2;

              return (
                <g transform={`translate(${mx}, ${my - 14})`}>
                  <rect
                    x="-85"
                    y="-13"
                    width="170"
                    height="24"
                    rx="6"
                    fill="#0f172a"
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                    opacity="0.95"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fill="#fbbf24"
                    fontSize="10"
                    fontWeight="bold"
                    fontFamily="ui-monospace, monospace"
                  >
                    {distanceFt.toFixed(1)} ft ({paperMm.toFixed(1)} mm)
                  </text>
                </g>
              );
            })()}
          </g>
        )}

        {/* 3. Completed Distance measurement line (2 points) */}
        {inquiryMode === 'distance' && clickedInquiryPoints.length >= 2 && (
          <g>
            <line
              x1={clickedInquiryPoints[0].screenX ?? 0}
              y1={clickedInquiryPoints[0].screenY ?? 0}
              x2={clickedInquiryPoints[1].screenX ?? 0}
              y2={clickedInquiryPoints[1].screenY ?? 0}
              stroke="#f59e0b"
              strokeWidth="3"
              filter="url(#inquiryGlow)"
            />
            {(() => {
              const p1 = clickedInquiryPoints[0];
              const p2 = clickedInquiryPoints[1];
              const { distanceFt, bearingFormatted } = calculateBearingAndDistance(
                p1.eastingFt,
                p1.northingFt,
                p2.eastingFt,
                p2.northingFt
              );
              const activeScale = scaleRatio || 2500;
              const distM = distanceFt * 0.3048;
              const paperMm = (distM / activeScale) * 1000;
              const mx = ((p1.screenX ?? 0) + (p2.screenX ?? 0)) / 2;
              const my = ((p1.screenY ?? 0) + (p2.screenY ?? 0)) / 2;

              return (
                <g transform={`translate(${mx}, ${my - 16})`}>
                  <rect
                    x="-105"
                    y="-14"
                    width="210"
                    height="26"
                    rx="6"
                    fill="#0f172a"
                    stroke="#10b981"
                    strokeWidth="1.5"
                    opacity="0.95"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fill="#34d399"
                    fontSize="10"
                    fontWeight="bold"
                    fontFamily="ui-monospace, monospace"
                  >
                    {distanceFt.toFixed(1)} ft | {paperMm.toFixed(1)} mm | {bearingFormatted}
                  </text>
                </g>
              );
            })()}
          </g>
        )}

        {/* 4. Clicked Inquiry Points Markers with numbering */}
        {clickedInquiryPoints.map((pt, idx) => {
          const px = pt.screenX ?? 0;
          const py = pt.screenY ?? 0;
          return (
            <g key={pt.id || idx} transform={`translate(${px}, ${py})`}>
              <circle r="7.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="2.5" filter="url(#inquiryGlow)" />
              <circle r="2.5" fill="#0f172a" />
              <text
                x="0"
                y="-11"
                textAnchor="middle"
                fill="#0f172a"
                stroke="#ffffff"
                strokeWidth="3.5"
                paintOrder="stroke"
                fontSize="10"
                fontWeight="bold"
                fontFamily="ui-monospace, monospace"
              >
                {idx + 1}. {pt.label}
              </text>
            </g>
          );
        })}

        {/* 5. Live Magnetic Snap Reticle and Tooltip for ANY object on the canvas */}
        {activeSheetSnap && (
          <g transform={`translate(${activeSheetSnap.screenX}, ${activeSheetSnap.screenY})`} className="pointer-events-none">
            <polygon
              points="0,-9 9,0 0,9 -9,0"
              fill="none"
              stroke="#06b6d4"
              strokeWidth="2.5"
              filter="url(#inquiryGlow)"
            />
            <circle r="3.5" fill="#06b6d4" />
            <g transform="translate(14, -14)">
              <rect
                x="0"
                y="-13"
                width={Math.max(120, activeSheetSnap.label.length * 6.8 + 20)}
                height="22"
                rx="5"
                fill="#0f172a"
                stroke="#06b6d4"
                strokeWidth="1.2"
                opacity="0.95"
              />
              <text
                x="9"
                y="2.5"
                fill="#67e8f9"
                fontSize="10"
                fontWeight="bold"
                fontFamily="ui-monospace, monospace"
              >
                {activeSheetSnap.label}
              </text>
            </g>
          </g>
        )}
      </svg>

      {/* Inquiry Keyboard Prompt & Exit HUD */}
      <div className="absolute top-3 right-3 z-50 flex items-center gap-2 bg-slate-900/95 backdrop-blur-md border border-amber-500/50 px-3 py-1.5 rounded-xl shadow-xl text-xs select-none no-print">
        <span className="font-mono text-amber-300 font-bold capitalize">{inquiryMode} Mode</span>
        <span className="text-slate-600">|</span>
        <span className="text-slate-300 text-[11px]">
          Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-amber-400 font-bold">Esc</kbd> to exit or <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-amber-400 font-bold">Enter</kbd> for options
        </span>
        <button
          onClick={onExitTool}
          className="ml-1 p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white cursor-pointer"
          title="Exit Tool [Esc]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Exit Options Confirmation Banner */}
      {showInquiryExitPrompt && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-slate-900/98 backdrop-blur-lg border border-amber-500 rounded-2xl p-4 shadow-2xl flex flex-col sm:flex-row items-center gap-3 animate-in fade-in zoom-in-95 text-xs text-slate-100 min-w-[320px] max-w-[95%] no-print">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Ruler className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-sm text-white">
                Exit {inquiryMode === 'distance' ? 'Distance Measure' : inquiryMode === 'area' ? 'Area Calculation' : inquiryMode === 'coordinate' ? 'Coordinate Generator' : 'Volume Analysis'}?
              </div>
              <div className="text-[11px] text-slate-400">
                Press Enter or click Exit to finish, or Esc to keep measuring.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:ml-auto">
            <button
              onClick={onResumeTool}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
            >
              Resume (Esc)
            </button>
            <button
              onClick={onExitTool}
              className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shadow-md cursor-pointer flex items-center gap-1.5"
            >
              <span>Exit Tool</span>
              <kbd className="px-1 py-0.2 rounded bg-amber-600 font-mono text-[9px] text-white">Enter</kbd>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
