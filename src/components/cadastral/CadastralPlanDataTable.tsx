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
    <div className="absolute top-2 right-2 bg-white/95 border border-black p-1 shadow-sm max-w-[370px] z-10">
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
              <th key={col.id} className="px-1 text-left font-bold border-l border-neutral-300">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {boundarySchedule.map((row, idx) => (
            <tr key={idx} className="border-b border-neutral-200">
              <td className="px-1 py-0.5 text-left font-semibold">
                <InlineText
                  value={row.beaconFrom}
                  onChange={(val) => {
                    const b = config.beacons[idx];
                    if (b) onRenameBeacon(b.id, val);
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-right">{row.northingX.toFixed(2)}</td>
              <td className="px-1 py-0.5 text-right">{row.eastingY.toFixed(2)}</td>
              <td className="px-1 py-0.5 text-center">
                {row.bearingDeg.toString().padStart(3, '0')} {row.bearingMin.toString().padStart(2, '0')}
              </td>
              <td className="px-1 py-0.5 text-right">{row.distanceFt.toFixed(1)}</td>
              <td className="px-1 py-0.5 text-right font-semibold">
                <InlineText
                  value={row.beaconTo}
                  onChange={(val) => {
                    const nextIdx = (idx + 1) % config.beacons.length;
                    const nextB = config.beacons[nextIdx];
                    if (nextB) onRenameBeacon(nextB.id, val);
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              {config.customColumns?.map((col) => (
                <td key={col.id} className="px-1 py-0.5 text-left border-l border-neutral-200">
                  <InlineText
                    value={row.customValues?.[col.id] || ''}
                    placeholder="—"
                    onChange={(val) => onUpdateScheduleCustomValue(row, col.id, val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
              ))}
            </tr>
          ))}

          {/* Tie Lines */}
          {config.tieLines?.map((tie, idx) => (
            <tr key={`tie_${idx}`} className="border-t border-black text-neutral-700 bg-neutral-50 font-semibold">
              <td className="px-1 py-0.5 text-left">
                <InlineText
                  value={tie.beaconFrom}
                  onChange={(val) => onUpdateTieLineBeacon(idx, 'beaconFrom', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-right">{tie.northingX.toFixed(2)}</td>
              <td className="px-1 py-0.5 text-right">{tie.eastingY.toFixed(2)}</td>
              <td className="px-1 py-0.5 text-center">
                {tie.bearingDeg.toString().padStart(3, '0')} {tie.bearingMin.toString().padStart(2, '0')}
              </td>
              <td className="px-1 py-0.5 text-right">{tie.distanceFt.toLocaleString()}</td>
              <td className="px-1 py-0.5 text-right font-semibold">
                <InlineText
                  value={tie.beaconTo}
                  onChange={(val) => onUpdateTieLineBeacon(idx, 'beaconTo', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              {config.customColumns?.map((col) => (
                <td key={col.id} className="px-1 py-0.5 text-left border-l border-neutral-200">
                  <InlineText
                    value={tie.customValues?.[col.id] || ''}
                    placeholder="—"
                    onChange={(val) => onUpdateTieLineCustomValue(idx, col.id, val)}
                    isEditingGlobal={showEditHints}
                  />
                </td>
              ))}
            </tr>
          ))}

          {/* User Added Custom Rows */}
          {config.customRows?.map((crow) => (
            <tr key={crow.id} className="border-b border-dashed border-neutral-300 text-neutral-800 bg-amber-50/30">
              <td className="px-1 py-0.5 text-left font-semibold">
                <InlineText
                  value={crow.beaconFrom}
                  onChange={(val) => onUpdateCustomRowCell(crow.id, 'beaconFrom', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-right">
                <InlineText
                  value={String(crow.northingX || '')}
                  onChange={(val) => onUpdateCustomRowCell(crow.id, 'northingX', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-right">
                <InlineText
                  value={String(crow.eastingY || '')}
                  onChange={(val) => onUpdateCustomRowCell(crow.id, 'eastingY', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-center">
                <InlineText
                  value={`${crow.bearingDeg || '00'} ${crow.bearingMin || '00'}`}
                  onChange={(val) => {
                    const parts = val.split(' ');
                    onUpdateCustomRowCell(crow.id, 'bearingDeg', parts[0] || '00');
                    onUpdateCustomRowCell(crow.id, 'bearingMin', parts[1] || '00');
                  }}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-right">
                <InlineText
                  value={String(crow.distanceFt || '')}
                  onChange={(val) => onUpdateCustomRowCell(crow.id, 'distanceFt', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              <td className="px-1 py-0.5 text-right font-semibold">
                <InlineText
                  value={crow.beaconTo}
                  onChange={(val) => onUpdateCustomRowCell(crow.id, 'beaconTo', val)}
                  isEditingGlobal={showEditHints}
                />
              </td>
              {config.customColumns?.map((col) => (
                <td key={col.id} className="px-1 py-0.5 text-left border-l border-neutral-200">
                  <InlineText
                    value={crow.customValues?.[col.id] || ''}
                    placeholder="—"
                    onChange={(val) => onUpdateCustomRowCell(crow.id, col.id, val)}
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
