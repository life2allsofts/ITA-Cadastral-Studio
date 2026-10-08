import React, { useState } from 'react';
import {
  Terminal as TerminalIcon,
  Ruler,
  Maximize2,
  Minimize2,
  Trash2,
  Copy,
  Check,
  Compass,
  Box,
  Layers,
  MapPin,
  HelpCircle,
} from 'lucide-react';
import { InquiryMode, InquiryPoint, InquiryLog } from './inquiryTypes';

interface CadastralInquiryTerminalProps {
  inquiryMode: InquiryMode;
  onSetInquiryMode: (mode: InquiryMode) => void;
  clickedPoints: InquiryPoint[];
  onClearPoints: () => void;
  logs: InquiryLog[];
  onClearLogs: () => void;
  isMinimized: boolean;
  onToggleMinimize: () => void;
  defaultDatumElevation: number;
  onUpdateDatumElevation: (elev: number) => void;
}

export const CadastralInquiryTerminal: React.FC<CadastralInquiryTerminalProps> = ({
  inquiryMode,
  onSetInquiryMode,
  clickedPoints,
  onClearPoints,
  logs,
  onClearLogs,
  isMinimized,
  onToggleMinimize,
  defaultDatumElevation,
  onUpdateDatumElevation,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyLog = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="no-print w-full max-w-[794px] mx-auto mt-3 bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden font-sans text-slate-200">
      {/* Terminal Top Header / Mode Switcher Bar */}
      <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <TerminalIcon className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold font-mono uppercase tracking-wider text-slate-100">
                Inquiry & Inspection Terminal
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                v3.2.8
              </span>
            </div>
            <p className="text-[10.5px] text-slate-400">
              Interactive ground & layout size measurement for any object, polygon area, coordinate generator & volume calculator
            </p>
          </div>
        </div>

        {/* Action Mode Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => onSetInquiryMode(inquiryMode === 'distance' ? 'none' : 'distance')}
            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              inquiryMode === 'distance'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
            title="Click two points (or corners/grid intersections) to measure exact distance & bearing in feet"
          >
            <Ruler className="w-3.5 h-3.5" /> Measure Distance (2 pts)
          </button>

          <button
            onClick={() => onSetInquiryMode(inquiryMode === 'area' ? 'none' : 'area')}
            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              inquiryMode === 'area'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
            title="Click corners in sequence and close on start point to compute precise area in Acres/Hectares/Sq Ft"
          >
            <Layers className="w-3.5 h-3.5" /> Area Calc
          </button>

          <button
            onClick={() => onSetInquiryMode(inquiryMode === 'coordinate' ? 'none' : 'coordinate')}
            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              inquiryMode === 'coordinate'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
            title="Click any plot corner or canvas position to generate exact Ghana Grid Easting/Northing & compare with plan data table"
          >
            <MapPin className="w-3.5 h-3.5" /> Coordinate Generator
          </button>

          <button
            onClick={() => onSetInquiryMode(inquiryMode === 'volume' ? 'none' : 'volume')}
            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              inquiryMode === 'volume'
                ? 'bg-purple-500 text-slate-950 shadow-md shadow-purple-500/20'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
            title="Calculate earthwork cut/fill volume given corner elevation data or relative height datum"
          >
            <Box className="w-3.5 h-3.5" /> Volume Analysis
          </button>

          {/* Minimize / Expand Toggle */}
          <button
            onClick={onToggleMinimize}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer ml-1"
            title={isMinimized ? 'Expand Terminal' : 'Minimize Terminal'}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Active Tool Guidance Strip */}
          <div className="px-4 py-2 bg-slate-900/50 border-b border-slate-800/80 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="text-amber-400 font-bold">STATUS:</span>
              {inquiryMode === 'none' && (
                <span className="text-slate-400">
                  Select an inquiry tool above (Measure, Area, Coordinates, or Volume), then click on the sheet canvas or corner beacons.
                </span>
              )}
              {inquiryMode === 'distance' && (
                <span className="text-amber-300">
                  Click 1st point (or corner/grid line) and 2nd point to measure exact distance and verify 1000 ft grid interval.
                </span>
              )}
              {inquiryMode === 'area' && (
                <span className="text-emerald-300">
                  Click polygon corners in sequence ({clickedPoints.length} selected). Click first point again or &ldquo;Compute Area&rdquo; to finalize.
                </span>
              )}
              {inquiryMode === 'coordinate' && (
                <span className="text-cyan-300">
                  Click any corner beacon or grid point on the canvas to log exact Easting (Y) / Northing (X) and compare with the Plan Data table.
                </span>
              )}
              {inquiryMode === 'volume' && (
                <div className="flex items-center gap-2 text-purple-300 flex-wrap">
                  <span>Click boundary corners for volume computation. Datum Elevation (ft):</span>
                  <input
                    type="number"
                    value={defaultDatumElevation}
                    onChange={(e) => onUpdateDatumElevation(Number(e.target.value))}
                    className="w-20 bg-slate-950 border border-purple-500/50 rounded px-1.5 py-0.5 text-xs text-purple-200 font-mono focus:outline-none"
                    placeholder="0"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {inquiryMode !== 'none' && (
                <div className="hidden sm:flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                  <span>Press</span>
                  <kbd className="px-1 py-0.2 rounded bg-slate-800 border border-slate-700 text-amber-300">Esc</kbd>
                  <span>to exit</span>
                  <span>/</span>
                  <kbd className="px-1 py-0.2 rounded bg-slate-800 border border-slate-700 text-amber-300">Enter</kbd>
                  <span>options</span>
                </div>
              )}
              {clickedPoints.length > 0 && (
                <button
                  onClick={onClearPoints}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 hover:text-amber-300 text-[11px] font-mono flex items-center gap-1 border border-slate-700 cursor-pointer"
                >
                  Clear Points ({clickedPoints.length})
                </button>
              )}
              {inquiryMode !== 'none' && (
                <button
                  onClick={() => {
                    onSetInquiryMode('none');
                    onClearPoints();
                  }}
                  className="px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-[11px] font-mono flex items-center gap-1 border border-rose-500/40 cursor-pointer"
                  title="Exit inquiry tool (Esc)"
                >
                  <span>Exit Tool</span>
                </button>
              )}
              {logs.length > 0 && (
                <button
                  onClick={onClearLogs}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-red-400 hover:text-red-300 text-[11px] font-mono flex items-center gap-1 border border-slate-700 cursor-pointer"
                  title="Clear inquiry output console"
                >
                  <Trash2 className="w-3 h-3" /> Clear Console
                </button>
              )}
            </div>
          </div>

          {/* Terminal Console Output Window */}
          <div className="p-3 bg-black/80 font-mono text-xs max-h-52 overflow-y-auto space-y-2 border-b border-slate-900">
            {logs.length === 0 ? (
              <div className="text-slate-500 py-3 text-center italic">
                No inquiries recorded yet. Click on the Cadastral Plan sheet to measure distance, calculate area, generate coordinates, or compute volume.
              </div>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-200 flex items-start justify-between gap-2 hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-1 overflow-x-auto">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500">{log.timestamp}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded text-[10px] font-bold uppercase ${
                          log.type === 'distance'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : log.type === 'area'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : log.type === 'coordinate'
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                        }`}
                      >
                        {log.title}
                      </span>
                    </div>

                    <div className="text-slate-100 whitespace-pre-wrap text-[11px] leading-relaxed">
                      {log.content}
                    </div>

                    {log.details && (
                      <div className="text-[10px] text-slate-400 font-mono">
                        {log.details}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleCopyLog(log.id, `${log.title}\n${log.content}${log.details ? '\n' + log.details : ''}`)}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer flex-shrink-0"
                    title="Copy result to clipboard"
                  >
                    {copiedId === log.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
};
