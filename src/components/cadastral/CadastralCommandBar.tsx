import React, { useState, useRef, useEffect } from 'react';
import {
  MousePointer,
  Hand,
  Magnet,
  Settings2,
  Lock,
  Unlock,
  Move,
  Sliders,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  X,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { SnapSettings } from '../../utils/cadastralPlan';

export type CommandBarPosition = 'top' | 'bottom' | 'left' | 'right';
export type CadastralToolMode = 'select' | 'pan';

export interface CadastralCommandBarProps {
  position: CommandBarPosition;
  isLocked: boolean;
  onToggleLock: () => void;
  onChangePosition: (pos: CommandBarPosition) => void;
  toolMode: CadastralToolMode;
  onSelectToolMode: (mode: CadastralToolMode) => void;
  snapSettings: SnapSettings;
  onUpdateSnapSettings: (updated: Partial<SnapSettings>) => void;
  isGridLocked: boolean;
  onToggleGridLock: () => void;
  isDraggingLayout: boolean;
  onStartDragLayout?: (e: React.MouseEvent) => void;
  layoutShiftX: number;
  layoutShiftY: number;
  onUpdateLayoutShift: (x: number, y: number) => void;
  onResetLayoutShift: () => void;
}

export const CadastralCommandBar: React.FC<CadastralCommandBarProps> = ({
  position,
  isLocked,
  onToggleLock,
  onChangePosition,
  toolMode,
  onSelectToolMode,
  snapSettings,
  onUpdateSnapSettings,
  isGridLocked,
  onToggleGridLock,
  isDraggingLayout,
  onStartDragLayout,
  layoutShiftX,
  layoutShiftY,
  onUpdateLayoutShift,
  onResetLayoutShift,
}) => {
  const [showSnapPopover, setShowSnapPopover] = useState(false);
  const [showMoveBarPopover, setShowMoveBarPopover] = useState(false);
  const [stepDistance, setStepDistance] = useState<number>(10);

  const isVertical = position === 'left' || position === 'right';

  // Close popovers on click outside
  const popoverRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setShowSnapPopover(false);
        setShowMoveBarPopover(false);
      }
    };
    if (showSnapPopover || showMoveBarPopover) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSnapPopover, showMoveBarPopover]);

  return (
    <div
      ref={popoverRef}
      className={`no-print select-none z-30 transition-all duration-200 relative ${
        isVertical
          ? 'h-full flex flex-col items-center justify-between p-2 bg-slate-900/95 backdrop-blur-md border-slate-800 shadow-xl ' +
            (position === 'left' ? 'border-r mr-2' : 'border-l ml-2')
          : 'w-full flex items-center justify-between px-3 py-1.5 bg-slate-900/95 backdrop-blur-md border-slate-800 shadow-lg ' +
            (position === 'bottom' ? 'border-t mt-2' : 'border-b mb-2')
      }`}
    >
      {/* Group 1: Tools (Select & Pan) */}
      <div className={`flex items-center gap-1.5 ${isVertical ? 'flex-col w-full' : ''}`}>
        {/* Select Tool */}
        <button
          type="button"
          onClick={() => onSelectToolMode('select')}
          className={`rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
            isVertical ? 'w-full justify-center p-2' : 'px-2.5 py-1'
          } ${
            toolMode === 'select'
              ? 'bg-amber-500 text-slate-950 shadow-sm font-extrabold ring-1 ring-amber-400'
              : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80'
          }`}
          title="Select Mode: Select elements, move table, beacon labels, and north arrow"
        >
          <MousePointer className="w-3.5 h-3.5" />
          <span className={isVertical ? 'text-[10px]' : ''}>Select</span>
        </button>

        {/* Pan Tool */}
        <button
          type="button"
          onClick={() => onSelectToolMode('pan')}
          className={`rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
            isVertical ? 'w-full justify-center p-2' : 'px-2.5 py-1'
          } ${
            toolMode === 'pan'
              ? 'bg-cyan-500 text-slate-950 shadow-sm font-extrabold ring-1 ring-cyan-400'
              : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80'
          }`}
          title="Pan Mode: Click and drag anywhere on the plan canvas to pan in any direction"
        >
          <Hand className="w-3.5 h-3.5" />
          <span className={isVertical ? 'text-[10px]' : ''}>Pan</span>
        </button>
      </div>

      {/* Divider */}
      <div
        className={`${
          isVertical ? 'w-full h-px my-1.5 bg-slate-800' : 'h-5 w-px mx-1 bg-slate-800 hidden sm:block'
        }`}
      />

      {/* Group 2: Cadastral Alignment & Grid Controls */}
      <div className={`flex items-center gap-1.5 flex-wrap ${isVertical ? 'flex-col w-full' : 'justify-center'}`}>
        {/* Snapping Toggle & Config */}
        <div className={`flex items-center bg-slate-950/80 border border-slate-800 rounded-lg p-0.5 shadow-sm ${isVertical ? 'w-full justify-between' : ''}`}>
          <button
            type="button"
            onClick={() => onUpdateSnapSettings({ enabled: !snapSettings.enabled })}
            className={`px-2 py-1 rounded-md text-[10px] font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer ${
              snapSettings.enabled
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Toggle Smart Magnetic Snapping"
          >
            <Magnet className={`w-3.5 h-3.5 ${snapSettings.enabled ? 'text-slate-950' : 'text-slate-500'}`} />
            <span>Snap: {snapSettings.enabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSnapPopover((prev) => !prev);
              setShowMoveBarPopover(false);
            }}
            className={`p-1 rounded cursor-pointer transition-colors ${
              showSnapPopover
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-amber-300'
            }`}
            title="Configure Snapping Modes & Targets"
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Lock / Unlock Grid Values Toggle */}
        <button
          type="button"
          onClick={onToggleGridLock}
          className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all select-none flex items-center gap-1.5 shadow-sm cursor-pointer ${
            isVertical ? 'w-full justify-center' : ''
          } ${
            isGridLocked
              ? 'bg-amber-500 text-slate-950 border-amber-300 ring-2 ring-amber-400 font-bold'
              : 'bg-slate-800/90 hover:bg-slate-800 text-slate-300 border-slate-700 hover:text-amber-300'
          }`}
          title={isGridLocked ? 'Grid values & layout frame are LOCKED (click to unlock)' : 'Lock grid values and layout frame'}
        >
          {isGridLocked ? (
            <>
              <Lock className="w-3.5 h-3.5 text-slate-950" />
              <span>Grid: LOCKED</span>
            </>
          ) : (
            <>
              <Unlock className="w-3.5 h-3.5 text-slate-400" />
              <span>Grid: Unlocked</span>
            </>
          )}
        </button>

        {/* Drag Layout Frame Button */}
        <button
          type="button"
          onMouseDown={isGridLocked ? undefined : onStartDragLayout}
          disabled={isGridLocked}
          className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all select-none flex items-center gap-1 shadow-sm ${
            isVertical ? 'w-full justify-center' : ''
          } ${
            isGridLocked
              ? 'bg-slate-900/50 text-slate-500 border-slate-800 cursor-not-allowed opacity-60'
              : isDraggingLayout
              ? 'bg-amber-500 text-slate-950 border-amber-300 ring-2 ring-amber-400 cursor-grabbing'
              : 'bg-slate-800/90 hover:bg-slate-800 text-amber-300 border-amber-500/40 cursor-grab'
          }`}
          title={
            isGridLocked
              ? 'Unlock grid values to drag or reposition layout frame'
              : 'Click and drag to freely reposition the grid layout frame on the sheet (ground coordinates stay locked)'
          }
        >
          {isGridLocked ? (
            <Lock className="w-3 h-3 text-slate-500" />
          ) : (
            <Move className={`w-3 h-3 ${isDraggingLayout ? 'animate-bounce' : 'text-amber-400'}`} />
          )}
          <span>{isGridLocked ? 'Frame Locked' : isDraggingLayout ? 'Dragging...' : 'Drag Frame'}</span>
          {(layoutShiftX !== 0 || layoutShiftY !== 0) && (
            <span className="text-[9px] px-1 py-0.2 rounded bg-amber-400/20 text-amber-300 font-sans">
              X:{layoutShiftX} Y:{layoutShiftY}
            </span>
          )}
        </button>

        {/* Move Bar / Layout Sliders Popover Toggle */}
        <button
          type="button"
          onClick={() => {
            setShowMoveBarPopover((prev) => !prev);
            setShowSnapPopover(false);
          }}
          className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all select-none flex items-center gap-1 shadow-sm cursor-pointer ${
            isVertical ? 'w-full justify-center' : ''
          } ${
            showMoveBarPopover
              ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md'
              : 'bg-slate-800/90 hover:bg-slate-800 text-slate-200 border-slate-700 hover:text-amber-300'
          }`}
          title="Open Layout Sliders and Step Distance Pop-up tool"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Move Bar</span>
        </button>

        {/* Quick Reset if Shifted */}
        {(layoutShiftX !== 0 || layoutShiftY !== 0) && (
          <button
            type="button"
            onClick={onResetLayoutShift}
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-amber-300 border border-slate-700 transition-colors cursor-pointer"
            title="Reset layout shift to center (0, 0)"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Divider */}
      <div
        className={`${
          isVertical ? 'w-full h-px my-1.5 bg-slate-800' : 'h-5 w-px mx-1 bg-slate-800 hidden sm:block'
        }`}
      />

      {/* Group 3: Command Bar Lock & Reposition Controls */}
      <div className={`flex items-center gap-1.5 ${isVertical ? 'flex-col w-full' : ''}`}>
        {/* Lock / Unlock Command Bar */}
        <button
          type="button"
          onClick={onToggleLock}
          className={`px-2 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 transition-all cursor-pointer ${
            isVertical ? 'w-full justify-center' : ''
          } ${
            isLocked
              ? 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 ring-1 ring-emerald-400/50'
          }`}
          title={
            isLocked
              ? 'Command Bar is LOCKED. Click to unlock to reposition to Top, Bottom, Left, or Right'
              : 'Command Bar is UNLOCKED. Click Top, Bottom, Left, or Right to dock, then lock it'
          }
        >
          {isLocked ? (
            <>
              <Lock className="w-3 h-3 text-amber-400" />
              <span>Locked</span>
            </>
          ) : (
            <>
              <Unlock className="w-3 h-3 text-emerald-400 animate-pulse" />
              <span className="font-extrabold">Unlocked</span>
            </>
          )}
        </button>

        {/* Reposition Buttons (Shown when unlocked, or compact indicators) */}
        {!isLocked && (
          <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 gap-0.5">
            <button
              type="button"
              onClick={() => onChangePosition('top')}
              className={`p-1 rounded text-[9px] font-bold transition-all cursor-pointer ${
                position === 'top'
                  ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Dock Command Bar at Top"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangePosition('bottom')}
              className={`p-1 rounded text-[9px] font-bold transition-all cursor-pointer ${
                position === 'bottom'
                  ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Dock Command Bar at Bottom"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangePosition('left')}
              className={`p-1 rounded text-[9px] font-bold transition-all cursor-pointer ${
                position === 'left'
                  ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Dock Command Bar at Left"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangePosition('right')}
              className={`p-1 rounded text-[9px] font-bold transition-all cursor-pointer ${
                position === 'right'
                  ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Dock Command Bar at Right"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Popover 1: Smart Snapping Targets Popover (Anchored to Command Bar, OUTSIDE the Sheet) */}
      {showSnapPopover && (
        <div
          className={`absolute z-50 bg-slate-900/98 backdrop-blur-md border border-emerald-500/50 rounded-xl p-3 shadow-2xl space-y-2 text-slate-200 text-xs w-64 animate-in fade-in duration-100 ${
            position === 'bottom'
              ? 'bottom-full mb-2 left-4'
              : position === 'left'
              ? 'left-full ml-2 top-10'
              : position === 'right'
              ? 'right-full mr-2 top-10'
              : 'top-full mt-2 left-20'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-[11px]">
              <Magnet className="w-3.5 h-3.5" />
              <span>Smart Snapping Targets</span>
            </div>
            <button
              type="button"
              onClick={() => setShowSnapPopover(false)}
              className="text-slate-400 hover:text-slate-200 p-0.5 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() =>
                onUpdateSnapSettings({ snapToGridIntersections: !snapSettings.snapToGridIntersections })
              }
              className={`px-2 py-1 rounded text-[10px] font-mono flex items-center justify-between border cursor-pointer ${
                snapSettings.snapToGridIntersections
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <span>[+] Grid Cross</span>
              {snapSettings.snapToGridIntersections && <Check className="w-3 h-3 text-amber-400" />}
            </button>

            <button
              type="button"
              onClick={() => onUpdateSnapSettings({ snapToCorners: !snapSettings.snapToCorners })}
              className={`px-2 py-1 rounded text-[10px] font-mono flex items-center justify-between border cursor-pointer ${
                snapSettings.snapToCorners
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 font-bold'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <span>[●] Plot Corner</span>
              {snapSettings.snapToCorners && <Check className="w-3 h-3 text-cyan-400" />}
            </button>

            <button
              type="button"
              onClick={() => onUpdateSnapSettings({ snapToMidpoints: !snapSettings.snapToMidpoints })}
              className={`px-2 py-1 rounded text-[10px] font-mono flex items-center justify-between border cursor-pointer ${
                snapSettings.snapToMidpoints
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <span>[▲] Midpoint</span>
              {snapSettings.snapToMidpoints && <Check className="w-3 h-3 text-emerald-400" />}
            </button>

            <button
              type="button"
              onClick={() => onUpdateSnapSettings({ snapToGridLines: !snapSettings.snapToGridLines })}
              className={`px-2 py-1 rounded text-[10px] font-mono flex items-center justify-between border cursor-pointer ${
                snapSettings.snapToGridLines
                  ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 font-bold'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              <span>[—] Grid Line</span>
              {snapSettings.snapToGridLines && <Check className="w-3 h-3 text-sky-400" />}
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[10px] text-slate-400">
            <span>Radius:</span>
            <div className="flex gap-1">
              {[12, 18, 25].map((tol) => (
                <button
                  key={tol}
                  type="button"
                  onClick={() => onUpdateSnapSettings({ tolerance: tol })}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono cursor-pointer ${
                    snapSettings.tolerance === tol
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {tol}px
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Popover 2: Layout Positioning & Move Bar (Anchored to Command Bar, OUTSIDE the Sheet) */}
      {showMoveBarPopover && (
        <div
          className={`absolute z-50 bg-slate-900/98 backdrop-blur-md border border-amber-500/50 rounded-2xl p-4 shadow-2xl space-y-3.5 text-slate-200 w-80 animate-in fade-in zoom-in-95 duration-150 ${
            position === 'bottom'
              ? 'bottom-full mb-2 right-4'
              : position === 'left'
              ? 'left-full ml-2 top-20'
              : position === 'right'
              ? 'right-full mr-2 top-20'
              : 'top-full mt-2 right-20'
          }`}
        >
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
              onClick={() => setShowMoveBarPopover(false)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Interactive Sliders / Move Bars */}
          <div className="space-y-3 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
            {/* Horizontal Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-300 flex items-center gap-1">
                  <ArrowLeft className="w-3 h-3 text-amber-400" />
                  Horizontal (Left ↔ Right)
                  <ArrowRight className="w-3 h-3 text-amber-400" />
                </span>
                <span className="font-mono text-amber-400 font-bold text-[10px]">
                  {layoutShiftX > 0
                    ? `+${layoutShiftX}px (Right)`
                    : layoutShiftX < 0
                    ? `${layoutShiftX}px (Left)`
                    : '0px (Center)'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateLayoutShift(layoutShiftX - stepDistance, layoutShiftY)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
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
                  onChange={(e) => onUpdateLayoutShift(Number(e.target.value), layoutShiftY)}
                  className="flex-1 accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => onUpdateLayoutShift(layoutShiftX + stepDistance, layoutShiftY)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
                  title="Move Right"
                >
                  +
                </button>
              </div>
            </div>

            {/* Vertical Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-300 flex items-center gap-1">
                  <ArrowUp className="w-3 h-3 text-cyan-400" />
                  Vertical (Up ↕ Down)
                  <ArrowDown className="w-3 h-3 text-cyan-400" />
                </span>
                <span className="font-mono text-cyan-400 font-bold text-[10px]">
                  {layoutShiftY > 0
                    ? `+${layoutShiftY}px (Up)`
                    : layoutShiftY < 0
                    ? `${layoutShiftY}px (Down)`
                    : '0px (Center)'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateLayoutShift(layoutShiftX, layoutShiftY - stepDistance)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
                  title="Move Down"
                >
                  -
                </button>
                <input
                  type="range"
                  min={-160}
                  max={160}
                  step={1}
                  value={layoutShiftY}
                  onChange={(e) => onUpdateLayoutShift(layoutShiftX, Number(e.target.value))}
                  className="flex-1 accent-cyan-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => onUpdateLayoutShift(layoutShiftX, layoutShiftY + stepDistance)}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 border border-slate-700 cursor-pointer"
                  title="Move Up"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Quick Step Buttons */}
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>Step Size:</span>
            <div className="flex gap-1">
              {[5, 10, 20, 50].map((dist) => (
                <button
                  key={dist}
                  type="button"
                  onClick={() => setStepDistance(dist)}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono cursor-pointer ${
                    stepDistance === dist
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {dist}px
                </button>
              ))}
            </div>
          </div>

          {/* Framing Presets */}
          <div className="pt-1 border-t border-slate-800 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateLayoutShift(0, 0)}
              className="flex-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-medium transition-colors cursor-pointer text-center"
            >
              Balanced (0,0)
            </button>
            <button
              type="button"
              onClick={() => onUpdateLayoutShift(0, 45)}
              className="flex-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-medium transition-colors cursor-pointer text-center"
            >
              Top Room (+45)
            </button>
            <button
              type="button"
              onClick={() => onUpdateLayoutShift(0, -45)}
              className="flex-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[10px] font-medium transition-colors cursor-pointer text-center"
            >
              Bottom Room (-45)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
