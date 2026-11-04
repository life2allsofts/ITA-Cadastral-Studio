import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Plus, GripHorizontal, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw, LayoutGrid, SlidersHorizontal, Maximize2, Minimize2 } from 'lucide-react';
import { InlineText } from './InlineText';
import {
  CadastralPlanConfig,
  CadastralBoundaryScheduleRow,
  formatBearingCustom,
  formatDistanceCustom,
  formatBearingDMS,
  formatDistanceFt,
  getPaperScaleRatio,
  isControlStationName,
  CadastralCanvasLayout,
} from '../../utils/cadastralPlan';

interface CadastralPlanDataTableProps {
  config: CadastralPlanConfig;
  boundarySchedule: CadastralBoundaryScheduleRow[];
  showEditHints: boolean;
  onRenameBeacon: (beaconId: string, newName: string) => void;
  onAddTableColumn: () => void;
  onAddTableRow: () => void;
  onUpdateCustomRowCell: (rowId: string, field: string, value: string) => void;
  onUpdateTieLineBeacon: (idx: number, field: 'beaconFrom' | 'beaconTo', value: string) => void;
  onUpdateTieLineCustomValue: (idx: number, colId: string, value: string) => void;
  onUpdateScheduleCustomValue: (row: CadastralBoundaryScheduleRow, colId: string, value: string) => void;
  onTableMouseDown?: (e: React.MouseEvent) => void;
  onUpdateConfig?: (updated: Partial<CadastralPlanConfig>) => void;
  layoutMetrics?: CadastralCanvasLayout;
}

type CornerHandle = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export const CadastralPlanDataTable: React.FC<CadastralPlanDataTableProps> = ({
  config,
  boundarySchedule,
  showEditHints,
  layoutMetrics,
  onRenameBeacon,
  onAddTableColumn,
  onAddTableRow,
  onUpdateCustomRowCell,
  onUpdateTieLineBeacon,
  onUpdateTieLineCustomValue,
  onUpdateScheduleCustomValue,
  onTableMouseDown,
  onUpdateConfig,
}) => {
  const [showPlacementMenu, setShowPlacementMenu] = useState(false);
  const [showFormatMenu, setShowFormatMenu] = useState(false);
  const [isCompactWidth, setIsCompactWidth] = useState(false);

  const sf = getPaperScaleRatio(config.paperSize);

  // Total column count including base 6 columns plus any user-added custom columns
  const customColsCount = config.customColumns?.length || 0;
  const totalColumns = 6 + customColsCount;

  // Filter boundary schedule if control stations tie-in is turned off
  const displaySchedule = useMemo(() => {
    if (config.includeControlInPlanData === false) {
      return boundarySchedule.filter(
        (row) => !isControlStationName(row.beaconFrom, config) && !isControlStationName(row.beaconTo, config)
      );
    }
    return boundarySchedule;
  }, [boundarySchedule, config]);

  // Total row count
  const totalRows =
    (config.includeControlInPlanData !== false ? (config.tieLines?.length || 0) : 0) +
    displaySchedule.length +
    (config.customRows?.length || 0);

  // Standard table base width: strictly 900 feet in canvas coordinates (fits perfectly within two 1,000 ft grid lines)
  const standard900FtWidth = layoutMetrics
    ? Math.round(900 * layoutMetrics.pxPerFoot)
    : (isCompactWidth ? 280 : 330) * sf;

  // Table Text Height (Default: 10 in statutory CAD survey units, v3.3.5)
  const tableTextHeight = config.tableTextHeight !== undefined && config.tableTextHeight > 0
    ? config.tableTextHeight
    : 10;
  const textHeightRatio = tableTextHeight / 10;
  // Exceeds standard size when user increases text height beyond default 10
  const isTextHeightExceeded = tableTextHeight > 10;

  // When text height exceeds default 10 (exceeds current column/row size), automatically adjust table and column widths
  const autoExpandedWidth = Math.round(standard900FtWidth * (1 + (textHeightRatio - 1) * 0.72));
  const currentTableWidth = config.tableCustomWidth !== undefined
    ? (isTextHeightExceeded ? Math.max(config.tableCustomWidth, autoExpandedWidth) : config.tableCustomWidth)
    : (isTextHeightExceeded ? autoExpandedWidth : standard900FtWidth);

  // Auto-placement: Centered horizontally between two grid lines, placed at top or below parcel depending on clearance
  const defaultPlacement = useMemo(() => {
    if (!layoutMetrics) {
      return {
        x: Math.round(25 * sf),
        y: Math.round(6 * sf),
      };
    }

    const { toSvgX, toSvgY, fromSvgX, gridLeft, gridRight, gridTop, gridBottom, gridInnerWidth, pxPerFoot } = layoutMetrics;
    const targetW = currentTableWidth;

    const interval = config.gridInterval || 1000;
    const eastings = config.beacons && config.beacons.length > 0
      ? config.beacons.map((b) => b.eastingFt)
      : [fromSvgX(gridLeft + gridInnerWidth / 2)];
    const plotCenterE = (Math.min(...eastings) + Math.max(...eastings)) / 2;
    const eMin = fromSvgX(gridLeft);
    const eMax = fromSvgX(gridRight);

    // Find the 1,000 ft grid interval framing the parcel
    let cellEStart = Math.floor((plotCenterE - eMin) / interval) * interval + eMin;
    if (cellEStart < eMin) cellEStart = eMin;
    if (cellEStart + interval > eMax) cellEStart = Math.max(eMin, eMax - interval);
    const cellEEnd = cellEStart + interval;

    const cellLeftSvgX = toSvgX(cellEStart);
    const cellRightSvgX = toSvgX(cellEEnd);
    const cellWidthSvg = Math.abs(cellRightSvgX - cellLeftSvgX);

    // Centered horizontally between the two grid lines: exactly 50 ft inside each grid line
    const targetLeft = Math.round(cellLeftSvgX + (cellWidthSvg - targetW) / 2);

    const estimatedH = Math.round((34 + totalRows * 13.5) * sf * (config.tableCustomScale || 1.0) * (isTextHeightExceeded ? textHeightRatio : 1.0));
    const clearance = Math.max(18, 22 * sf);

    if (config.beacons && config.beacons.length >= 2) {
      const beaconYs = config.beacons.map((b) => toSvgY(b.northingFt));
      const plotTopY = Math.min(...beaconYs);    // Top of parcel in SVG
      const plotBottomY = Math.max(...beaconYs); // Bottom of parcel in SVG

      const spaceAbove = plotTopY - gridTop;
      const spaceBelow = gridBottom - plotBottomY;

      // Place table at top of parcel or below parcel within the two grid lines
      if (spaceAbove >= estimatedH + clearance || spaceAbove >= spaceBelow) {
        return {
          x: targetLeft,
          y: Math.round(gridTop + 8 * sf),
        };
      } else {
        return {
          x: targetLeft,
          y: Math.round(plotBottomY + clearance),
        };
      }
    }

    return {
      x: targetLeft,
      y: Math.round(gridTop + 8 * sf),
    };
  }, [layoutMetrics, config.beacons, config.gridInterval, currentTableWidth, config.tableCustomScale, sf, totalRows, isTextHeightExceeded, textHeightRatio]);

  const defaultTableLeft = defaultPlacement.x;
  const defaultTableTop = defaultPlacement.y;

  // Position: either custom moved {x, y} or default centered within the two grid lines
  const curPos = config.tablePosition || { x: defaultTableLeft, y: defaultTableTop };
  const posStyle: React.CSSProperties = {
    position: 'absolute',
    left: `${curPos.x}px`,
    top: `${curPos.y}px`,
    transform: 'none',
    width: `${Math.round(currentTableWidth)}px`,
    maxWidth: isTextHeightExceeded ? 'none' : `${Math.round(currentTableWidth)}px`,
    minWidth: `${Math.round(currentTableWidth)}px`,
    boxSizing: 'border-box',
  };

  // Active corner resizing state
  const [isResizing, setIsResizing] = useState<CornerHandle | null>(null);
  const resizeStartRef = useRef<{
    corner: CornerHandle;
    startX: number;
    startY: number;
    startWidth: number;
    startPosX: number;
    startPosY: number;
  } | null>(null);

  const distanceDecimals = config.tableDistanceDecimals !== undefined ? config.tableDistanceDecimals : 1;
  const bearingFormat = config.tableBearingFormat || 'dm';
  const bearingDecimals = config.tableBearingDecimals !== undefined ? config.tableBearingDecimals : (bearingFormat === 'dm' ? 0 : 1);
  const showDistanceUnit = config.tableDistanceShowUnit === true;

  const containerRef = useRef<HTMLDivElement>(null);

  // Dynamic automatic font and padding scaling:
  // When user reduces or pulls the table width (e.g. to fit within two 1000ft grid cells),
  // scaleFactor automatically scales font size, padding, and text height proportionally.
  const dynamicScaleFactor = useMemo(() => {
    if (config.tableCustomScale !== undefined) {
      return Math.max(0.35, Math.min(2.0, config.tableCustomScale));
    }
    const widthRatio = currentTableWidth / (330 * sf);
    return Math.max(0.35, Math.min(2.0, widthRatio));
  }, [config.tableCustomScale, currentTableWidth, sf]);

  const fontSizeStyle = useMemo(() => {
    // Crisp compact font sizing and narrow padding so all 6 statutory columns fit neatly in 900 ft
    const baseFontSize = totalColumns >= 8 || totalRows >= 8 ? 5.8 : 6.4;
    // When text height is increased, scale font size proportionally
    const effectiveBaseFontSize = baseFontSize * (isTextHeightExceeded ? textHeightRatio : 1.0);
    const basePaddingY = 1.0;
    const basePaddingX = 1.5;

    const scaledFontSize = Math.max(3.6, Math.min(18.0, Number((effectiveBaseFontSize * sf * dynamicScaleFactor).toFixed(2))));
    
    // Automatically adjust row padding and line height when text height exceeds current column/row size
    const scaledPaddingY = isTextHeightExceeded
      ? Math.max(0.4, Math.min(4.5, Number((basePaddingY * sf * dynamicScaleFactor * (1 + (textHeightRatio - 1) * 0.75)).toFixed(2))))
      : Math.max(0.2, Math.min(1.6, Number((basePaddingY * sf * dynamicScaleFactor).toFixed(2))));
      
    const scaledPaddingX = isTextHeightExceeded
      ? Math.max(0.6, Math.min(5.0, Number((basePaddingX * sf * dynamicScaleFactor * (1 + (textHeightRatio - 1) * 0.55)).toFixed(2))))
      : Math.max(0.4, Math.min(2.0, Number((basePaddingX * sf * dynamicScaleFactor).toFixed(2))));
      
    const scaledLineHeight = isTextHeightExceeded
      ? Math.max(1.15, Math.min(1.4, 1.25 * dynamicScaleFactor))
      : Math.max(1.05, Math.min(1.25, 1.15 * dynamicScaleFactor));
      
    const headerTitleSize = Math.max(4.6, Math.min(16.0, Number((7.8 * sf * dynamicScaleFactor * (isTextHeightExceeded ? Math.max(1, textHeightRatio * 0.85) : 1)).toFixed(2))));

    return {
      fontSize: `${scaledFontSize}px`,
      lineHeight: `${scaledLineHeight.toFixed(2)}`,
      padding: `${scaledPaddingY}px ${scaledPaddingX}px`,
      letterSpacing: isTextHeightExceeded ? 'normal' : '-0.025em',
      headerTitleSize: `${headerTitleSize}px`,
      controlsScale: Math.max(0.65, Math.min(1.0, dynamicScaleFactor)),
    };
  }, [totalColumns, totalRows, sf, dynamicScaleFactor, isTextHeightExceeded, textHeightRatio]);

  // Corner resize mouse down & touch start handler
  const handleCornerResizeMouseDown = (corner: CornerHandle, e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if ('preventDefault' in e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    setIsResizing(corner);

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const el = containerRef.current;
    const renderedLeft = el ? el.offsetLeft : curPos.x;
    const renderedTop = el ? el.offsetTop : curPos.y;

    resizeStartRef.current = {
      corner,
      startX: clientX,
      startY: clientY,
      startWidth: currentTableWidth,
      startPosX: config.tablePosition ? config.tablePosition.x : renderedLeft,
      startPosY: config.tablePosition ? config.tablePosition.y : renderedTop,
    };
  };

  // Listen to window mousemove/touchmove and mouseup/touchend while resizing corners
  useEffect(() => {
    if (!isResizing) return;

    const handlePointerMove = (clientX: number, clientY: number) => {
      if (!resizeStartRef.current || !onUpdateConfig) return;
      const { corner, startX, startY, startWidth, startPosX, startPosY } = resizeStartRef.current;
      const dx = clientX - startX;
      const dy = clientY - startY;

      let newWidth = startWidth;
      let newPosX = startPosX;
      let newPosY = startPosY;

      // Min width: down to 180 * sf so it can comfortably fit within two 1,000 ft grid cells (~200px - 330px)
      // Max width: up to 850 * sf
      const minW = Math.max(160, 180 * sf);
      const maxW = Math.max(750, 850 * sf);

      if (corner === 'top-right') {
        // Pulling right (dx > 0) or up (dy < 0) enlarges.
        // Pulling left (dx < 0) or down (dy > 0) shrinks.
        const delta = Math.abs(dx) >= Math.abs(dy) ? dx : -dy * 1.2;
        newWidth = Math.max(minW, Math.min(maxW, startWidth + delta));
        newPosX = startPosX;
        newPosY = startPosY;
      } else if (corner === 'bottom-right') {
        // Pulling right (dx > 0) or down (dy > 0) enlarges.
        // Pulling left (dx < 0) or up (dy < 0) shrinks.
        const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy * 1.2;
        newWidth = Math.max(minW, Math.min(maxW, startWidth + delta));
        newPosX = startPosX;
        newPosY = startPosY;
      } else if (corner === 'top-left') {
        // Pulling left (dx < 0) or up (dy < 0) enlarges.
        // Pulling right (dx > 0) or down (dy > 0) shrinks.
        const delta = Math.abs(dx) >= Math.abs(dy) ? -dx : -dy * 1.2;
        newWidth = Math.max(minW, Math.min(maxW, startWidth + delta));
        newPosX = startPosX + (startWidth - newWidth);
        newPosY = startPosY;
      } else if (corner === 'bottom-left') {
        // Pulling left (dx < 0) or down (dy > 0) enlarges.
        // Pulling right (dx > 0) or up (dy < 0) shrinks.
        const delta = Math.abs(dx) >= Math.abs(dy) ? -dx : dy * 1.2;
        newWidth = Math.max(minW, Math.min(maxW, startWidth + delta));
        newPosX = startPosX + (startWidth - newWidth);
        newPosY = startPosY;
      }

      const calculatedScale = Number((newWidth / (480 * sf)).toFixed(3));

      onUpdateConfig({
        tableCustomWidth: Math.round(newWidth),
        tableCustomScale: calculatedScale,
        tablePosition: { x: Math.round(newPosX), y: Math.round(newPosY) },
      });
    };

    const handleMouseMove = (e: MouseEvent) => {
      handlePointerMove(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches && e.touches.length > 0) {
        handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handlePointerEnd = () => {
      setIsResizing(null);
      resizeStartRef.current = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handlePointerEnd);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('touchend', handlePointerEnd);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handlePointerEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handlePointerEnd);
    };
  }, [isResizing, onUpdateConfig, sf]);

  const handleNudge = (dx: number, dy: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onUpdateConfig) return;
    const newX = curPos.x + dx;
    const newY = curPos.y + dy;
    onUpdateConfig({ tablePosition: { x: newX, y: newY } });
  };

  const handleSetPreset = (x: number, y: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onUpdateConfig) return;
    onUpdateConfig({ tablePosition: { x, y } });
    setShowPlacementMenu(false);
  };

  // Automatic Fit inside two 1,000 ft grid cells preset (900 ft wide table)
  const handleFitTwoGrids = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onUpdateConfig) return;
    const targetWidth = layoutMetrics
      ? Math.round(900 * layoutMetrics.pxPerFoot)
      : Math.round(330 * sf);
    const targetScale = Number((targetWidth / (480 * sf)).toFixed(2));
    onUpdateConfig({
      tableCustomWidth: targetWidth,
      tableCustomScale: targetScale,
      tablePosition: undefined, // Reset to auto position centered between 2 grid lines
    });
    setShowPlacementMenu(false);
  };

  return (
    <div
      ref={containerRef}
      style={posStyle}
      className="bg-white/95 border-[1.5px] border-black p-1 shadow-sm max-w-[96%] z-20 group relative select-none"
    >
      {/* Corner Resize Handles (Hidden in Print) - Adjustable from Top-Right or Any Corner (v3.3.2) */}
      <div className="no-print">
        {/* Top-Right Corner Handle (Primary pull corner) */}
        <div
          data-testid="corner-handle-top-right"
          onMouseDown={(e) => handleCornerResizeMouseDown('top-right', e)}
          onTouchStart={(e) => handleCornerResizeMouseDown('top-right', e)}
          className={`absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-sm bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-300 border-2 border-white shadow-md cursor-nesw-resize z-30 transition-transform ${
            isResizing === 'top-right' ? 'scale-125 ring-2 ring-cyan-300' : 'hover:scale-125'
          }`}
          title="Click and pull top-right corner to adjust table size & text height (v3.3.2)"
        />

        {/* Top-Left Corner Handle */}
        <div
          data-testid="corner-handle-top-left"
          onMouseDown={(e) => handleCornerResizeMouseDown('top-left', e)}
          onTouchStart={(e) => handleCornerResizeMouseDown('top-left', e)}
          className={`absolute -top-1.5 -left-1.5 w-3.5 h-3.5 rounded-sm bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-300 border-2 border-white shadow-md cursor-nwse-resize z-30 transition-transform ${
            isResizing === 'top-left' ? 'scale-125 ring-2 ring-cyan-300' : 'hover:scale-125'
          }`}
          title="Click and pull top-left corner to adjust table size & text height (v3.3.2)"
        />

        {/* Bottom-Right Corner Handle */}
        <div
          data-testid="corner-handle-bottom-right"
          onMouseDown={(e) => handleCornerResizeMouseDown('bottom-right', e)}
          onTouchStart={(e) => handleCornerResizeMouseDown('bottom-right', e)}
          className={`absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-sm bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-300 border-2 border-white shadow-md cursor-nwse-resize z-30 transition-transform ${
            isResizing === 'bottom-right' ? 'scale-125 ring-2 ring-cyan-300' : 'hover:scale-125'
          }`}
          title="Click and pull bottom-right corner to adjust table size & text height (v3.3.2)"
        />

        {/* Bottom-Left Corner Handle */}
        <div
          data-testid="corner-handle-bottom-left"
          onMouseDown={(e) => handleCornerResizeMouseDown('bottom-left', e)}
          onTouchStart={(e) => handleCornerResizeMouseDown('bottom-left', e)}
          className={`absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 rounded-sm bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-300 border-2 border-white shadow-md cursor-nesw-resize z-30 transition-transform ${
            isResizing === 'bottom-left' ? 'scale-125 ring-2 ring-cyan-300' : 'hover:scale-125'
          }`}
          title="Click and pull bottom-left corner to adjust table size & text height (v3.3.2)"
        />

        {/* Dynamic Scale & Size Live Badge */}
        {isResizing && (
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[8.5px] font-mono px-2.5 py-1 rounded shadow-xl border border-cyan-400 whitespace-nowrap pointer-events-none z-50 flex items-center gap-1.5 animate-pulse">
            <span className="text-cyan-300 font-bold">Width: {Math.round(currentTableWidth)}px</span>
            <span className="text-slate-500">•</span>
            <span>Scale: {Math.round(dynamicScaleFactor * 100)}%</span>
            <span className="text-slate-500">•</span>
            <span>Text: {fontSizeStyle.fontSize}</span>
            {currentTableWidth <= 340 * sf && (
              <>
                <span className="text-slate-500">•</span>
                <span className="text-emerald-400 font-bold">⚡ Fits 2 Grids (1,000 ft)</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Table Top Controls & Move Handle (Hidden in Print) */}
      <div className="no-print flex items-center justify-between border-b border-black pb-1 mb-1 px-1 gap-1 flex-wrap">
        <div
          onMouseDown={onTableMouseDown}
          className="flex items-center gap-1 cursor-move select-none px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors flex-1"
          title="Click and drag to lift and position the Plan Data table anywhere on the cadastral sheet"
        >
          <GripHorizontal className="w-3.5 h-3.5 text-slate-700 animate-pulse" />
          <span className="text-[8.5px] font-bold font-serif uppercase tracking-wider text-slate-900">
            PLAN DATA
          </span>
          <span className="text-[7.5px] font-mono text-slate-500 font-semibold hidden sm:inline">
            ({curPos.x}, {curPos.y})
          </span>
        </div>

        {/* Quick Position Presets, Format Customizers & Nudgers */}
        <div className="flex items-center gap-1 text-[8px]">
          {/* Format Settings Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowFormatMenu(!showFormatMenu);
                setShowPlacementMenu(false);
              }}
              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 font-bold border border-slate-300 flex items-center gap-0.5 transition-colors cursor-pointer"
              title="Configure Distance Decimal Places and Bearing Format"
            >
              <SlidersHorizontal className="w-2.5 h-2.5" />
              <span>{bearingFormat.toUpperCase()} • {distanceDecimals}dp • H:{tableTextHeight}</span>
            </button>

            {showFormatMenu && (
              <div
                className="absolute left-0 top-full mt-1 bg-slate-900 border border-slate-700 text-slate-200 rounded-lg shadow-2xl p-2 z-50 w-56 space-y-2 font-sans text-[9px]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-[8px] font-bold uppercase text-cyan-400 border-b border-slate-800 pb-1 flex items-center justify-between">
                  <span>Table Formatting Options (v3.3.6)</span>
                  <span className="text-[7.5px] font-mono text-emerald-400">H: {tableTextHeight}</span>
                </div>

                {/* Table Text Height (Default: 10, v3.3.5) */}
                <div className="bg-slate-950/80 p-1.5 rounded-lg border border-slate-800">
                  <div className="text-[8px] font-bold text-slate-300 mb-1 flex items-center justify-between">
                    <span>Table Text Height:</span>
                    <span className="text-emerald-400 font-mono font-bold">
                      {tableTextHeight} {tableTextHeight === 10 ? '(Default)' : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ tableTextHeight: Math.max(6, tableTextHeight - 1) })}
                      className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold flex items-center justify-center cursor-pointer transition-colors"
                      title="Decrease text height"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={6}
                      max={26}
                      value={tableTextHeight}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!isNaN(val) && val >= 6 && val <= 26) {
                          onUpdateConfig?.({ tableTextHeight: val });
                        }
                      }}
                      className="w-10 text-center bg-slate-900 border border-slate-700 rounded py-0.5 text-[8.5px] font-mono font-bold text-emerald-300 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ tableTextHeight: Math.min(26, tableTextHeight + 1) })}
                      className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold flex items-center justify-center cursor-pointer transition-colors"
                      title="Increase text height"
                    >
                      +
                    </button>
                    <div className="flex-1 grid grid-cols-4 gap-0.5 ml-1">
                      {[8, 10, 12, 14].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => onUpdateConfig?.({ tableTextHeight: preset })}
                          className={`py-0.5 text-center text-[7.5px] font-bold rounded transition-colors cursor-pointer ${
                            tableTextHeight === preset
                              ? 'bg-emerald-500 text-slate-950 shadow'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="text-[7px] text-slate-400 mt-1 flex items-center justify-between">
                    <span>Auto text wrap &amp; col expand:</span>
                    <span className={isTextHeightExceeded ? 'text-amber-400 font-bold' : 'text-slate-500 font-semibold'}>
                      {isTextHeightExceeded ? 'Active (Exceeds size)' : 'Standard (Fits)'}
                    </span>
                  </div>
                </div>

                {/* Distance Decimals & Unit */}
                <div>
                  <div className="text-[8px] font-bold text-slate-400 mb-1 flex items-center justify-between">
                    <span>Distance Decimal Places:</span>
                    <span className="text-amber-400 font-mono">{distanceDecimals} dp</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {[0, 1, 2, 3, 4].map((dp) => (
                      <button
                        key={dp}
                        type="button"
                        onClick={() => onUpdateConfig?.({ tableDistanceDecimals: dp })}
                        className={`py-1 rounded text-center font-bold text-[9px] transition-colors ${
                          distanceDecimals === dp
                            ? 'bg-amber-500 text-slate-950 shadow'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                        }`}
                      >
                        {dp}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1 flex items-center justify-between bg-slate-800/60 px-1.5 py-1 rounded">
                    <span className="text-[7.5px] text-slate-300">Append Foot Mark (')</span>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ tableDistanceShowUnit: !showDistanceUnit })}
                      className={`px-1.5 py-0.5 rounded text-[7.5px] font-bold ${
                        showDistanceUnit
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-700 text-slate-400'
                      }`}
                    >
                      {showDistanceUnit ? "ON (543.5')" : "OFF (543.5)"}
                    </button>
                  </div>
                  <div className="text-[7.5px] text-slate-400 font-mono mt-0.5">
                    Example: {formatDistanceCustom(543.527, distanceDecimals, showDistanceUnit)}
                  </div>
                </div>

                {/* Bearing Format */}
                <div>
                  <div className="text-[8px] font-bold text-slate-400 mb-1 flex items-center justify-between">
                    <span>Bearing Angle Format:</span>
                    <span className="text-cyan-400 font-mono">
                      {bearingFormat === 'dm' ? "DM (No Dec)" : bearingFormat === 'dm_dec' ? "DM (Dec)" : bearingFormat.toUpperCase()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ tableBearingFormat: 'dm', tableBearingDecimals: 0 })}
                      className={`py-1 px-1.5 rounded text-left font-semibold text-[8px] transition-colors ${
                        bearingFormat === 'dm'
                          ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      }`}
                    >
                      <div>Deg, Min (Default)</div>
                      <div className="text-[7px] opacity-80 font-mono">056°01' (No Decimals)</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ tableBearingFormat: 'dm_dec', tableBearingDecimals: bearingDecimals || 1 })}
                      className={`py-1 px-1.5 rounded text-left font-semibold text-[8px] transition-colors ${
                        bearingFormat === 'dm_dec'
                          ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      }`}
                    >
                      <div>Deg, Min (Decimals)</div>
                      <div className="text-[7px] opacity-80 font-mono">056°01.3' (With Dec)</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ tableBearingFormat: 'dms' })}
                      className={`py-1 px-1.5 rounded text-left font-semibold text-[8px] transition-colors ${
                        bearingFormat === 'dms'
                          ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      }`}
                    >
                      <div>DMS Standard</div>
                      <div className="text-[7px] opacity-80 font-mono">056°01'15"</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ tableBearingFormat: 'dms_dec', tableBearingDecimals: bearingDecimals || 1 })}
                      className={`py-1 px-1.5 rounded text-left font-semibold text-[8px] transition-colors ${
                        bearingFormat === 'dms_dec'
                          ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      }`}
                    >
                      <div>DMS (Decimals)</div>
                      <div className="text-[7px] opacity-80 font-mono">056°01'15.2"</div>
                    </button>
                  </div>

                  {/* Bearing decimal places when a decimal format is active */}
                  {(bearingFormat === 'dm_dec' || bearingFormat === 'dms_dec' || bearingFormat === 'deg_dec') && (
                    <div className="mt-1 bg-slate-800/80 p-1 rounded">
                      <div className="text-[7px] text-slate-300 font-bold flex justify-between mb-0.5">
                        <span>Bearing Decimal Places:</span>
                        <span className="text-cyan-400 font-mono">{bearingDecimals} dp</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {[1, 2, 3].map((dp) => (
                          <button
                            key={dp}
                            type="button"
                            onClick={() => onUpdateConfig?.({ tableBearingDecimals: dp })}
                            className={`py-0.5 text-center text-[7.5px] font-bold rounded ${
                              bearingDecimals === dp ? 'bg-cyan-500 text-slate-950' : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            {dp} dp
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="text-[7.5px] text-cyan-300 font-mono mt-0.5">
                    Preview: {formatBearingCustom(56, 1, 13, bearingFormat, bearingDecimals)}
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-800 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowFormatMenu(false)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[8px] font-bold text-slate-200"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowPlacementMenu(!showPlacementMenu);
                setShowFormatMenu(false);
              }}
              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 font-bold border border-slate-300 flex items-center gap-0.5 transition-colors cursor-pointer"
              title="Position Presets"
            >
              <LayoutGrid className="w-2.5 h-2.5" /> Pos
            </button>

            {showPlacementMenu && (
              <div
                className="absolute left-0 top-full mt-1 bg-slate-900 border border-slate-700 text-slate-200 rounded-lg shadow-xl p-1.5 z-50 w-44 space-y-1 font-sans text-[9px]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-[8px] font-bold uppercase text-amber-400 px-1 border-b border-slate-800 pb-0.5">
                  Preset Locations
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    onClick={(e) => handleSetPreset(25, 6, e)}
                    className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-left font-medium text-amber-300"
                  >
                    Top Center
                  </button>
                  <button
                    onClick={(e) => handleSetPreset(-110, 6, e)}
                    className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-left font-medium text-slate-200"
                  >
                    Top Left
                  </button>
                  <button
                    onClick={(e) => handleSetPreset(160, 6, e)}
                    className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-left font-medium text-slate-200"
                  >
                    Top Right
                  </button>
                  <button
                    onClick={(e) => handleSetPreset(25, 140, e)}
                    className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-left font-medium text-slate-200"
                  >
                    Mid Center
                  </button>
                  <button
                    onClick={(e) => handleSetPreset(-110, 390, e)}
                    className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-left font-medium text-slate-200"
                  >
                    Bottom Left
                  </button>
                  <button
                    onClick={(e) => handleSetPreset(160, 390, e)}
                    className="px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-left font-medium text-slate-200"
                  >
                    Bottom Right
                  </button>
                  <button
                    onClick={(e) => handleSetPreset(25, 410, e)}
                    className="col-span-2 px-1.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-left font-medium text-cyan-300"
                  >
                    Bottom Center (Above Footer)
                  </button>
                </div>
                <div className="pt-1 border-t border-slate-800 space-y-1">
                  <button
                    onClick={handleFitTwoGrids}
                    className="w-full px-1.5 py-1 rounded bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/40 text-left font-bold text-[8.5px] text-emerald-300 flex items-center justify-between"
                    title="Automatically size table to fit within two 1,000 ft grid cells with auto-scaled text height"
                  >
                    <span>Fit Within 2 Grids (1,000 ft)</span>
                    <span className="text-[7.5px] font-mono text-emerald-400">⚡ Auto</span>
                  </button>
                  <div className="flex justify-between items-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsCompactWidth(!isCompactWidth);
                      }}
                      className="text-[8px] text-amber-400 hover:underline"
                    >
                      {isCompactWidth ? 'Width: Standard (470px)' : 'Width: Compact (370px)'}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateConfig?.({ tablePosition: undefined, tableCustomWidth: undefined, tableCustomScale: undefined });
                        setShowPlacementMenu(false);
                      }}
                      className="text-[8px] text-slate-400 hover:text-white"
                    >
                      Reset All
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Nudgers */}
          <div className="flex items-center bg-slate-100 rounded border border-slate-300 px-0.5">
            <button
              type="button"
              onClick={(e) => handleNudge(0, -10, e)}
              className="p-0.5 hover:bg-slate-200 rounded text-slate-700"
              title="Nudge Table Up"
            >
              <ArrowUp className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              onClick={(e) => handleNudge(0, 10, e)}
              className="p-0.5 hover:bg-slate-200 rounded text-slate-700"
              title="Nudge Table Down"
            >
              <ArrowDown className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              onClick={(e) => handleNudge(-10, 0, e)}
              className="p-0.5 hover:bg-slate-200 rounded text-slate-700"
              title="Nudge Table Left"
            >
              <ArrowLeft className="w-2.5 h-2.5" />
            </button>
            <button
              type="button"
              onClick={(e) => handleNudge(10, 0, e)}
              className="p-0.5 hover:bg-slate-200 rounded text-slate-700"
              title="Nudge Table Right"
            >
              <ArrowRight className="w-2.5 h-2.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleFitTwoGrids}
            className="px-1.5 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold border border-emerald-300 flex items-center gap-0.5 transition-colors cursor-pointer text-[7.5px]"
            title="Fit table within 2 grid intervals (1,000 ft) with auto-adjusted text height (v3.3.2)"
          >
            <Maximize2 className="w-2.5 h-2.5" /> 2-Grid
          </button>

          <button
            onClick={onAddTableColumn}
            className="px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold border border-amber-300 cursor-pointer flex items-center gap-0.5 transition-colors"
            title="Add a custom column to table"
          >
            <Plus className="w-2.5 h-2.5" /> Col
          </button>
          <button
            onClick={onAddTableRow}
            className="px-1.5 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold border border-emerald-300 cursor-pointer flex items-center gap-0.5 transition-colors"
            title="Add a custom row to table"
          >
            <Plus className="w-2.5 h-2.5" /> Row
          </button>
        </div>
      </div>

      {/* Header in Both Interactive Canvas and Print Mode with Auto-Adjusted Text Height */}
      <div
        style={{ fontSize: fontSizeStyle.headerTitleSize }}
        className="font-bold font-serif text-center uppercase tracking-widest border-b-2 border-black pb-0.5 mb-0.5 text-neutral-900 bg-neutral-100/90 select-none leading-tight"
      >
        PLAN DATA
      </div>

      {/* Grid Table with Fixed Proportional Columns (or Auto-Adjusted Columns with Text Wrap when text height exceeds standard size) */}
      <table
        style={{
          fontSize: fontSizeStyle.fontSize,
          lineHeight: fontSizeStyle.lineHeight,
          tableLayout: isTextHeightExceeded ? 'auto' : 'fixed',
          width: '100%',
        }}
        className={`w-full font-mono border-collapse border border-black ${
          isTextHeightExceeded ? 'table-auto whitespace-normal break-words' : 'table-fixed whitespace-nowrap'
        }`}
      >
        <colgroup>
          <col style={{ width: customColsCount > 0 ? '18%' : '20%', minWidth: isTextHeightExceeded ? `${Math.round(48 * sf * textHeightRatio)}px` : undefined }} />
          <col style={{ width: customColsCount > 0 ? '15%' : '16%', minWidth: isTextHeightExceeded ? `${Math.round(44 * sf * textHeightRatio)}px` : undefined }} />
          <col style={{ width: customColsCount > 0 ? '15%' : '16%', minWidth: isTextHeightExceeded ? `${Math.round(44 * sf * textHeightRatio)}px` : undefined }} />
          <col style={{ width: customColsCount > 0 ? '17%' : '18%', minWidth: isTextHeightExceeded ? `${Math.round(48 * sf * textHeightRatio)}px` : undefined }} />
          <col style={{ width: customColsCount > 0 ? '11%' : '12%', minWidth: isTextHeightExceeded ? `${Math.round(38 * sf * textHeightRatio)}px` : undefined }} />
          <col style={{ width: customColsCount > 0 ? '16%' : '18%', minWidth: isTextHeightExceeded ? `${Math.round(48 * sf * textHeightRatio)}px` : undefined }} />
          {config.customColumns?.map((col) => (
            <col key={col.id} style={{ width: `${Math.round(8 / customColsCount)}%`, minWidth: isTextHeightExceeded ? `${Math.round(32 * sf * textHeightRatio)}px` : undefined }} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b border-black bg-neutral-100/90 text-neutral-900">
            <th
              className={`border-r border-black font-bold text-center ${
                isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
              }`}
              style={{ padding: fontSizeStyle.padding }}
            >
              <div className="leading-tight">BEACON</div>
              <div className="leading-tight text-[0.9em]">FROM</div>
            </th>
            <th
              className={`border-r border-black font-bold text-center ${
                isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
              }`}
              style={{ padding: fontSizeStyle.padding }}
            >
              <div className="leading-tight">NORTHINGS (X)</div>
              <div className="text-[0.85em] font-normal leading-tight">(FEET)</div>
            </th>
            <th
              className={`border-r border-black font-bold text-center ${
                isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
              }`}
              style={{ padding: fontSizeStyle.padding }}
            >
              <div className="leading-tight">EASTINGS (Y)</div>
              <div className="text-[0.85em] font-normal leading-tight">(FEET)</div>
            </th>
            <th
              className={`border-r border-black font-bold text-center ${
                isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
              }`}
              style={{ padding: fontSizeStyle.padding }}
            >
              <div className="leading-tight">BEARING</div>
              <div className="text-[0.85em] font-normal leading-tight">
                {bearingFormat.startsWith('dm') ? "DEG. MIN." : bearingFormat.startsWith('dms') ? "DEG. MIN. SEC." : "DEC. DEG."}
              </div>
            </th>
            <th
              className={`border-r border-black font-bold text-center ${
                isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
              }`}
              style={{ padding: fontSizeStyle.padding }}
            >
              <div className="leading-tight">DISTANCE</div>
              <div className="text-[0.85em] font-normal leading-tight">(FEET)</div>
            </th>
            <th
              className={`font-bold text-center ${
                isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
              } ${customColsCount > 0 ? 'border-r border-black' : ''}`}
              style={{ padding: fontSizeStyle.padding }}
            >
              <div className="leading-tight">BEACON</div>
              <div className="leading-tight text-[0.9em]">TO</div>
            </th>
            {config.customColumns?.map((col, cIdx) => (
              <th
                key={col.id}
                className={`font-bold ${
                  isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                } ${cIdx < customColsCount - 1 ? 'border-r border-black' : ''}`}
                style={{
                  padding: fontSizeStyle.padding,
                  textAlign: col.align === 'center' ? 'center' : col.align === 'right' ? 'right' : 'left',
                }}
              >
                <InlineText
                  value={col.label}
                  onChange={(val) => {
                    col.label = val.toUpperCase();
                  }}
                  isEditingGlobal={showEditHints}
                />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* 1. Official Tie Lines from Control Survey Pillars (included only when control data enabled) */}
          {config.includeControlInPlanData !== false && config.tieLines?.map((tl, idx) => (
            <tr key={tl.id || idx} className="border-b border-black italic text-neutral-800 bg-amber-50/50">
              <td
                className={`border-r border-black font-bold ${
                  isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden text-ellipsis whitespace-nowrap'
                }`}
                style={{ padding: fontSizeStyle.padding }}
              >
                <InlineText
                  value={tl.beaconFrom}
                  onChange={(val) => onUpdateTieLineBeacon(idx, 'beaconFrom', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td
                className={`border-r border-black text-right font-mono ${
                  isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden text-ellipsis whitespace-nowrap'
                }`}
                style={{ padding: fontSizeStyle.padding }}
              >
                <InlineText
                  value={(tl.northingX ?? 0).toFixed(2)}
                  onChange={(val) => {
                    const parsed = parseFloat(val);
                    if (!isNaN(parsed)) tl.northingX = parsed;
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td
                className={`border-r border-black text-right font-mono ${
                  isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden text-ellipsis whitespace-nowrap'
                }`}
                style={{ padding: fontSizeStyle.padding }}
              >
                <InlineText
                  value={(tl.eastingY ?? 0).toFixed(2)}
                  onChange={(val) => {
                    const parsed = parseFloat(val);
                    if (!isNaN(parsed)) tl.eastingY = parsed;
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td
                className={`border-r border-black text-center font-mono tracking-tighter ${
                  isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden text-ellipsis whitespace-nowrap'
                }`}
                style={{ padding: fontSizeStyle.padding }}
              >
                <InlineText
                  value={formatBearingCustom(tl.bearingDeg, tl.bearingMin, undefined, bearingFormat, bearingDecimals)}
                  onChange={(val) => {
                    const parts = val.replace(/[^0-9\s]/g, ' ').trim().split(/\s+/);
                    if (parts.length >= 1) tl.bearingDeg = parseInt(parts[0], 10) || 0;
                    if (parts.length >= 2) tl.bearingMin = parseInt(parts[1], 10) || 0;
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td
                className={`border-r border-black text-right font-mono ${
                  isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden text-ellipsis whitespace-nowrap'
                }`}
                style={{ padding: fontSizeStyle.padding }}
              >
                <InlineText
                  value={formatDistanceCustom(tl.distanceFt, distanceDecimals, showDistanceUnit)}
                  onChange={(val) => {
                    const parsed = parseFloat(val.replace(/'/g, '').trim());
                    if (!isNaN(parsed)) tl.distanceFt = parsed;
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td
                className={`text-right font-bold ${
                  isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden text-ellipsis whitespace-nowrap'
                } ${customColsCount > 0 ? 'border-r border-black' : ''}`}
                style={{ padding: fontSizeStyle.padding }}
              >
                <InlineText
                  value={tl.beaconTo}
                  onChange={(val) => onUpdateTieLineBeacon(idx, 'beaconTo', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              {config.customColumns?.map((col, cIdx) => (
                <td
                  key={col.id}
                  className={`${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden text-ellipsis whitespace-nowrap'
                  } ${cIdx < customColsCount - 1 ? 'border-r border-black' : ''}`}
                  style={{
                    padding: fontSizeStyle.padding,
                    textAlign: col.align === 'center' ? 'center' : col.align === 'right' ? 'right' : 'left',
                  }}
                >
                  <InlineText
                    value={tl.customValues?.[col.id] || '-'}
                    onChange={(val) => onUpdateTieLineCustomValue(idx, col.id, val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
              ))}
            </tr>
          ))}

          {/* 2. Boundary Schedule (Closed Traverse) */}
          {displaySchedule.map((row, idx) => {
            const beaconObj = config.beacons.find((b) => b.name === row.beaconFrom);
            const isLast =
              idx === displaySchedule.length - 1 &&
              (!config.customRows || config.customRows.length === 0);

            return (
              <tr
                key={idx}
                className={`${isLast ? '' : 'border-b border-black'} hover:bg-neutral-50 text-neutral-900`}
              >
                <td
                  className={`border-r border-black font-semibold ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  }`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  {beaconObj ? (
                    <InlineText
                      value={row.beaconFrom}
                      onChange={(newName) => onRenameBeacon(beaconObj.id, newName)}
                      isEditingGlobal={showEditHints}
                    />
                  ) : (
                    <InlineText
                      value={row.beaconFrom}
                      onChange={() => {}}
                      isEditingGlobal={showEditHints}
                    />
                  )}
                </td>
                <td
                  className={`border-r border-black text-right ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  }`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={(row.northingX ?? 0).toFixed(2)}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`border-r border-black text-right ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  }`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={(row.eastingY ?? 0).toFixed(2)}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`border-r border-black text-center font-medium ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  }`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={formatBearingCustom(row.bearingDeg, row.bearingMin, row.bearingSec, bearingFormat, bearingDecimals)}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`border-r border-black text-right ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  }`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={formatDistanceCustom(row.distanceFt, distanceDecimals, showDistanceUnit)}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`text-right font-semibold ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  } ${customColsCount > 0 ? 'border-r border-black' : ''}`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={row.beaconTo}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                {config.customColumns?.map((col, cIdx) => (
                  <td
                    key={col.id}
                    className={`${
                      isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                    } ${cIdx < customColsCount - 1 ? 'border-r border-black' : ''}`}
                    style={{
                      padding: fontSizeStyle.padding,
                      textAlign: col.align === 'center' ? 'center' : col.align === 'right' ? 'right' : 'left',
                    }}
                  >
                    <InlineText
                      value={row.customValues?.[col.id] || '-'}
                      onChange={(val) => onUpdateScheduleCustomValue(row, col.id, val)}
                      isEditingGlobal={showEditHints}
                    />
                  </td>
                ))}
              </tr>
            );
          })}

          {/* 3. Custom User-Created Rows */}
          {config.customRows?.map((row, rIdx) => {
            const isLast = rIdx === (config.customRows?.length || 0) - 1;
            return (
              <tr
                key={row.id}
                className={`${isLast ? '' : 'border-b border-black'} bg-emerald-50/50 text-neutral-900`}
              >
                <td
                  className={`border-r border-black font-semibold ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  }`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={row.beaconFrom || ''}
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'beaconFrom', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`border-r border-black text-right ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  }`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={row.northingX !== undefined ? String(row.northingX) : '-'}
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'northingX', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`border-r border-black text-right ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  }`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={row.eastingY !== undefined ? String(row.eastingY) : '-'}
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'eastingY', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`border-r border-black text-center font-medium ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  }`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={
                      row.bearingDeg !== undefined
                        ? formatBearingCustom(Number(row.bearingDeg) || 0, Number(row.bearingMin) || 0, undefined, bearingFormat, bearingDecimals)
                        : '-'
                    }
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'bearingDeg', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`border-r border-black text-right ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  }`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={
                      row.distanceFt !== undefined
                        ? (typeof row.distanceFt === 'number'
                            ? formatDistanceCustom(row.distanceFt, distanceDecimals, showDistanceUnit)
                            : String(row.distanceFt))
                        : '-'
                    }
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'distanceFt', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`text-right font-semibold ${
                    isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                  } ${customColsCount > 0 ? 'border-r border-black' : ''}`}
                  style={{ padding: fontSizeStyle.padding }}
                >
                  <InlineText
                    value={row.beaconTo || ''}
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'beaconTo', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                {config.customColumns?.map((col, cIdx) => (
                  <td
                    key={col.id}
                    className={`${
                      isTextHeightExceeded ? 'whitespace-normal break-words leading-tight' : 'overflow-hidden whitespace-nowrap'
                    } ${cIdx < customColsCount - 1 ? 'border-r border-black' : ''}`}
                    style={{
                      padding: fontSizeStyle.padding,
                      textAlign: col.align === 'center' ? 'center' : col.align === 'right' ? 'right' : 'left',
                    }}
                  >
                    <InlineText
                      value={row.customValues?.[col.id] || '-'}
                      onChange={(val) => onUpdateCustomRowCell(row.id, col.id, val)}
                      isEditingGlobal={showEditHints}
                    />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
