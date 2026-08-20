import React, { useState } from 'react';
import {
  Table,
  ChevronRight,
  ChevronLeft,
  Layers,
  FileSpreadsheet,
  Award,
  Sparkles,
  Download,
  Printer,
  Copy,
  Check,
} from 'lucide-react';
import { CadProject, CadLayoutSheet, CadParcel } from '../../types/cadSurveyTypes';
import { generateBoundarySchedule } from '../../utils/cadastralPlan';
import { getAreaMultiUnits } from '../../utils/cogoTraverse';

interface CadRightScheduleProps {
  project: CadProject;
  activeSheet: CadLayoutSheet | null;
  onUpdateSheet: (sheet: CadLayoutSheet) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  onOpenInstantSitePlan: () => void;
}

export const CadRightSchedule: React.FC<CadRightScheduleProps> = ({
  project,
  activeSheet,
  onUpdateSheet,
  isOpen,
  onToggleOpen,
  onOpenInstantSitePlan,
}) => {
  const [copiedSchedule, setCopiedSchedule] = useState(false);

  // Generate boundary schedule data rows
  const beaconEntries = project.beacons.map((b) => ({
    id: b.id,
    name: b.name,
    lat: b.lat || 0,
    lon: b.lon || 0,
    eastingFt: b.eastingFt,
    northingFt: b.northingFt,
  }));

  const scheduleRows = generateBoundarySchedule(beaconEntries);

  // Calculate primary parcel area or total beacon polygon area
  const primaryParcel = project.parcels[0];
  const areaUnits = primaryParcel
    ? getAreaMultiUnits(primaryParcel.areaSqFt)
    : project.beacons.length >= 3
    ? getAreaMultiUnits(
        (() => {
          let total = 0;
          const n = project.beacons.length;
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            total += project.beacons[i].eastingFt * project.beacons[j].northingFt;
            total -= project.beacons[j].eastingFt * project.beacons[i].northingFt;
          }
          return Math.abs(total) / 2;
        })()
      )
    : { sqFt: 0, acres: 0, hectares: 0, perches: 0, sqMeters: 0, formattedString: '0.00 Acres' };

  const handleCopySchedule = () => {
    let text = 'BEACON\tNORTHING (X)\tEASTING (Y)\tBEARING\tDISTANCE\tTO BEACON\n';
    scheduleRows.forEach((r) => {
      text += `${r.beaconFrom}\t${r.northingX.toFixed(2)}\t${r.eastingY.toFixed(2)}\t${r.bearingDeg}° ${r.bearingMin}' ${r.bearingSec}"\t${r.distanceFt.toFixed(1)}'\t${r.beaconTo}\n`;
    });
    navigator.clipboard?.writeText(text);
    setCopiedSchedule(true);
    setTimeout(() => setCopiedSchedule(false), 1500);
  };

  if (!isOpen) {
    return (
      <button
        onClick={onToggleOpen}
        className="absolute top-14 right-0 z-30 bg-slate-900 border-l border-t border-b border-slate-800 p-2 rounded-l-xl text-slate-300 hover:text-amber-400 shadow-2xl flex items-center gap-1 text-xs font-bold transition-all"
        title="Open Boundary Schedule & Cadastral Sheet Properties"
      >
        <ChevronLeft className="w-4 h-4" />
        <span className="[writing-mode:vertical-lr] tracking-wider uppercase text-[10px] text-amber-400">
          Schedule & Sheet
        </span>
      </button>
    );
  }

  return (
    <div className="w-80 md:w-96 h-full bg-slate-900 border-l border-slate-800 flex flex-col z-30 shrink-0 text-xs text-slate-200 shadow-2xl">
      {/* Header */}
      <div className="bg-slate-950/80 p-3 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Table className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-slate-100 text-xs uppercase tracking-wider">
            Boundary Schedule & Sheet
          </span>
        </div>
        <button
          onClick={onToggleOpen}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          title="Collapse Panel"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Live Multi-Unit Area Card */}
        <div className="bg-gradient-to-br from-amber-500/10 via-slate-900 to-slate-950 border border-amber-500/30 p-3 rounded-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-amber-400 uppercase tracking-wider text-[10px]">
              Survey Parcel Area
            </span>
            <span className="text-[10px] bg-amber-500/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-500/40">
              {areaUnits.acres} ACRES
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
            <div className="p-2 bg-slate-950/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[9px]">Hectares</span>
              <span className="text-slate-100 font-bold">{areaUnits.hectares} Ha</span>
            </div>
            <div className="p-2 bg-slate-950/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[9px]">Square Feet</span>
              <span className="text-slate-100 font-bold">{areaUnits.sqFt.toLocaleString()} sq ft</span>
            </div>
            <div className="p-2 bg-slate-950/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[9px]">Poles / Perches</span>
              <span className="text-slate-100 font-bold">{areaUnits.perches} Perches</span>
            </div>
            <div className="p-2 bg-slate-950/80 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[9px]">Square Meters</span>
              <span className="text-slate-100 font-bold">{areaUnits.sqMeters.toLocaleString()} m²</span>
            </div>
          </div>
        </div>

        {/* Boundary Schedule Table */}
        <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-emerald-400 uppercase tracking-wider text-[10px]">
              Plan Data Schedule
            </span>
            <button
              onClick={handleCopySchedule}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono flex items-center gap-1 transition-colors"
            >
              {copiedSchedule ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedSchedule ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {scheduleRows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[10px] font-mono">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 bg-slate-900/80">
                    <th className="py-1 px-1.5 font-semibold">FROM</th>
                    <th className="py-1 px-1.5 font-semibold text-right">NORTH (X)</th>
                    <th className="py-1 px-1.5 font-semibold text-right">EAST (Y)</th>
                    <th className="py-1 px-1.5 font-semibold">BEARING</th>
                    <th className="py-1 px-1.5 font-semibold text-right">DIST(FT)</th>
                    <th className="py-1 px-1.5 font-semibold">TO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {scheduleRows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-900/50 transition-colors">
                      <td className="py-1 px-1.5 font-bold text-slate-200">{r.beaconFrom}</td>
                      <td className="py-1 px-1.5 text-right text-cyan-400">{r.northingX.toFixed(2)}</td>
                      <td className="py-1 px-1.5 text-right text-emerald-400">{r.eastingY.toFixed(2)}</td>
                      <td className="py-1 px-1.5 text-amber-400 whitespace-nowrap">
                        {r.bearingDeg}° {r.bearingMin}'
                      </td>
                      <td className="py-1 px-1.5 text-right text-slate-100">{r.distanceFt.toFixed(1)}</td>
                      <td className="py-1 px-1.5 font-bold text-slate-300">{r.beaconTo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-[11px] text-slate-400 text-center py-3">
              Add beacons and form a parcel to auto-populate boundary table.
            </p>
          )}
        </div>

        {/* Marginalia & Lands Commission Cadastral Sheet Details */}
        {activeSheet && (
          <div className="bg-slate-950/60 border border-slate-800 p-3 rounded-2xl space-y-2.5">
            <span className="font-extrabold text-cyan-400 uppercase tracking-wider text-[10px]">
              Sheet Marginalia & Surveyor Block
            </span>

            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Plan Title</label>
              <input
                type="text"
                value={activeSheet.title}
                onChange={(e) => onUpdateSheet({ ...activeSheet, title: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-0.5">Client / Owner Name(s)</label>
              <input
                type="text"
                value={activeSheet.clientNames}
                onChange={(e) => onUpdateSheet({ ...activeSheet, clientNames: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-amber-300 focus:outline-none font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Locality</label>
                <input
                  type="text"
                  value={activeSheet.locality}
                  onChange={(e) => onUpdateSheet({ ...activeSheet, locality: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">District</label>
                <input
                  type="text"
                  value={activeSheet.district}
                  onChange={(e) => onUpdateSheet({ ...activeSheet, district: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">Licensed Surveyor</label>
                <input
                  type="text"
                  value={activeSheet.surveyorName}
                  onChange={(e) => onUpdateSheet({ ...activeSheet, surveyorName: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">License No.</label>
                <input
                  type="text"
                  value={activeSheet.surveyorLicenseNo}
                  onChange={(e) => onUpdateSheet({ ...activeSheet, surveyorLicenseNo: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                />
              </div>
            </div>

            <button
              onClick={onOpenInstantSitePlan}
              className="w-full mt-2 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-amber-500/20"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Preview Statutory A4 Site Plan</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
