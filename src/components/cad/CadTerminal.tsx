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
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedLogs, setCopiedLogs] = useState(false);
  const logContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new log
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmdInput.trim()) return;
    onExecuteCommand(cmdInput.trim());
    setCmdInput('');
  };

  const handleCopyLogs = () => {
    const text = logs.map((l) => `[${l.timestamp}] [${l.type.toUpperCase()}] ${l.message}`).join('\n');
    navigator.clipboard?.writeText(text);
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 1500);
  };

  return (
    <div
      className={`absolute bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 shadow-2xl flex flex-col transition-all duration-200 ${
        isExpanded ? 'h-80' : 'h-48'
      }`}
    >
      {/* Terminal Title Bar */}
      <div className="bg-slate-900 px-3 py-1.5 border-b border-slate-800 flex items-center justify-between select-none">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-mono font-bold text-xs text-slate-200">
            Survey CAD Console & Calculation Terminal
          </span>
          <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            EPSG:2136
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <button
            onClick={handleCopyLogs}
            className="p-1 rounded hover:bg-slate-800 hover:text-slate-200 transition-colors flex items-center gap-1 text-[10px]"
            title="Copy Calculation Log"
          >
            {copiedLogs ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span className="hidden sm:inline">Copy Log</span>
          </button>
          <button
            onClick={onClearLogs}
            className="p-1 rounded hover:bg-slate-800 hover:text-red-400 transition-colors"
            title="Clear Log"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 rounded hover:bg-slate-800 hover:text-slate-200 transition-colors"
            title={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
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
        className="flex-1 overflow-y-auto p-2.5 font-mono text-[11px] space-y-1 select-text bg-slate-950"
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

      {/* Interactive Command Input Line (AutoCAD style: e.g. TRAV, INV, AREA, OFFSET, SPLIT, HELP) */}
      <form onSubmit={handleSubmit} className="bg-slate-900 px-3 py-1.5 border-t border-slate-800 flex items-center gap-2">
        <span className="text-emerald-400 font-mono font-bold text-xs">CAD&gt;</span>
        <input
          type="text"
          value={cmdInput}
          onChange={(e) => setCmdInput(e.target.value)}
          placeholder="Enter command: TRAV, INV, BOWDITCH, AREA, OFFSET, SPLIT, DXF, ELEV, HELP..."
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
