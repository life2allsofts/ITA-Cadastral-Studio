import React, { useState, useRef, useEffect } from 'react';
import {
  Terminal,
  X,
  Maximize2,
  Minimize2,
  Trash2,
  Copy,
  Check,
  Send,
  Sparkles,
  ChevronUp,
  ChevronDown,
  GripHorizontal,
  Move,
  Pin,
  PinOff,
} from 'lucide-react';
import { TerminalLogEntry } from '../../types/cadSurveyTypes';

interface CadTerminalProps {
  logs: TerminalLogEntry[];
  isOpen: boolean;
  onClose: () => void;
  onClearLogs: () => void;
  onExecuteCommand: (command: string) => void;
}

export const CadTerminal: React.FC<CadTerminalProps> = ({
  logs,
  isOpen,
  onClose,
  onClearLogs,
  onExecuteCommand,
}) => {
  const [cmdInput, setCmdInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [copiedLogs, setCopiedLogs] = useState(false);
  const [isFloating, setIsFloating] = useState(false);

  // Height resizing state (docked mode)
  const [height, setHeight] = useState<number>(200);
  const [isResizing, setIsResizing] = useState(false);
  const resizeStartY = useRef(0);
  const resizeStartHeight = useRef(200);

  // Floating position state (undocked mode)
  const [floatingPos, setFloatingPos] = useState({ x: 100, y: 100 });
  const [isDraggingFloating, setIsDraggingFloating] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });

  const logContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new log
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  // Handle vertical resizing (up and down)
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizing) {
        const delta = resizeStartY.current - e.clientY;
        const newHeight = Math.min(Math.max(resizeStartHeight.current + delta, 100), window.innerHeight * 0.75);
        setHeight(newHeight);
      }
      if (isDraggingFloating) {
        setFloatingPos({
          x: Math.max(10, Math.min(window.innerWidth - 450, e.clientX - dragOffset.current.x)),
          y: Math.max(10, Math.min(window.innerHeight - 300, e.clientY - dragOffset.current.y)),
        });
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      setIsDraggingFloating(false);
    };

    if (isResizing || isDraggingFloating) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, isDraggingFloating]);

  if (!isOpen) return null;

  const handleStartResize = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    resizeStartY.current = e.clientY;
    resizeStartHeight.current = height;
  };

  const handleStartDragFloating = (e: React.MouseEvent) => {
    if (isFloating) {
      setIsDraggingFloating(true);
      dragOffset.current = {
        x: e.clientX - floatingPos.x,
        y: e.clientY - floatingPos.y,
      };
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmdInput.trim()) return;
    const cmd = cmdInput.trim();
    onExecuteCommand(cmd);
    setHistory((prev) => [...prev, cmd]);
    setHistoryIdx(-1);
    setCmdInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0) {
        const nextIdx = historyIdx === -1 ? history.length - 1 : Math.max(0, historyIdx - 1);
        setHistoryIdx(nextIdx);
        setCmdInput(history[nextIdx] || '');
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx !== -1) {
        const nextIdx = historyIdx + 1;
        if (nextIdx >= history.length) {
          setHistoryIdx(-1);
          setCmdInput('');
        } else {
          setHistoryIdx(nextIdx);
          setCmdInput(history[nextIdx] || '');
        }
      }
    }
  };

  const handleCopyLogs = () => {
    const text = logs.map((l) => `[${l.timestamp}] [${l.type.toUpperCase()}] ${l.message}`).join('\n');
    navigator.clipboard?.writeText(text);
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 1500);
  };

  // Render floating vs docked styling
  const containerStyle: React.CSSProperties = isFloating
    ? {
        position: 'fixed',
        left: `${floatingPos.x}px`,
        top: `${floatingPos.y}px`,
        width: '500px',
        height: `${height}px`,
        zIndex: 50,
      }
    : {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: `${height}px`,
        zIndex: 40,
      };

  return (
    <div
      style={containerStyle}
      className={`bg-slate-950/95 backdrop-blur-md border border-slate-800 shadow-2xl flex flex-col transition-shadow ${
        isFloating ? 'rounded-2xl overflow-hidden' : 'border-t'
      }`}
    >
      {/* Resizer Handle Bar (Adjust up/down) */}
      {!isFloating && (
        <div
          onMouseDown={handleStartResize}
          className="h-2 w-full bg-slate-900/90 hover:bg-amber-500/50 cursor-ns-resize flex items-center justify-center transition-colors group"
          title="Drag up/down to adjust terminal height"
        >
          <GripHorizontal className="w-6 h-3 text-slate-600 group-hover:text-amber-300" />
        </div>
      )}

      {/* Terminal Title Bar */}
      <div
        onMouseDown={handleStartDragFloating}
        className={`bg-slate-900 px-3 py-1.5 border-b border-slate-800 flex items-center justify-between select-none ${
          isFloating ? 'cursor-move' : ''
        }`}
      >
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-mono font-bold text-xs text-slate-200">
            CAD Survey Console & Command Terminal
          </span>
          <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            EPSG:2136
          </span>
          {isFloating && <span className="text-[10px] text-amber-400 font-bold">(Floating)</span>}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <button
            onClick={handleCopyLogs}
            className="p-1 rounded hover:bg-slate-800 hover:text-slate-200 transition-colors flex items-center gap-1 text-[10px]"
            title="Copy Calculation Log"
          >
            {copiedLogs ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span className="hidden sm:inline">Copy</span>
          </button>
          <button
            onClick={onClearLogs}
            className="p-1 rounded hover:bg-slate-800 hover:text-red-400 transition-colors"
            title="Clear Log"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsFloating(!isFloating)}
            className="p-1 rounded hover:bg-slate-800 hover:text-cyan-300 transition-colors"
            title={isFloating ? 'Dock to bottom' : 'Undock (Movable)'}
          >
            {isFloating ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setHeight(height > 250 ? 150 : 350)}
            className="p-1 rounded hover:bg-slate-800 hover:text-slate-200 transition-colors"
            title={height > 250 ? 'Shrink' : 'Expand'}
          >
            {height > 250 ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-800 hover:text-white transition-colors"
            title="Close Terminal"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Log Output Area */}
      <div
        ref={logContainerRef}
        className="flex-1 overflow-y-auto p-2.5 font-mono text-[11px] space-y-1 select-text bg-slate-950/90"
      >
        {logs.map((log) => {
          let badgeColor = 'text-slate-400 bg-slate-800';
          if (log.type === 'cogo') badgeColor = 'text-emerald-400 bg-emerald-500/20';
          if (log.type === 'success') badgeColor = 'text-green-400 bg-green-500/20';
          if (log.type === 'error') badgeColor = 'text-red-400 bg-red-500/20';
          if (log.type === 'warn') badgeColor = 'text-amber-400 bg-amber-500/20';
          if (log.type === 'cmd') badgeColor = 'text-cyan-400 bg-cyan-500/20';

          return (
            <div key={log.id} className="flex items-start gap-2 leading-relaxed">
              <span className="text-slate-600 shrink-0 text-[10px]">{log.timestamp}</span>
              <span className={`px-1 py-0.2 rounded text-[9px] font-bold uppercase shrink-0 ${badgeColor}`}>
                {log.type}
              </span>
              <span className="text-slate-200 break-words">{log.message}</span>
            </div>
          );
        })}
      </div>

      {/* Interactive Command Input Line (AutoCAD style: e.g. TRAV, INV, MOVE, COPY, ROTATE, TRIM, EXTEND, AREA, OFFSET, SPLIT, HELP) */}
      <form onSubmit={handleSubmit} className="bg-slate-900 px-3 py-1.5 border-t border-slate-800 flex items-center gap-2">
        <span className="text-emerald-400 font-mono font-bold text-xs">CAD&gt;</span>
        <input
          type="text"
          value={cmdInput}
          onChange={(e) => setCmdInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Command: TRAV, INV, MOVE, COPY, ROTATE, TRIM, EXTEND, OFFSET, SPLIT, JOIN, AREA, DXF, HELP..."
          className="flex-1 bg-transparent text-xs text-slate-100 font-mono focus:outline-none placeholder:text-slate-600"
        />
        <button
          type="submit"
          className="px-2 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors"
        >
          <Send className="w-3 h-3" />
          <span>Run</span>
        </button>
      </form>
    </div>
  );
};
