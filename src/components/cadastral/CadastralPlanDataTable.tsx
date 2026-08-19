import React from 'react';
import { Plus } from 'lucide-react';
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
}) => {
  return (
    <div className="absolute top-1 left-1/2 -translate-x-1/2 bg-white/95 border border-black p-1 shadow-sm w-[460px] max-w-[94%] z-10">
      {/* Table Controls (Hidden in Print) */}
      <div className="no-print flex items-center justify-between border-b border-black pb-1 mb-1 px-1">
        <span className="text-[8px] font-bold font-serif uppercase tracking-wider">
          PLAN DATA
        </span>
        <div className="flex items-center gap-1.5 text-[8px]">
          <button
            onClick={onAddTableColumn}
            className="px-1 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold border border-amber-300 cursor-pointer flex items-center gap-0.5"
            title="Add a custom column to table"
          >
            <Plus className="w-2.5 h-2.5" /> Col
          </button>
          <button
            onClick={onAddTableRow}
            className="px-1 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold border border-emerald-300 cursor-pointer flex items-center gap-0.5"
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

      <table className="w-full text-[7.5px] font-mono border-collapse">
        <thead>
          <tr className="border-b border-black text-neutral-800">
            <th className="px-1 text-left">BEACON<br/>FROM</th>
            <th className="px-1 text-right">NORTHINGS(X)<br/>(FEET)</th>
            <th className="px-1 text-right">EASTINGS(Y)<br/>(FEET)</th>
            <th className="px-1 text-center">BEARING<br/>DEG. MIN.</th>
            <th className="px-1 text-right">DISTANCE<br/>(FEET)</th>
            <th className="px-1 text-right">BEACON<br/>TO</th>
            {config.customColumns?.map((col) => (
              <th
                key={col.id}
                className={`px-1 ${
                  col.align === 'center'
                    ? 'text-center'
                    : col.align === 'right'
                    ? 'text-right'
                    : 'text-left'
                }`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {/* 1. Official Tie Lines from Control Survey Pillars */}
          {config.tieLines?.map((tl, idx) => (
            <tr key={tl.id || idx} className="border-b border-neutral-300 italic text-neutral-700 bg-amber-50/40">
              <td className="px-1 py-0.5 font-bold">
                <InlineText
                  value={tl.beaconFrom}
                  onChange={(val) => onUpdateTieLineBeacon(idx, 'beaconFrom', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-right">{tl.northingX.toFixed(2)}</td>
              <td className="px-1 py-0.5 text-right">{tl.eastingY.toFixed(2)}</td>
              <td className="px-1 py-0.5 text-center">{`${tl.bearingDeg}° ${tl.bearingMin}'`}</td>
              <td className="px-1 py-0.5 text-right">{tl.distanceFt.toFixed(2)}</td>
              <td className="px-1 py-0.5 text-right font-bold">
                <InlineText
                  value={tl.beaconTo}
                  onChange={(val) => onUpdateTieLineBeacon(idx, 'beaconTo', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              {config.customColumns?.map((col) => (
                <td
                  key={col.id}
                  className={`px-1 py-0.5 ${
                    col.align === 'center'
                      ? 'text-center'
                      : col.align === 'right'
                      ? 'text-right'
                      : 'text-left'
                  }`}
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
            return (
              <tr key={idx} className="border-b border-neutral-200 hover:bg-neutral-50">
                <td className="px-1 py-0.5 font-semibold text-neutral-900">
                  {beaconObj ? (
                    <InlineText
                      value={row.beaconFrom}
                      onChange={(newName) => onRenameBeacon(beaconObj.id, newName)}
                      isEditingGlobal={showEditHints}
                    />
                  ) : (
                    row.beaconFrom
                  )}
                </td>
                <td className="px-1 py-0.5 text-right">{row.northingX.toFixed(2)}</td>
                <td className="px-1 py-0.5 text-right">{row.eastingY.toFixed(2)}</td>
                <td className="px-1 py-0.5 text-center font-medium">
                  {`${row.bearingDeg}° ${row.bearingMin}'`}
                </td>
                <td className="px-1 py-0.5 text-right">{row.distanceFt.toFixed(2)}</td>
                <td className="px-1 py-0.5 text-right font-semibold text-neutral-900">
                  {row.beaconTo}
                </td>
                {config.customColumns?.map((col) => (
                  <td
                    key={col.id}
                    className={`px-1 py-0.5 ${
                      col.align === 'center'
                        ? 'text-center'
                        : col.align === 'right'
                        ? 'text-right'
                        : 'text-left'
                    }`}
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
          {config.customRows?.map((row) => (
            <tr key={row.id} className="border-b border-neutral-300 bg-emerald-50/40">
              <td className="px-1 py-0.5 font-semibold text-neutral-900">
                <InlineText
                  value={row.beaconFrom || ''}
                  onChange={(val) => onUpdateCustomRowCell(row.id, 'beaconFrom', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-right">
                <InlineText
                  value={row.northingX !== undefined ? String(row.northingX) : '-'}
                  onChange={(val) => onUpdateCustomRowCell(row.id, 'northingX', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-right">
                <InlineText
                  value={row.eastingY !== undefined ? String(row.eastingY) : '-'}
                  onChange={(val) => onUpdateCustomRowCell(row.id, 'eastingY', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-center font-medium">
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
              <td className="px-1 py-0.5 text-right">
                <InlineText
                  value={row.distanceFt !== undefined ? String(row.distanceFt) : '-'}
                  onChange={(val) => onUpdateCustomRowCell(row.id, 'distanceFt', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-right font-semibold text-neutral-900">
                <InlineText
                  value={row.beaconTo || ''}
                  onChange={(val) => onUpdateCustomRowCell(row.id, 'beaconTo', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              {config.customColumns?.map((col) => (
                <td
                  key={col.id}
                  className={`px-1 py-0.5 ${
                    col.align === 'center'
                      ? 'text-center'
                      : col.align === 'right'
                      ? 'text-right'
                      : 'text-left'
                  }`}
                >
                  <InlineText
                    value={row.customValues?.[col.id] || '-'}
                    onChange={(val) => onUpdateCustomRowCell(row.id, col.id, val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
