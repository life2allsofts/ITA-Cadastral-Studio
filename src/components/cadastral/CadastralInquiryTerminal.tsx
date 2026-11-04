import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  ChevronUp,
  ChevronDown,
  X,
  Wrench,
  Sliders,
  HelpCircle,
  GripHorizontal,
} from 'lucide-react';
import { InquiryMode, InquiryPoint, InquiryLog } from './inquiryTypes';

interface CadastralInquiryTerminalProps {
  inquiryMode: InquiryMode;
  onSetInquiryMode: (mode: InquiryMode) => void;
  clickedPoints: InquiryPoint[];
  onClearPoints: () => void;
  logs: InquiryLog[];
  onClearLogs: () => void;
  isMinimized?: boolean;
  onToggleMinimize?: () => void;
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
  defaultDatumElevation,
  onUpdateDatumElevation,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  // Default is a one-line terminal (isExpanded = false)
  const [isExpanded, setIsExpanded] = useState(false);
  const [terminalHeight, setTerminalHeight] = useState(200);
  const [isDragging, setIsDragging] = useState(false);

  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const dragStartYRef = useRef(0);
  const initialHeightRef = useRef(200);

  // Close tools menu on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setShowToolsMenu(false);
      }
    };
    if (showToolsMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [showToolsMenu]);

  // Height drag resizing handlers
  const handleStartResize = (clientY: number) => {
    setIsDragging(true);
    dragStartYRef.current = clientY;
    initialHeightRef.current = isExpanded ? terminalHeight : 180;
    if (!isExpanded) {
      setIsExpanded(true);
      setTerminalHeight(180);
    }
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaY = dragStartYRef.current - e.clientY;
      const maxHeight = Math.max(260, window.innerHeight * 0.65);
      const newHeight = Math.max(100, Math.min(maxHeight, initialHeightRef.current + deltaY));
      setTerminalHeight(Math.round(newHeight));
    },
    [isDragging]
  );

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!isDragging) return;
      const deltaY = dragStartYRef.current - e.touches[0].clientY;
      const maxHeight = Math.max(260, window.innerHeight * 0.65);
      const newHeight = Math.max(100, Math.min(maxHeight, initialHeightRef.current + deltaY));
      setTerminalHeight(Math.round(newHeight));
    },
    [isDragging]
  );

  const handleStopResize = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleStopResize);
      window.addEventListener('touchmove', handleTouchMove);
      window.addEventListener('touchend', handleStopResize);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleStopResize);
        window.removeEventListener('touchmove', handleTouchMove);
        window.removeEventListener('touchend', handleStopResize);
      };
    }
  }, [isDragging, handleMouseMove, handleTouchMove, handleStopResize]);

  const handleCopyLog = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Determine one-line status prompt content
  const getStatusSummary = () => {
    if (inquiryMode === 'distance') {
      if (clickedPoints.length === 1) {
        return `Point 1 (${clickedPoints[0].label}) set. Click 2nd point to measure distance & bearing.`;
      }
      return 'Click 1st point (or corner/grid line) and 2nd point to measure exact distance.';
    }
    if (inquiryMode === 'area') {
      if (clickedPoints.length > 0) {
        return `Polygon corners: ${clickedPoints.length} selected. Click start point again to close and compute area.`;
      }
      return 'Click parcel corners in clockwise sequence to compute boundary area & perimeter.';
    }
    if (inquiryMode === 'coordinate') {
      return 'Click any corner beacon or grid intersection on the sheet to generate exact Ghana Grid (E, N).';
    }
    if (inquiryMode === 'volume') {
      return `Click boundary corners to compute earthwork cut/fill volume (Datum: ${defaultDatumElevation} ft).`;
    }

    // When inactive, show latest log result if available
    if (logs.length > 0) {
      const latest = logs[0];
      const singleLineContent = latest.content.replace(/\s+/g, ' ').trim();
      return `✔ ${latest.title}: ${singleLineContent}`;
    }

    return 'Terminal Ready. Click "Tools" menu to measure distance, calculate area, probe coordinates, or volume.';
  };

  const statusText = getStatusSummary();
  const latestLog = logs.length > 0 ? logs[0] : null;

  return (
    <div className="no-print w-full bg-slate-950 border-t border-slate-800 text-slate-200 font-mono select-none relative z-40 transition-all">
      {/* Top Drag / Resize Handle Bar */}
      <div
        onMouseDown={(e) => {
          e.preventDefault();
          handleStartResize(e.clientY);
        }}
        onTouchStart={(e) => {
          handleStartResize(e.touches[0].clientY);
        }}
        onDoubleClick={() => {
          if (isExpanded) {
            setIsExpanded(false);
          } else {
            setIsExpanded(true);
            setTerminalHeight(200);
          }
        }}
        className="w-full h-2 cursor-row-resize hover:bg-amber-500/30 active:bg-amber-500/50 flex items-center justify-center group transition-colors select-none"
        title={isExpanded ? 'Drag to resize terminal height, double-click to collapse to 1-line' : 'Drag or double-click to expand terminal output'}
      >
        <div className="w-10 h-1 rounded-full bg-slate-700 group-hover:bg-amber-400 group-active:bg-amber-300 transition-colors" />
      </div>

      {/* Main Single-Line Command Bar (Height ~38px) */}
      <div className="h-10 px-3 sm:px-4 flex items-center justify-between gap-2 bg-slate-950 relative z-40">
        {/* Left Side: Terminal Icon + Active Tool Badge + One-Line Message */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {/* Terminal Prompt Icon */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <div className={`p-1 rounded text-xs font-bold flex items-center justify-center ${
              inquiryMode !== 'none'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 animate-pulse'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}>
              <TerminalIcon className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Active Tool Badge Pill (if any tool is running) */}
          {inquiryMode !== 'none' && (
            <div className="flex items-center gap-1 flex-shrink-0">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase flex items-center gap-1 border shadow-sm ${
                  inquiryMode === 'distance'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : inquiryMode === 'area'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : inquiryMode === 'coordinate'
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                }`}
              >
                {inquiryMode === 'distance' && <Ruler className="w-3 h-3" />}
                {inquiryMode === 'area' && <Layers className="w-3 h-3" />}
                {inquiryMode === 'coordinate' && <MapPin className="w-3 h-3" />}
                {inquiryMode === 'volume' && <Box className="w-3 h-3" />}
                <span>
                  {inquiryMode === 'distance'
                    ? 'Measure'
                    : inquiryMode === 'area'
                    ? 'Area'
                    : inquiryMode === 'coordinate'
                    ? 'Coord'
                    : 'Volume'}
                </span>
                {clickedPoints.length > 0 && (
                  <span className="bg-slate-900 px-1 rounded text-[9px] text-amber-300">
                    {clickedPoints.length}
                  </span>
                )}
              </span>

              {/* Quick Exit Active Tool Button */}
              <button
                type="button"
                onClick={() => {
                  onSetInquiryMode('none');
                  onClearPoints();
                }}
                className="p-1 rounded bg-slate-800 hover:bg-rose-500/30 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 transition-colors cursor-pointer"
                title="Exit tool [Esc]"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* One-Line Terminal Output/Prompt Display */}
          <div
            className="text-[11px] sm:text-xs text-slate-300 truncate cursor-default flex-1 select-text"
            title={statusText}
          >
            {statusText}
          </div>
        </div>

        {/* Right Side: Quick Action Controls + Tools Menu Dropdown Button + Height Adjust Toggle */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Quick Clear Points button if points are active */}
          {clickedPoints.length > 0 && (
            <button
              type="button"
              onClick={onClearPoints}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 text-[10px] sm:text-[11px] font-bold border border-slate-700 transition-colors cursor-pointer hidden sm:flex items-center gap-1"
              title="Clear clicked points"
            >
              <span>Clear ({clickedPoints.length})</span>
            </button>
          )}

          {/* Quick Copy button for latest result */}
          {latestLog && (
            <button
              type="button"
              onClick={() => handleCopyLog(latestLog.id, `${latestLog.title}\n${latestLog.content}${latestLog.details ? '\n' + latestLog.details : ''}`)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition-colors cursor-pointer"
              title="Copy latest measurement result"
            >
              {copiedId === latestLog.id ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          {/* TOOLS & FEATURE BUTTONS MENU (Hidden in menu by default, opens on click) */}
          <div ref={toolsMenuRef} className="relative z-50">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowToolsMenu((prev) => !prev);
              }}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm select-none ${
                showToolsMenu || inquiryMode !== 'none'
                  ? 'bg-amber-500 text-slate-950 shadow-amber-500/20 font-extrabold'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
              }`}
              title="Open Survey & Inspection Tools Menu"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Tools</span>
              {showToolsMenu ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronUp className="w-3 h-3" />
              )}
            </button>

            {/* The Dropdown Popover Menu with all feature buttons */}
            {showToolsMenu && (
              <div
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                className="absolute right-0 bottom-full mb-2 w-72 sm:w-80 bg-slate-900/98 backdrop-blur-xl border border-slate-700 rounded-2xl p-3 shadow-2xl z-[100] animate-in fade-in zoom-in-95 duration-100"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                    <Sliders className="w-3.5 h-3.5 text-amber-400" />
                    <span>Survey & Inspection Tools</span>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-1.5 py-0.2 rounded border border-cyan-500/20">
                    v3.3
                  </span>
                </div>

                {/* 4 Feature Buttons */}
                <div className="space-y-1.5">
                  {/* Tool 1: Measure Distance (2 pts) */}
                  <button
                    type="button"
                    onClick={() => {
                      onSetInquiryMode(inquiryMode === 'distance' ? 'none' : 'distance');
                      setShowToolsMenu(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-mono transition-all flex items-center justify-between cursor-pointer border ${
                      inquiryMode === 'distance'
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 font-bold'
                        : 'bg-slate-950/60 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
                        <Ruler className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-100">Measure Distance (2 pts)</div>
                        <div className="text-[10px] text-slate-400 font-sans">
                          Ground distance, bearings & 1000 ft grid check
                        </div>
                      </div>
                    </div>
                    {inquiryMode === 'distance' && (
                      <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-1.5 py-0.5 rounded">
                        ACTIVE
                      </span>
                    )}
                  </button>

                  {/* Tool 2: Area Calc */}
                  <button
                    type="button"
                    onClick={() => {
                      onSetInquiryMode(inquiryMode === 'area' ? 'none' : 'area');
                      setShowToolsMenu(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-mono transition-all flex items-center justify-between cursor-pointer border ${
                      inquiryMode === 'area'
                        ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 font-bold'
                        : 'bg-slate-950/60 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-100">Area & Perimeter Calc</div>
                        <div className="text-[10px] text-slate-400 font-sans">
                          Polygon acreage, hectares, sq ft & boundary sum
                        </div>
                      </div>
                    </div>
                    {inquiryMode === 'area' && (
                      <span className="text-[10px] bg-emerald-500 text-slate-950 font-black px-1.5 py-0.5 rounded">
                        ACTIVE
                      </span>
                    )}
                  </button>

                  {/* Tool 3: Coordinate Generator */}
                  <button
                    type="button"
                    onClick={() => {
                      onSetInquiryMode(inquiryMode === 'coordinate' ? 'none' : 'coordinate');
                      setShowToolsMenu(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-mono transition-all flex items-center justify-between cursor-pointer border ${
                      inquiryMode === 'coordinate'
                        ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-300 font-bold'
                        : 'bg-slate-950/60 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-100">Coordinate Generator</div>
                        <div className="text-[10px] text-slate-400 font-sans">
                          Click any point to probe Ghana Grid (Y/X)
                        </div>
                      </div>
                    </div>
                    {inquiryMode === 'coordinate' && (
                      <span className="text-[10px] bg-cyan-500 text-slate-950 font-black px-1.5 py-0.5 rounded">
                        ACTIVE
                      </span>
                    )}
                  </button>

                  {/* Tool 4: Volume Analysis */}
                  <button
                    type="button"
                    onClick={() => {
                      onSetInquiryMode(inquiryMode === 'volume' ? 'none' : 'volume');
                      setShowToolsMenu(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-mono transition-all flex items-center justify-between cursor-pointer border ${
                      inquiryMode === 'volume'
                        ? 'bg-purple-500/20 border-purple-500/60 text-purple-300 font-bold'
                        : 'bg-slate-950/60 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-purple-500/20 text-purple-400">
                        <Box className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-100">Volume Analysis</div>
                        <div className="text-[10px] text-slate-400 font-sans">
                          Cut/fill volume with customizable datum elevation
                        </div>
                      </div>
                    </div>
                    {inquiryMode === 'volume' && (
                      <span className="text-[10px] bg-purple-500 text-slate-950 font-black px-1.5 py-0.5 rounded">
                        ACTIVE
                      </span>
                    )}
                  </button>
                </div>

                {/* Extra tool controls if a tool or points are active */}
                {(inquiryMode !== 'none' || clickedPoints.length > 0) && (
                  <div className="mt-2.5 pt-2 border-t border-slate-800 space-y-2">
                    {/* Datum Elevation input if volume mode */}
                    {inquiryMode === 'volume' && (
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] text-purple-300 font-bold">Datum Elevation (ft):</span>
                        <input
                          type="number"
                          value={defaultDatumElevation}
                          onChange={(e) => onUpdateDatumElevation(Number(e.target.value))}
                          className="w-20 bg-slate-950 border border-purple-500/50 rounded px-2 py-0.5 text-xs text-purple-200 font-mono text-right focus:outline-none"
                          placeholder="0"
                        />
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {clickedPoints.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onClearPoints();
                          }}
                          className="flex-1 py-1 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold border border-slate-700 cursor-pointer"
                        >
                          Clear Points ({clickedPoints.length})
                        </button>
                      )}

                      {inquiryMode !== 'none' && (
                        <button
                          type="button"
                          onClick={() => {
                            onSetInquiryMode('none');
                            onClearPoints();
                            setShowToolsMenu(false);
                          }}
                          className="flex-1 py-1 px-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold border border-rose-500/40 cursor-pointer flex items-center justify-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Exit Tool (Esc)</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Menu Footer */}
                <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
                  {logs.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClearLogs();
                      }}
                      className="text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear Log History</span>
                    </button>
                  ) : (
                    <span className="text-slate-500">No logs yet</span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setIsExpanded(!isExpanded);
                      setShowToolsMenu(false);
                    }}
                    className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer font-bold"
                  >
                    <span>{isExpanded ? 'Hide Output' : 'View Full Output'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Expand / Adjust Terminal Output Button */}
          <button
            type="button"
            onClick={() => {
              if (isExpanded) {
                setIsExpanded(false);
              } else {
                setIsExpanded(true);
                setTerminalHeight(200);
              }
            }}
            className={`px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer border ${
              isExpanded
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
            title={isExpanded ? 'Collapse terminal to 1 line' : 'Expand terminal to see output history (or drag top border)'}
          >
            {isExpanded ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">1-Line</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logs</span>
                {logs.length > 0 && (
                  <span className="px-1 py-0.2 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300">
                    {logs.length}
                  </span>
                )}
              </>
            )}
          </button>
        </div>
      </div>

      {/* ADJUSTABLE EXPANDED OUTPUT WINDOW (Visible when isExpanded === true) */}
      {isExpanded && (
        <div
          style={{ height: `${terminalHeight}px` }}
          className="border-t border-slate-800/90 bg-slate-950 flex flex-col overflow-hidden"
        >
          {/* Expanded Output Sub-Header with Height Presets & Clear Console */}
          <div className="px-3 sm:px-4 py-1.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-300">Inquiry Output History</span>
              <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.2 rounded border border-slate-700">
                {logs.length} {logs.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Height Presets */}
              <span className="text-[10px] text-slate-500 hidden sm:inline">Size:</span>
              <button
                type="button"
                onClick={() => setTerminalHeight(130)}
                className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer ${
                  terminalHeight <= 140
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                Compact
              </button>
              <button
                type="button"
                onClick={() => setTerminalHeight(220)}
                className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer ${
                  terminalHeight > 140 && terminalHeight <= 260
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => setTerminalHeight(340)}
                className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer ${
                  terminalHeight > 260
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                Large
              </button>

              <div className="w-[1px] h-3 bg-slate-800 mx-1" />

              {/* Clear Console */}
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={onClearLogs}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-rose-500/20 text-rose-300 text-[10px] font-mono flex items-center gap-1 border border-slate-700 cursor-pointer"
                  title="Clear inquiry output console"
                >
                  <Trash2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              )}

              {/* Collapse to 1-Line */}
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer ml-1"
                title="Collapse to 1 line"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Scrollable Log Output Entries */}
          <div className="flex-1 overflow-y-auto p-3 bg-black/85 space-y-2 select-text">
            {logs.length === 0 ? (
              <div className="text-slate-500 py-6 text-center italic text-xs">
                No inquiries recorded yet. Click &ldquo;Tools&rdquo; in the command bar above to measure distance, calculate area, generate coordinates, or compute volume.
              </div>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-200 flex items-start justify-between gap-2 hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-1 overflow-x-auto min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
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

                    <div className="text-slate-100 whitespace-pre-wrap text-xs leading-relaxed font-mono">
                      {log.content}
                    </div>

                    {log.details && (
                      <div className="text-[10px] text-slate-400 font-mono">
                        {log.details}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopyLog(
                        log.id,
                        `${log.title}\n${log.content}${log.details ? '\n' + log.details : ''}`
                      )
                    }
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer flex-shrink-0"
                    title="Copy result to clipboard"
                  >
                    {copiedId === log.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
