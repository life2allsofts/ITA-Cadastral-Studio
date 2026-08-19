import React, { useMemo } from 'react';
import { Plus, GripHorizontal } from 'lucide-react';
import { InlineText } from './InlineText';
import {
  CadastralPlanConfig,
  CadastralBoundaryScheduleRow,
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
}) => {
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
      return { fontSize: '6.5px', lineHeight: '1.15', padding: '1px 2px' };
    }
    if (totalColumns >= 8 || totalRows >= 7) {
      return { fontSize: '7px', lineHeight: '1.2', padding: '2px 3px' };
    }
    return { fontSize: '7.5px', lineHeight: '1.25', padding: '2.5px 4px' };
  }, [totalColumns, totalRows]);

  // Position: either custom moved {x, y} or default top centered
  const posStyle: React.CSSProperties = config.tablePosition
    ? {
        position: 'absolute',
        left: `${config.tablePosition.x}px`,
        top: `${config.tablePosition.y}px`,
        transform: 'none',
      }
    : {
        position: 'absolute',
        top: '6px',
        left: '50%',
        transform: 'translateX(-50%)',
      };

  return (
    <div
      style={posStyle}
      className="bg-white/95 border-[1.5px] border-black p-1 shadow-sm w-[470px] max-w-[96%] z-20 group"
    >
      {/* Table Top Controls & Move Handle (Hidden in Print) */}
      <div className="no-print flex items-center justify-between border-b border-black pb-1 mb-1 px-1">
        <div
          onMouseDown={onTableMouseDown}
          className="flex items-center gap-1 cursor-move select-none px-1 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors"
          title="Click and drag to lift and position the Plan Data table anywhere on the plan"
        >
          <GripHorizontal className="w-3 h-3 text-slate-600" />
          <span className="text-[8px] font-bold font-serif uppercase tracking-wider text-slate-800">
            PLAN DATA
          </span>
          <span className="text-[7px] text-slate-500 italic hidden sm:inline">(Drag to move)</span>
        </div>

        <div className="flex items-center gap-1.5 text-[8px]">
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

      {/* Header in Print Mode */}
      <div className="hidden print:block text-[8px] font-bold font-serif text-center uppercase tracking-wider border-b border-black pb-0.5 mb-1">
        PLAN DATA
      </div>

      {/* Grid Table with Clean Intersecting Border Lines */}
      <table
        style={{ fontSize: fontSizeStyle.fontSize, lineHeight: fontSizeStyle.lineHeight }}
        className="w-full font-mono border-collapse border border-black"
      >
        <thead>
          <tr className="border-b border-black bg-neutral-100/90 text-neutral-900">
            <th className="border-r border-black font-bold" style={{ padding: fontSizeStyle.padding, textAlign: 'left' }}>
              <InlineText value="BEACON FROM" onChange={() => {}} isEditingGlobal={showEditHints} />
            </th>
            <th className="border-r border-black font-bold" style={{ padding: fontSizeStyle.padding, textAlign: 'right' }}>
              <InlineText value="NORTHINGS (X) (FEET)" onChange={() => {}} isEditingGlobal={showEditHints} />
            </th>
            <th className="border-r border-black font-bold" style={{ padding: fontSizeStyle.padding, textAlign: 'right' }}>
              <InlineText value="EASTINGS (Y) (FEET)" onChange={() => {}} isEditingGlobal={showEditHints} />
            </th>
            <th className="border-r border-black font-bold" style={{ padding: fontSizeStyle.padding, textAlign: 'center' }}>
              <InlineText value="BEARING DEG. MIN." onChange={() => {}} isEditingGlobal={showEditHints} />
            </th>
            <th className="border-r border-black font-bold" style={{ padding: fontSizeStyle.padding, textAlign: 'right' }}>
              <InlineText value="DISTANCE (FEET)" onChange={() => {}} isEditingGlobal={showEditHints} />
            </th>
            <th
              className={`font-bold ${customColsCount > 0 ? 'border-r border-black' : ''}`}
              style={{ padding: fontSizeStyle.padding, textAlign: 'right' }}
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
                  value={tl.northingX.toFixed(2)}
                  onChange={(val) => {
                    const parsed = parseFloat(val);
                    if (!isNaN(parsed)) tl.northingX = parsed;
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                <InlineText
                  value={tl.eastingY.toFixed(2)}
                  onChange={(val) => {
                    const parsed = parseFloat(val);
                    if (!isNaN(parsed)) tl.eastingY = parsed;
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="border-r border-black text-center" style={{ padding: fontSizeStyle.padding }}>
                <InlineText
                  value={`${tl.bearingDeg}° ${tl.bearingMin}'`}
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
                  value={tl.distanceFt.toFixed(2)}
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
                    value={row.northingX.toFixed(2)}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={row.eastingY.toFixed(2)}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td className="border-r border-black text-center font-medium" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={`${row.bearingDeg}° ${row.bearingMin}'`}
                    onChange={() => {}}
                    isEditingGlobal={showEditHints}
                  />
                </td>
                <td className="border-r border-black text-right" style={{ padding: fontSizeStyle.padding }}>
                  <InlineText
                    value={row.distanceFt.toFixed(2)}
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
                        ? `${row.bearingDeg}° ${row.bearingMin || 0}'`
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
