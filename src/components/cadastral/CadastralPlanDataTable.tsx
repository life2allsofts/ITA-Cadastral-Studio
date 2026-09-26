import React, { useMemo, useState } from 'react';
import { Plus, GripHorizontal, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import { InlineText } from './InlineText';
import {
  CadastralPlanConfig,
  CadastralBoundaryScheduleRow,
  formatBearingCustom,
  formatDistanceCustom,
  formatBearingDMS,
  formatDistanceFt,
  getPaperScaleRatio,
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
}

export const CadastralPlanDataTable: React.FC<CadastralPlanDataTableProps> = ({
  config,
  boundarySchedule,
  showEditHints,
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
  const distanceDecimals = config.tableDistanceDecimals !== undefined ? config.tableDistanceDecimals : 2;
  const bearingFormat = config.tableBearingFormat || 'dms';

  // Total column count including base 6 columns plus any user-added custom columns
  const customColsCount = config.customColumns?.length || 0;
  const totalColumns = 6 + customColsCount;

  // Total row count
  const totalRows =
    (config.tieLines?.length || 0) +
    boundarySchedule.length +
    (config.customRows?.length || 0);

  // Dynamic automatic font and padding scaling to fit comfortably without overflowing
  const fontSizeStyle = useMemo(() => {
    if (totalColumns >= 9 || totalRows >= 9) {
      return {
        fontSize: `${(6.5 * sf).toFixed(1)}px`,
        lineHeight: '1.15',
        padding: `${(1 * sf).toFixed(1)}px ${(2 * sf).toFixed(1)}px`,
      };
    }
    if (totalColumns >= 8 || totalRows >= 7) {
      return {
        fontSize: `${(7 * sf).toFixed(1)}px`,
        lineHeight: '1.2',
        padding: `${(2 * sf).toFixed(1)}px ${(3 * sf).toFixed(1)}px`,
      };
    }
    return {
      fontSize: `${(7.5 * sf).toFixed(1)}px`,
      lineHeight: '1.25',
      padding: `${(2.5 * sf).toFixed(1)}px ${(4 * sf).toFixed(1)}px`,
    };
  }, [totalColumns, totalRows, sf]);

  // Position: either custom moved {x, y} or default top centered (x: 25, y: 6)
  const curPos = config.tablePosition || { x: 25 * sf, y: 6 * sf };
  const posStyle: React.CSSProperties = config.tablePosition
    ? {
        position: 'absolute',
        left: `${config.tablePosition.x}px`,
        top: `${config.tablePosition.y}px`,
        transform: 'none',
        width: `${Math.round((isCompactWidth ? 380 : 480) * sf)}px`,
      }
    : {
        position: 'absolute',
        top: `${Math.round(6 * sf)}px`,
        left: '50%',
        transform: 'translateX(-50%)',
        width: `${Math.round((isCompactWidth ? 380 : 480) * sf)}px`,
      };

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

  return (
    <div
      style={posStyle}
      className={`bg-white/95 border-[1.5px] border-black p-1 shadow-sm ${
        isCompactWidth ? 'w-[370px]' : 'w-[470px]'
      } max-w-[96%] z-20 group`}
    >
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
              <span>{bearingFormat.toUpperCase()} • {distanceDecimals}dp</span>
            </button>

            {showFormatMenu && (
              <div
                className="absolute left-0 top-full mt-1 bg-slate-900 border border-slate-700 text-slate-200 rounded-lg shadow-2xl p-2 z-50 w-52 space-y-2 font-sans text-[9px]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-[8px] font-bold uppercase text-cyan-400 border-b border-slate-800 pb-1">
                  Table Formatting Options (v3.1.6)
                </div>

                {/* Distance Decimals */}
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
                  <div className="text-[7.5px] text-slate-400 font-mono mt-0.5">
                    Example: {(148.527).toFixed(distanceDecimals)} ft
                  </div>
                </div>

                {/* Bearing Format */}
                <div>
                  <div className="text-[8px] font-bold text-slate-400 mb-1">
                    Bearing Angle Format:
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ tableBearingFormat: 'dms' })}
                      className={`py-1 px-1.5 rounded text-left font-semibold text-[8px] transition-colors ${
                        bearingFormat === 'dms'
                          ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      }`}
                    >
                      <div>DMS (Deg Min Sec)</div>
                      <div className="text-[7px] opacity-80 font-mono">057° 36' 15"</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig?.({ tableBearingFormat: 'dm' })}
                      className={`py-1 px-1.5 rounded text-left font-semibold text-[8px] transition-colors ${
                        bearingFormat === 'dm'
                          ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      }`}
                    >
                      <div>DM (Deg Min)</div>
                      <div className="text-[7px] opacity-80 font-mono">057° 36.3'</div>
                    </button>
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
                <div className="pt-1 border-t border-slate-800 flex justify-between items-center">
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
                      onUpdateConfig?.({ tablePosition: undefined });
                      setShowPlacementMenu(false);
                    }}
                    className="text-[8px] text-slate-400 hover:text-white"
                  >
                    Reset
                  </button>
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

      {/* Header in Both Interactive Canvas and Print Mode */}
      <div className="text-[9px] font-bold font-serif text-center uppercase tracking-widest border-b-2 border-black pb-1 mb-0.5 text-neutral-900 bg-neutral-100/90 select-none">
        PLAN DATA
      </div>

      {/* Grid Table with Clean Intersecting Border Lines */}
      <table
        style={{ fontSize: fontSizeStyle.fontSize, lineHeight: fontSizeStyle.lineHeight }}
        className="w-full font-mono border-collapse border border-black"
      >
        <thead>
          <tr className="border-b border-black bg-neutral-100/90 text-neutral-900">
            <th className="border-r border-black font-bold text-center" style={{ padding: fontSizeStyle.padding }}>
              <InlineText value="BEACON FROM" onChange={() => {}} isEditingGlobal={showEditHints} />
            </th>
            <th className="border-r border-black font-bold text-center" style={{ padding: fontSizeStyle.padding }}>
              <div>NORTHINGS (X)</div>
              <div className="text-[0.85em] font-normal leading-tight">(FEET)</div>
            </th>
            <th className="border-r border-black font-bold text-center" style={{ padding: fontSizeStyle.padding }}>
              <div>EASTINGS (Y)</div>
              <div className="text-[0.85em] font-normal leading-tight">(FEET)</div>
            </th>
            <th className="border-r border-black font-bold text-center" style={{ padding: fontSizeStyle.padding }}>
              <div>BEARING DEG.</div>
              <div className="text-[0.85em] font-normal leading-tight">
                {bearingFormat === 'dm' ? "MIN." : "MIN. SEC."}
              </div>
            </th>
            <th className="border-r border-black font-bold text-center" style={{ padding: fontSizeStyle.padding }}>
              <div>DISTANCE</div>
              <div className="text-[0.85em] font-normal leading-tight">(FEET)</div>
            </th>
            <th
              className={`font-bold text-center ${customColsCount > 0 ? 'border-r border-black' : ''}`}
              style={{ padding: fontSizeStyle.padding }}
            >
              <InlineText value="BEACON TO" onChange={() => {}} isEditingGlobal={showEditHints} />
            </th>
            {config.customColumns?.map((col, cIdx) => (
              <th
                key={col.id}
                className={`font-bold ${cIdx < customColsCount - 1 ? 'border-r border-black' : ''}`}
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
          {/* 1. Official Tie Lines from Control Survey Pillars */}
          {config.tieLines?.map((tl, idx) => (
            <tr key={tl.id || idx} className="border-b border-black italic text-neutral-800 bg-amber-50/50">
              <td className="border-r border-black font-bold" style={{ padding: fontSizeStyle.padding }}>
                <InlineText
                  value={tl.beaconFrom}
                  onChange={(val) => onUpdateTieLineBeacon(idx, 'beaconFrom', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                <InlineText
                  value={(tl.northingX ?? 0).toFixed(2)}
                  onChange={(val) => {
                    const parsed = parseFloat(val);
                    if (!isNaN(parsed)) tl.northingX = parsed;
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                <InlineText
                  value={(tl.eastingY ?? 0).toFixed(2)}
                  onChange={(val) => {
                    const parsed = parseFloat(val);
                    if (!isNaN(parsed)) tl.eastingY = parsed;
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="border-r border-black text-center" style={{ padding: fontSizeStyle.padding }}>
                <InlineText
                  value={formatBearingCustom(tl.bearingDeg, tl.bearingMin, undefined, bearingFormat)}
                  onChange={(val) => {
                    const parts = val.replace(/[^0-9\s]/g, ' ').trim().split(/\s+/);
                    if (parts.length >= 1) tl.bearingDeg = parseInt(parts[0], 10) || 0;
                    if (parts.length >= 2) tl.bearingMin = parseInt(parts[1], 10) || 0;
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                <InlineText
                  value={formatDistanceCustom(tl.distanceFt, distanceDecimals)}
                  onChange={(val) => {
                    const parsed = parseFloat(val);
                    if (!isNaN(parsed)) tl.distanceFt = parsed;
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td
                className={`text-right font-bold ${customColsCount > 0 ? 'border-r border-black' : ''}`}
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
                  className={`${cIdx < customColsCount - 1 ? 'border-r border-black' : ''}`}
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
          {boundarySchedule.map((row, idx) => {
            const beaconObj = config.beacons.find((b) => b.name === row.beaconFrom);
            const isLast =
              idx === boundarySchedule.length - 1 &&
              (!config.customRows || config.customRows.length === 0);

            return (
              <tr
                key={idx}
                className={`${isLast ? '' : 'border-b border-black'} hover:bg-neutral-50 text-neutral-900`}
              >
                <td className="border-r border-black font-semibold" style={{ padding: fontSizeStyle.padding }}>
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
                <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={(row.northingX ?? 0).toFixed(2)}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={(row.eastingY ?? 0).toFixed(2)}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td className="border-r border-black text-center font-medium" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={formatBearingCustom(row.bearingDeg, row.bearingMin, row.bearingSec, bearingFormat)}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={formatDistanceCustom(row.distanceFt, distanceDecimals)}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`text-right font-semibold ${customColsCount > 0 ? 'border-r border-black' : ''}`}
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
                    className={`${cIdx < customColsCount - 1 ? 'border-r border-black' : ''}`}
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
                <td className="border-r border-black font-semibold" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={row.beaconFrom || ''}
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'beaconFrom', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={row.northingX !== undefined ? String(row.northingX) : '-'}
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'northingX', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={row.eastingY !== undefined ? String(row.eastingY) : '-'}
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'eastingY', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td className="border-r border-black text-center font-medium" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={
                      row.bearingDeg !== undefined
                        ? formatBearingDMS(Number(row.bearingDeg) || 0, Number(row.bearingMin) || 0)
                        : '-'
                    }
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'bearingDeg', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={row.distanceFt !== undefined ? String(row.distanceFt) : '-'}
                    onChange={(val) => onUpdateCustomRowCell(row.id, 'distanceFt', val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td
                  className={`text-right font-semibold ${customColsCount > 0 ? 'border-r border-black' : ''}`}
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
                    className={`${cIdx < customColsCount - 1 ? 'border-r border-black' : ''}`}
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
