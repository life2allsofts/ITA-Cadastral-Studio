import React, { useState, useEffect } from 'react';
import {
  User,
  ShieldCheck,
  Building,
  Plus,
  Trash2,
  Move,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Sliders,
  Scale,
  Compass,
  Crosshair,
  Maximize2,
  Minimize2,
  Check,
  SlidersHorizontal,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Grid,
  Paintbrush,
  Columns,
  MapPin,
  Hash,
  Edit3,
  Layers,
  Palette,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import {
  CadastralPlanConfig,
  CadastralPaperSize,
  GHANA_REGIONS,
  CADASTRAL_SCALES,
  getGridIntervalForScale,
  getGridLinesForPaperSize,
  getLayoutDimensionsForGrid,
  extractRegionalNumber,
  formatBeaconWithRegionalNumber,
  DEFAULT_LAYOUT_LENGTH_FT,
  DEFAULT_LAYOUT_WIDTH_FT,
  DEFAULT_GRID_TEXT_HEIGHT,
  DEFAULT_CORNER_TEXT_HEIGHT,
  DEFAULT_REFERENCE_MERIDIAN,
  CadastralGridLineStyle,
  Truncated500FtMode,
  formatBearingCustom,
  formatDistanceCustom,
} from '../../utils/cadastralPlan';
import { RoadReservationEditor } from './RoadReservationEditor';

interface CadastralPlanFormsProps {
  activeTab: 'details' | 'grid' | 'table' | 'roads' | 'diagram' | 'settings';
  config: CadastralPlanConfig;
  onUpdateConfig: (updated: Partial<CadastralPlanConfig>) => void;
  onAutoCenterGrid: (interval?: number, scaleRatio?: number, paperSize?: CadastralPaperSize) => void;
  onAddTableColumn: () => void;
  onRemoveTableColumn: (colId: string) => void;
  onAddTableRow: () => void;
  onRemoveTableRow: (rowId: string) => void;
  onBackToCsvImport?: () => void;
}

export const CadastralPlanForms: React.FC<CadastralPlanFormsProps> = ({
  activeTab,
  config,
  onUpdateConfig,
  onAutoCenterGrid,
  onAddTableColumn,
  onRemoveTableColumn,
  onAddTableRow,
  onRemoveTableRow,
  onBackToCsvImport,
}) => {
  // Regional Number state & beacon labels editor (v3.2.9)
  const defaultRegNum =
    config.regionalNumber ||
    (config.beacons.length > 0 ? extractRegionalNumber(config.beacons[0].name) : 'SGGA B1258/26');
  const [regionalNumInput, setRegionalNumInput] = useState(defaultRegNum);
  const [appliedNotice, setAppliedNotice] = useState(false);

  useEffect(() => {
    if (config.regionalNumber) {
      setRegionalNumInput(config.regionalNumber);
    }
  }, [config.regionalNumber]);

  const handleApplyRegionalNumber = (targetPrefix: string) => {
    const cleanPrefix = (targetPrefix || '').trim() || 'SGGA B1258/26';
    const updated = config.beacons.map((b, idx) => ({
      ...b,
      name: formatBeaconWithRegionalNumber(cleanPrefix, idx),
    }));
    onUpdateConfig({
      regionalNumber: cleanPrefix,
      beacons: updated,
    });
    setRegionalNumInput(cleanPrefix);
    setAppliedNotice(true);
    setTimeout(() => setAppliedNotice(false), 2500);
  };

  const handleUpdateSingleBeacon = (beaconId: string, newName: string) => {
    const updated = config.beacons.map((b) => (b.id === beaconId ? { ...b, name: newName } : b));
    onUpdateConfig({ beacons: updated });
  };
  if (activeTab === 'details' || activeTab === 'settings') {
    const activePaper = config.paperSize || 'A4';
    const settingsGridInfo = getGridLinesForPaperSize(config);
    const autoLayout = getLayoutDimensionsForGrid(
      activePaper,
      settingsGridInfo.totalCellsX,
      settingsGridInfo.totalCellsY,
      config.orientation || 'portrait'
    );
    const activeLayoutLength =
      config.layoutLengthFt !== undefined && config.layoutLengthFt > 0
        ? config.layoutLengthFt
        : autoLayout.layoutLengthFt;
    const activeLayoutWidth =
      config.layoutWidthFt !== undefined && config.layoutWidthFt > 0
        ? config.layoutWidthFt
        : autoLayout.layoutWidthFt;
    const lengthPresets = Array.from(
      new Set([
        autoLayout.layoutLengthFt,
        Math.round(autoLayout.layoutLengthFt * 1.15),
        Math.round(autoLayout.layoutLengthFt * 1.3),
        Math.round(autoLayout.layoutLengthFt * 0.8),
      ])
    );
    const widthPresets = Array.from(
      new Set([
        autoLayout.layoutWidthFt,
        Math.round(autoLayout.layoutWidthFt * 1.15),
        Math.round(autoLayout.layoutWidthFt * 1.3),
        Math.round(autoLayout.layoutWidthFt * 0.8),
      ])
    );

    return (
      <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto animate-in fade-in duration-150">
        {/* Site Plan Layout Dimensions & Statutory Drafting Text Heights Card (v3.3.3) */}
        <div className="col-span-1 md:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
              <Maximize2 className="w-4 h-4 text-amber-400" /> Site Plan Layout Dimensions &amp; Text Heights
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
              {activePaper} • {settingsGridInfo.totalCellsX}×{settingsGridInfo.totalCellsY} Grid ({autoLayout.multiplier}× A4)
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            A4 base layout is {DEFAULT_LAYOUT_WIDTH_FT.toLocaleString()} ft (width) × {DEFAULT_LAYOUT_LENGTH_FT.toLocaleString()} ft (length) for a 1×1 grid. When you select A3 (2×), A2 (3×), A1 (5×), A0 (7×) or change the number of Easting/Northing grid lines, layout dimensions and grid-to-border distances automatically scale proportionally — and you can customize them below anytime.
          </p>

          {/* Layout Length and Width (Feet) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">Layout Length / Height (ft)</label>
                <span className="text-[10px] font-mono text-amber-300 font-bold">
                  {activeLayoutLength.toLocaleString()} ft (Vertical)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="100"
                  max="100000"
                  step="1"
                  value={activeLayoutLength}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!isNaN(val) && val > 0) onUpdateConfig({ layoutLengthFt: val });
                  }}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-500"
                />
                <span className="text-xs text-slate-500 font-mono">ft</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                {lengthPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onUpdateConfig({ layoutLengthFt: preset })}
                    className={`px-2 py-0.5 text-[10px] font-mono rounded border transition-colors cursor-pointer ${
                      activeLayoutLength === preset
                        ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {preset.toLocaleString()} ft {preset === autoLayout.layoutLengthFt ? `(${activePaper} Def)` : ''}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">Layout Width (ft)</label>
                <span className="text-[10px] font-mono text-cyan-300 font-bold">
                  {activeLayoutWidth.toLocaleString()} ft (Horizontal)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="100"
                  max="100000"
                  step="1"
                  value={activeLayoutWidth}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!isNaN(val) && val > 0) onUpdateConfig({ layoutWidthFt: val });
                  }}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
                <span className="text-xs text-slate-500 font-mono">ft</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                {widthPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onUpdateConfig({ layoutWidthFt: preset })}
                    className={`px-2 py-0.5 text-[10px] font-mono rounded border transition-colors cursor-pointer ${
                      activeLayoutWidth === preset
                        ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {preset.toLocaleString()} ft {preset === autoLayout.layoutWidthFt ? `(${activePaper} Def)` : ''}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Drafting Text Heights: Grid text (20) & Corner Labels (10) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">Grid Text Height</label>
                <span className="text-[10px] font-mono text-amber-300 font-bold">
                  {config.gridTextHeight ?? DEFAULT_GRID_TEXT_HEIGHT}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="2"
                  max="100"
                  step="1"
                  value={config.gridTextHeight ?? DEFAULT_GRID_TEXT_HEIGHT}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!isNaN(val) && val > 0) onUpdateConfig({ gridTextHeight: val });
                  }}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-500"
                />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ gridTextHeight: Math.max(4, (config.gridTextHeight ?? DEFAULT_GRID_TEXT_HEIGHT) - 1) })}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-bold cursor-pointer"
                  >-</button>
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ gridTextHeight: (config.gridTextHeight ?? DEFAULT_GRID_TEXT_HEIGHT) + 1 })}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-bold cursor-pointer"
                  >+</button>
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[15, 18, 20, 25, 30].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onUpdateConfig({ gridTextHeight: preset })}
                    className={`px-2 py-0.5 text-[10px] font-mono rounded border transition-colors cursor-pointer ${
                      (config.gridTextHeight ?? DEFAULT_GRID_TEXT_HEIGHT) === preset
                        ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {preset} {preset === 20 ? '(Default)' : ''}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-500">
                Tip: Double-click any Easting/Northing coordinate text on the canvas to adjust directly.
              </p>
            </div>

            <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">Plot Corner Labels Text Height</label>
                <span className="text-[10px] font-mono text-cyan-300 font-bold">
                  {config.cornerTextHeight ?? DEFAULT_CORNER_TEXT_HEIGHT}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="2"
                  max="50"
                  step="1"
                  value={config.cornerTextHeight ?? DEFAULT_CORNER_TEXT_HEIGHT}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!isNaN(val) && val > 0) onUpdateConfig({ cornerTextHeight: val });
                  }}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ cornerTextHeight: Math.max(2, (config.cornerTextHeight ?? DEFAULT_CORNER_TEXT_HEIGHT) - 1) })}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-bold cursor-pointer"
                  >-</button>
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ cornerTextHeight: (config.cornerTextHeight ?? DEFAULT_CORNER_TEXT_HEIGHT) + 1 })}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-bold cursor-pointer"
                  >+</button>
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[6, 8, 10, 12, 15].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onUpdateConfig({ cornerTextHeight: preset })}
                    className={`px-2 py-0.5 text-[10px] font-mono rounded border transition-colors cursor-pointer ${
                      (config.cornerTextHeight ?? DEFAULT_CORNER_TEXT_HEIGHT) === preset
                        ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {preset} {preset === 10 ? '(Default)' : ''}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-500">
                Tip: Double-click any plot corner label on the canvas to adjust directly.
              </p>
            </div>
          </div>

          {/* Reset to active Paper & Grid Defaults button */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800">
            <div className="text-[11px] text-slate-400 font-mono">
              {activePaper} ({settingsGridInfo.totalCellsX}×{settingsGridInfo.totalCellsY} Grid): {autoLayout.layoutLengthFt.toLocaleString()} ft × {autoLayout.layoutWidthFt.toLocaleString()} ft • Grid text: 20 • Corner: 10
            </div>
            <button
              type="button"
              onClick={() => onUpdateConfig({
                layoutLengthFt: autoLayout.layoutLengthFt,
                layoutWidthFt: autoLayout.layoutWidthFt,
                gridTextHeight: DEFAULT_GRID_TEXT_HEIGHT,
                cornerTextHeight: DEFAULT_CORNER_TEXT_HEIGHT,
              })}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset {activePaper} Layout &amp; Text Defaults</span>
            </button>
          </div>
        </div>

        {/* Land & Client Details */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2">
            <User className="w-4 h-4" /> Title & Client Specification
          </h3>

          <div>
            <label className="block text-slate-400 text-xs font-medium mb-1">Plan Title</label>
            <input
              type="text"
              value={config.title}
              onChange={(e) => onUpdateConfig({ title: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 font-serif font-bold focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-slate-400 text-xs font-medium mb-1">Applicant / Client Names (e.g. for ...)</label>
            <textarea
              rows={2}
              value={config.clientNames}
              onChange={(e) => onUpdateConfig({ clientNames: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-serif font-bold focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">Locality</label>
              <input
                type="text"
                value={config.locality}
                onChange={(e) => onUpdateConfig({ locality: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">District</label>
              <input
                type="text"
                value={config.district}
                onChange={(e) => onUpdateConfig({ district: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">Region</label>
              <select
                value={config.region}
                onChange={(e) => {
                  const reg = GHANA_REGIONS.find((r) => r.name === e.target.value);
                  onUpdateConfig({
                    region: e.target.value,
                    regionalSurveyorCode: reg ? reg.code : 'GAR',
                  });
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
              >
                {GHANA_REGIONS.map((r) => (
                  <option key={r.code} value={r.name}>
                    {r.name} ({r.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 text-xs font-medium mb-1">Legend / Edging Description</label>
            <input
              type="text"
              value={config.legendDescription}
              onChange={(e) => onUpdateConfig({ legendDescription: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 italic focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Parcel Interior Fill Option (v3.2.3: default No Fill) */}
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Paintbrush className="w-3.5 h-3.5 text-pink-400" />
                Parcel Interior Fill
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {config.fillParcel ? 'Fill: Pink Tint' : 'No Fill (Default)'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateConfig({ fillParcel: false })}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer border flex items-center justify-center gap-1.5 ${
                  !config.fillParcel
                    ? 'bg-slate-800 text-white border-cyan-500/60 shadow-sm'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <span>No Fill (Standard)</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ fillParcel: true })}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer border flex items-center justify-center gap-1.5 ${
                  config.fillParcel
                    ? 'bg-pink-500/20 text-pink-300 border-pink-500/60 shadow-sm'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <div className="w-2.5 h-2.5 rounded-full bg-pink-400" />
                <span>Fill (Pink Tint)</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-500">
              Statutory Cadastral Plans default to No Fill (transparent sheet interior) with standard pink perimeter edging.
            </p>
          </div>
        </div>

        {/* Boundary Line & Statutory Inset Edging Card (v3.2.9) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4" /> Boundary Line &amp; Edging Style
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
              v3.2.9
            </span>
          </div>

          {/* Line Type Selector */}
          <div className="space-y-1.5">
            <label className="block text-slate-400 text-xs font-medium">Boundary Line Type</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'normal', label: 'Normal (Solid)' },
                { id: 'peg_and_dot', label: 'Peg & Dot' },
                { id: 'dashed', label: 'Dashed' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateConfig({ boundaryLineType: t.id as any })}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border flex flex-col items-center gap-1 ${
                    (config.boundaryLineType || 'normal') === t.id
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Line Color & Edge Color */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">
                Line Color (Black by default)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={config.boundaryLineColor || '#000000'}
                  onChange={(e) => onUpdateConfig({ boundaryLineColor: e.target.value })}
                  className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border border-slate-700"
                />
                <input
                  type="text"
                  value={config.boundaryLineColor || '#000000'}
                  onChange={(e) => onUpdateConfig({ boundaryLineColor: e.target.value })}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">
                Edge Color (Red by default)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={config.boundaryEdgeColor || '#ef4444'}
                  onChange={(e) => onUpdateConfig({ boundaryEdgeColor: e.target.value })}
                  className="w-8 h-8 rounded-lg bg-transparent cursor-pointer border border-slate-700"
                />
                <input
                  type="text"
                  value={config.boundaryEdgeColor || '#ef4444'}
                  onChange={(e) => onUpdateConfig({ boundaryEdgeColor: e.target.value })}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Inward Edge Description & Offset Control */}
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-red-400" />
                Statutory Inset Edging (Offset into Plot)
              </span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showBoundaryEdge !== false}
                  onChange={(e) => onUpdateConfig({ showBoundaryEdge: e.target.checked })}
                  className="rounded border-slate-700 text-red-500 focus:ring-0 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 font-mono">
                  {config.showBoundaryEdge !== false ? 'Enabled' : 'Disabled'}
                </span>
              </label>
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              The edge is created by drawing a parallel line with a small offset from the main line into the plot, creating the traditional pink/red edging appearance.
            </p>
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-[11px] text-slate-400">Edge Inset Offset:</span>
              <span className="font-mono text-amber-300 font-bold">{config.boundaryEdgeOffset ?? 3.5}px</span>
            </div>
            <input
              type="range"
              min="1.5"
              max="7.0"
              step="0.5"
              value={config.boundaryEdgeOffset ?? 3.5}
              onChange={(e) => onUpdateConfig({ boundaryEdgeOffset: parseFloat(e.target.value) })}
              className="w-full accent-red-500 cursor-pointer h-1"
            />
          </div>
        </div>

        {/* Regional Number & Corner Beacon Labels Card (v3.2.9) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
              <Hash className="w-4 h-4" /> Regional Number &amp; Beacon Labels
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
              v3.2.9
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            In standard Ghanaian survey plans (e.g. for corner beacon <strong className="text-slate-200">SGGA B1258/26/1</strong>), <strong className="text-amber-300">SGGA B1258/26</strong> is the Regional Number. You can replace the regional prefix across all corners, or customize individual labels imported from CSV or the Area Polygon tool.
          </p>

          {/* Replace Regional Number Section */}
          <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-3">
            <label className="block text-slate-300 text-xs font-bold flex items-center justify-between">
              <span>Replace Regional Number (Pillar Prefix)</span>
              {appliedNotice && (
                <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1 animate-in fade-in">
                  <CheckCircle2 className="w-3 h-3" /> Updated all {config.beacons.length} corners!
                </span>
              )}
            </label>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={regionalNumInput}
                onChange={(e) => setRegionalNumInput(e.target.value)}
                placeholder="e.g. SGGA B1258/26"
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => handleApplyRegionalNumber(regionalNumInput)}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow transition-all cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Apply to All</span>
              </button>
            </div>

            {/* Quick Regional Number Presets */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              <span className="text-[10px] text-slate-500 font-medium mr-1">Presets:</span>
              {['SGGA B1258/26', 'SGGA.C3335/26', 'SGGA G4250/24', 'SGA 105/26'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setRegionalNumInput(preset);
                    handleApplyRegionalNumber(preset);
                  }}
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                    regionalNumInput === preset
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Editable List of Corner Beacon Labels */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                Edit Corner Labels ({config.beacons.length} Points)
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                From CSV / Polygon Tool
              </span>
            </div>

            <div className="max-h-56 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {config.beacons.map((b, idx) => (
                <div
                  key={b.id || idx}
                  className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 hover:border-slate-700 flex items-center gap-3 transition-colors"
                >
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    C{idx + 1}
                  </span>
                  <div className="flex-1">
                    <input
                      type="text"
                      value={b.name}
                      onChange={(e) => handleUpdateSingleBeacon(b.id, e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 hover:border-slate-700 focus:border-amber-500 rounded-lg px-2.5 py-1 text-xs text-slate-100 font-mono font-semibold focus:outline-none"
                    />
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 shrink-0 text-right leading-tight">
                    <div>E: {b.eastingFt.toFixed(1)}'</div>
                    <div>N: {b.northingFt.toFixed(1)}'</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2">
            <ShieldCheck className="w-4 h-4" /> Official Surveyor Certification
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">Licensed Surveyor Name</label>
              <input
                type="text"
                value={config.surveyorName}
                onChange={(e) => onUpdateConfig({ surveyorName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">License / Reg. No.</label>
              <input
                type="text"
                value={config.surveyorLicenseNo}
                onChange={(e) => onUpdateConfig({ surveyorLicenseNo: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono font-semibold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">Survey Execution Date</label>
              <input
                type="text"
                value={config.surveyDate}
                onChange={(e) => onUpdateConfig({ surveyDate: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">Regional Code (e.g. GAR, AR)</label>
              <input
                type="text"
                value={config.regionalSurveyorCode}
                onChange={(e) => onUpdateConfig({ regionalSurveyorCode: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono font-bold focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 text-xs font-medium mb-1">Scale Display Text</label>
            <input
              type="text"
              value={config.scaleText}
              onChange={(e) => onUpdateConfig({ scaleText: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-bold focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-slate-400 text-xs font-medium mb-1">Reference Meridian (True North Arrow Caption)</label>
            <textarea
              rows={3}
              value={config.referenceMeridian}
              onChange={(e) => onUpdateConfig({ referenceMeridian: e.target.value })}
              placeholder={DEFAULT_REFERENCE_MERIDIAN}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-serif italic focus:outline-none focus:border-amber-500 resize-y leading-snug"
            />
          </div>

          <div>
            <label className="block text-slate-400 text-xs font-medium mb-1 flex items-center justify-between">
              <span>Footnote (Right Above Footer)</span>
              <span className="text-[10px] text-amber-400 font-mono">v3.3.6</span>
            </label>
            <input
              type="text"
              value={config.footnoteText || 'NB: COORDINATES ARE BASED ON NEW CORS'}
              onChange={(e) => onUpdateConfig({ footnoteText: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-amber-300 font-serif font-bold uppercase focus:outline-none focus:border-amber-500"
              placeholder="NB: COORDINATES ARE BASED ON NEW CORS"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Statutory footnote displayed directly above the surveyor certification block and exported to CAD / DXF.
            </p>
          </div>

          <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-3.5">
            <div className="flex items-center justify-between">
              <label className="block text-slate-200 text-xs font-bold flex items-center gap-1.5">
                <Columns className="w-3.5 h-3.5 text-amber-400" /> Footer Columns Division (%)
              </label>
              {(() => {
                const widths = config.footerColumnWidths || [56, 18, 26];
                const isDefault = widths[0] === 56 && widths[1] === 18 && widths[2] === 26;
                return (
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    isDefault
                      ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30 font-bold'
                      : 'text-amber-400 bg-amber-400/10 border-amber-400/20'
                  }`}>
                    {isDefault ? '✓ Statutory Default (56/18/26)' : `Custom: ${widths[0]}% / ${widths[1]}% / ${widths[2]}%`}
                  </span>
                );
              })()}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Standard statutory footer proportion: Licensed Surveyor Certification 56%, APPROVED SEAL 18%, Regional Approvals 26%.
            </p>

            {/* Visual Column Width Preview Bar */}
            {(() => {
              const widths = config.footerColumnWidths || [56, 18, 26];
              return (
                <div className="space-y-1">
                  <div className="w-full h-5 rounded-lg overflow-hidden flex text-[10px] font-mono font-bold select-none border border-slate-700 shadow-inner">
                    <div
                      style={{ width: `${widths[0]}%` }}
                      className="bg-amber-600/70 text-amber-100 flex items-center justify-center truncate border-r border-slate-900 px-1"
                    >
                      1. Surveyor {widths[0]}%
                    </div>
                    <div
                      style={{ width: `${widths[1]}%` }}
                      className="bg-cyan-600/70 text-cyan-100 flex items-center justify-center truncate border-r border-slate-900 px-1"
                    >
                      2. Seal {widths[1]}%
                    </div>
                    <div
                      style={{ width: `${widths[2]}%` }}
                      className="bg-emerald-600/70 text-emerald-100 flex items-center justify-center truncate px-1"
                    >
                      3. Approved {widths[2]}%
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Quick Presets Bar */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {(() => {
                const widths = config.footerColumnWidths || [56, 18, 26];
                const isDefault = widths[0] === 56 && widths[1] === 18 && widths[2] === 26;
                const isExpandedSeal = widths[0] === 48 && widths[1] === 26 && widths[2] === 26;
                const isBalanced = widths[0] === 34 && widths[1] === 33 && widths[2] === 33;
                const isWideSurveyor = widths[0] === 60 && widths[1] === 15 && widths[2] === 25;

                return (
                  <>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ footerColumnWidths: [56, 18, 26] })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                        isDefault
                          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                          : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      ★ Statutory Standard (56/18/26)
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ footerColumnWidths: [48, 26, 26] })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border ${
                        isExpandedSeal
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                      }`}
                    >
                      Expanded Seal (48/26/26)
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ footerColumnWidths: [60, 15, 25] })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border ${
                        isWideSurveyor
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                      }`}
                    >
                      Wide Surveyor (60/15/25)
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ footerColumnWidths: [34, 33, 33] })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border ${
                        isBalanced
                          ? 'bg-purple-500 text-slate-950 border-purple-400'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                      }`}
                    >
                      Equalized (34/33/33)
                    </button>
                  </>
                );
              })()}
            </div>

            {/* 3 Column Numeric & Slider Stepper Inputs */}
            {(() => {
              const widths = config.footerColumnWidths || [56, 18, 26];

              const applyW1 = (rawVal: number) => {
                const w1 = Math.max(20, Math.min(75, Math.round(rawVal)));
                const remaining = 100 - w1;
                const curOtherTotal = widths[1] + widths[2] || 44;
                const sealRatio = widths[1] / curOtherTotal;
                const w2 = Math.max(10, Math.round(remaining * sealRatio));
                const w3 = 100 - w1 - w2;
                onUpdateConfig({ footerColumnWidths: [w1, w2, w3] });
              };

              const applyW2 = (rawVal: number) => {
                const w2 = Math.max(10, Math.min(50, Math.round(rawVal)));
                const w1 = Math.max(20, Math.min(75, widths[0]));
                let w3 = 100 - w1 - w2;
                let finalW1 = w1;
                if (w3 < 10) {
                  w3 = 10;
                  finalW1 = 100 - w2 - w3;
                }
                onUpdateConfig({ footerColumnWidths: [finalW1, w2, w3] });
              };

              const applyW3 = (rawVal: number) => {
                const w3 = Math.max(10, Math.min(50, Math.round(rawVal)));
                const w1 = Math.max(20, Math.min(75, widths[0]));
                let w2 = 100 - w1 - w3;
                let finalW1 = w1;
                if (w2 < 10) {
                  w2 = 10;
                  finalW1 = 100 - w2 - w3;
                }
                onUpdateConfig({ footerColumnWidths: [finalW1, w2, w3] });
              };

              return (
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <div className="space-y-1 bg-slate-950/50 p-2 rounded-lg border border-slate-800">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-amber-300 font-semibold block truncate">1. Surveyor</label>
                      <span className="text-[10px] font-mono font-bold text-amber-400">{widths[0]}%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => applyW1(widths[0] - 1)}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="20"
                        max="75"
                        value={widths[0]}
                        onChange={(e) => applyW1(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-center text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => applyW1(widths[0] + 1)}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                      >
                        +
                      </button>
                    </div>
                    <input
                      type="range"
                      min="20"
                      max="75"
                      value={widths[0]}
                      onChange={(e) => applyW1(Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer h-1"
                    />
                  </div>

                  <div className="space-y-1 bg-slate-950/50 p-2 rounded-lg border border-slate-800">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-cyan-300 font-semibold block truncate">2. Seal</label>
                      <span className="text-[10px] font-mono font-bold text-cyan-400">{widths[1]}%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => applyW2(widths[1] - 1)}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="10"
                        max="50"
                        value={widths[1]}
                        onChange={(e) => applyW2(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-center text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="button"
                        onClick={() => applyW2(widths[1] + 1)}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                      >
                        +
                      </button>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="50"
                      value={widths[1]}
                      onChange={(e) => applyW2(Number(e.target.value))}
                      className="w-full accent-cyan-500 cursor-pointer h-1"
                    />
                  </div>

                  <div className="space-y-1 bg-slate-950/50 p-2 rounded-lg border border-slate-800">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-emerald-300 font-semibold block truncate">3. Approval</label>
                      <span className="text-[10px] font-mono font-bold text-emerald-400">{widths[2]}%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => applyW3(widths[2] - 1)}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="10"
                        max="50"
                        value={widths[2]}
                        onChange={(e) => applyW3(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-center text-emerald-300 font-mono font-bold focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => applyW3(widths[2] + 1)}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
                      >
                        +
                      </button>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="50"
                      value={widths[2]}
                      onChange={(e) => applyW3(Number(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer h-1"
                    />
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'grid') {
    const shiftX = config.layoutShiftX || 0;
    const shiftY = config.layoutShiftY || 0;
    const mTop = config.gridMarginTop ?? 165;
    const mBottom = config.gridMarginBottom ?? 40;
    const mLeft = config.gridMarginLeft ?? 60;
    const mRight = config.gridMarginRight ?? 60;
    const interval = config.gridInterval || getGridIntervalForScale(config.scaleRatio || 2500);
    const activeScaleRatio = config.scaleRatio || 2500;
    const paper = config.paperSize || 'A4';

    const gridInfo = getGridLinesForPaperSize(config);

    // Calculate plot boundaries for diagnostics
    const eastings = config.beacons.map((b) => b.eastingFt);
    const northings = config.beacons.map((b) => b.northingFt);
    const plotMinE = eastings.length ? Math.min(...eastings) : 0;
    const plotMaxE = eastings.length ? Math.max(...eastings) : 0;
    const plotMinN = northings.length ? Math.min(...northings) : 0;
    const plotMaxN = northings.length ? Math.max(...northings) : 0;
    const plotCenterE = (plotMinE + plotMaxE) / 2;
    const plotCenterN = (plotMinN + plotMaxN) / 2;

    const isPlotInside =
      plotMinE >= gridInfo.gridEastingMin &&
      plotMaxE <= gridInfo.gridEastingMax &&
      plotMinN >= gridInfo.gridNorthingMin &&
      plotMaxN <= gridInfo.gridNorthingMax;

    return (
      <div className="no-print max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
        {/* Grid Values Lock & Coordinate Protection Banner */}
        <div className={`border rounded-2xl p-4 flex items-center justify-between gap-4 transition-all ${
          config.isGridLocked
            ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
            : 'bg-slate-900 border-slate-800 text-slate-300'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              config.isGridLocked
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-md'
                : 'bg-slate-950 text-slate-400 border-slate-800'
            }`}>
              {config.isGridLocked ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-sm font-bold flex items-center gap-2">
                <span>Lock Grid Values & Layout Frame</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                  config.isGridLocked ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                }`}>
                  {config.isGridLocked ? 'LOCKED' : 'UNLOCKED'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {config.isGridLocked
                  ? 'Grid values, bounds, and layout frame position are locked to prevent accidental dragging or shifting.'
                  : 'Grid lines and layout frame can be dragged and repositioned freely on canvas.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onUpdateConfig({ isGridLocked: !config.isGridLocked })}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm whitespace-nowrap ${
              config.isGridLocked
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border border-amber-300 shadow-amber-500/20'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
          >
            {config.isGridLocked ? (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock Grid Values</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Lock Grid Values</span>
              </>
            )}
          </button>
        </div>

        {/* v3.2.0: Grid Lines & Grid Values Visibility Control Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Grid className="w-4 h-4" /> Grid Lines & Values Visibility (v3.2.0)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                By default, grid lines and coordinate values are hidden to maintain a pristine presentation. Toggle them on when needed for statutory review.
              </p>
            </div>
            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
              Default: Hidden
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Toggle Grid Lines */}
            <div className={`p-4 rounded-xl border transition-all flex items-center justify-between gap-3 ${
              config.showGridLines
                ? 'bg-amber-500/10 border-amber-500/30'
                : 'bg-slate-950 border-slate-800'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg border ${
                  config.showGridLines
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}>
                  {config.showGridLines ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-200">Grid Lines & Crosshairs</div>
                  <div className="text-[11px] text-slate-400">
                    {config.showGridLines ? 'Visible on canvas & exports' : 'Hidden by default'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onUpdateConfig({ showGridLines: !config.showGridLines })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-colors cursor-pointer border ${
                  config.showGridLines
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400 shadow-sm'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                }`}
              >
                {config.showGridLines ? 'TURN OFF' : 'TURN ON'}
              </button>
            </div>

            {/* Toggle Grid Values */}
            <div className={`p-4 rounded-xl border transition-all flex items-center justify-between gap-3 ${
              config.showGridValues
                ? 'bg-cyan-500/10 border-cyan-500/30'
                : 'bg-slate-950 border-slate-800'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg border ${
                  config.showGridValues
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}>
                  {config.showGridValues ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-200">Coordinate Value Numbers</div>
                  <div className="text-[11px] text-slate-400">
                    {config.showGridValues ? 'Visible on neatline borders' : 'Hidden by default'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onUpdateConfig({ showGridValues: !config.showGridValues })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-colors cursor-pointer border ${
                  config.showGridValues
                    ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 border-cyan-400 shadow-sm'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                }`}
              >
                {config.showGridValues ? 'TURN OFF' : 'TURN ON'}
              </button>
            </div>
          </div>

          {/* Grid Line Style & 500ft Truncated Index Grid Controls */}
          <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Grid Line Presentation Style */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Grid Line Style</span>
                <span className="text-[10px] font-mono text-emerald-300">
                  {(config.gridLineStyle || 'border_trimmed') === 'border_trimmed'
                    ? 'Lands Commission Standard'
                    : 'Classic Edge-Stop'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="group" aria-label="Grid Line Style">
                {(
                  [
                    {
                      id: 'border_trimmed' as CadastralGridLineStyle,
                      title: 'Full-to-Border Trimmed',
                      badge: 'Recommended',
                      desc: 'Lines hit sheet borders & trim cleanly around coordinate text',
                    },
                    {
                      id: 'edge_ticks' as CadastralGridLineStyle,
                      title: 'Edge Ticks (Stop at Text)',
                      badge: 'Classic',
                      desc: 'Lines stop at the neatline edge with coordinate text outside',
                    },
                  ]
                ).map((opt) => {
                  const active = (config.gridLineStyle || 'border_trimmed') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`grid-style-${opt.id}`}
                      aria-pressed={active}
                      onClick={() => onUpdateConfig({ gridLineStyle: opt.id })}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-400 text-emerald-100 shadow-sm'
                          : 'bg-slate-950 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold">{opt.title}</span>
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                            active
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          {opt.badge}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 leading-snug">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 500ft Truncated Index Grid Mode */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">500 ft Truncated Index Grid Line</span>
                <span className="text-[10px] font-mono text-amber-300">Never crosses plot</span>
              </div>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="500ft Truncated Index Grid Mode">
                {(
                  [
                    {
                      id: 'auto' as Truncated500FtMode,
                      title: 'Auto (500ft Shift)',
                      desc: 'Show truncated 1,000ft index line when centered on 500ft bounds',
                    },
                    {
                      id: 'always' as Truncated500FtMode,
                      title: 'Always Show',
                      desc: 'Always draw truncated 500ft mid-cell index stubs',
                    },
                    {
                      id: 'off' as Truncated500FtMode,
                      title: 'Off',
                      desc: 'Only draw primary 1,000ft boundary grid lines',
                    },
                  ]
                ).map((opt) => {
                  const active = (config.truncated500FtMode || 'auto') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`truncated-mode-${opt.id}`}
                      aria-pressed={active}
                      onClick={() => onUpdateConfig({ truncated500FtMode: opt.id })}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-500/15 border-amber-400 text-amber-100 shadow-sm'
                          : 'bg-slate-950 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{opt.title}</div>
                      <p className="text-[10px] text-slate-400 mt-1 leading-snug">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Cadastral Grid Interval Setup (Type or Select) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Grid className="w-4 h-4" /> Grid Interval Setup (Default: 1,000 ft)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Cadastral grid interval is 1,000 ft by default for all plans. Type your custom interval or select a preset. Grid lines generate from corner coordinates and the plot automatically centers within four grid lines.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span>{interval.toLocaleString()} ft Grid Active</span>
            </div>
          </div>

          {/* Quick Interval Presets */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-between">
              <span>Select Grid Interval Preset</span>
              <span className="text-[10px] text-amber-400/80 font-normal">Click preset to auto-apply & center</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
              {[
                { val: 250, label: '250 ft' },
                { val: 500, label: '500 ft' },
                { val: 1000, label: '1,000 ft', isDefault: true },
                { val: 1500, label: '1,500 ft' },
                { val: 2000, label: '2,000 ft' },
                { val: 2500, label: '2,500 ft' },
                { val: 5000, label: '5,000 ft' },
              ].map((p) => {
                const isSelected = interval === p.val;
                return (
                  <button
                    key={p.val}
                    type="button"
                    onClick={() => {
                      onUpdateConfig({ gridInterval: p.val });
                      onAutoCenterGrid(p.val, activeScaleRatio, paper);
                    }}
                    className={`py-2 px-1 rounded-xl text-center border transition-all cursor-pointer flex flex-col items-center justify-center relative ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-extrabold shadow-md shadow-amber-500/20'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800 font-medium'
                    }`}
                  >
                    <span className="text-xs font-mono font-bold">{p.label}</span>
                    {p.isDefault && (
                      <span className={`text-[8px] font-mono uppercase mt-0.5 px-1 rounded ${
                        isSelected ? 'bg-slate-950/20 text-slate-950 font-bold' : 'bg-amber-500/20 text-amber-300'
                      }`}>
                        Default
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Type Custom Grid Interval */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
            <div className="flex-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center justify-between">
                <span>Type Custom Grid Interval</span>
                <span className="text-[10px] text-slate-500 font-mono font-normal">Min 10 ft</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="10"
                  max="100000"
                  step="50"
                  value={config.gridInterval ?? 1000}
                  onChange={(e) => {
                    const typed = Number(e.target.value);
                    if (!isNaN(typed) && typed > 0) {
                      onUpdateConfig({ gridInterval: typed });
                      onAutoCenterGrid(typed, activeScaleRatio, paper);
                    }
                  }}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-3.5 py-2 text-xs text-amber-300 font-mono font-bold focus:outline-none"
                  placeholder="e.g. 1000"
                />
                <span className="absolute right-3 top-2 text-[11px] text-slate-400 font-mono">ft</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onAutoCenterGrid(config.gridInterval || 1000, activeScaleRatio, paper)}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 cursor-pointer transition-colors"
              title="Generate grid lines from coordinates and center plot within 4 grid lines"
            >
              <Crosshair className="w-4 h-4 stroke-[2.5]" />
              <span>Center Within 4 Grid Lines</span>
            </button>
          </div>
        </div>

        {/* Section 2: Cadastral Scale & Paper Format (v3.1.6) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Scale className="w-4 h-4" /> Cadastral Scale & Paper Format
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Select standard scale (1:1,250 to 1:100,000). Grid interval ({interval.toLocaleString()} ft) is maintained.
              </p>
            </div>
            <div className="px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-xs font-bold">
              1 : {activeScaleRatio.toLocaleString()} • {interval.toLocaleString()} ft Grid
            </div>
          </div>

          {/* Scale Selector Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {CADASTRAL_SCALES.map((s) => {
              const isSelected = activeScaleRatio === s.ratio;
              return (
                <button
                  key={s.ratio}
                  type="button"
                  onClick={() => {
                    onAutoCenterGrid(interval, s.ratio, paper);
                  }}
                  className={`p-2.5 rounded-xl text-center border transition-all cursor-pointer flex flex-col items-center justify-between ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-md shadow-amber-500/20'
                      : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800 font-medium'
                  }`}
                >
                  <div className="text-xs font-mono font-bold">{s.label}</div>
                  <div className={`text-[10px] mt-1 font-mono ${isSelected ? 'text-slate-900 font-bold' : 'text-amber-400'}`}>
                    {interval.toLocaleString()} ft
                  </div>
                </button>
              );
            })}
          </div>

          {/* Canvas Paper Format Selector */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-amber-400" /> Canvas Paper Format (A4 to A0)
              </span>
              <span className="text-[11px] font-mono text-amber-400">
                Active: {paper} Sheet
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[
                { id: 'A4', label: 'A4', desc: '1×1 (4 ticks)' },
                { id: 'A3', label: 'A3', desc: '2×2 (9 ticks)' },
                { id: 'A2', label: 'A2', desc: '3×3 (16 ticks)' },
                { id: 'A1', label: 'A1', desc: '5×5 (36 ticks)' },
                { id: 'A0', label: 'A0', desc: '7×7 (64 ticks)' },
              ].map((p) => {
                const isSelected = paper === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onAutoCenterGrid(interval, activeScaleRatio, p.id as any);
                    }}
                    className={`py-2 px-2 rounded-xl text-center border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow-md shadow-amber-500/20'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800 font-medium'
                    }`}
                  >
                    <div className="text-xs font-mono font-bold">{p.label} Canvas</div>
                    <div className={`text-[9px] mt-0.5 ${isSelected ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                      {p.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 2: Starting and Ending Easting & Northing Grid Values (v3.1.6) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Building className="w-4 h-4" /> Starting & Ending Grid Values (v3.1.6)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Directly specify the starting and ending Easting and Northing grid lines to centralize your plot inside the sheet format.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onAutoCenterGrid(interval, activeScaleRatio, paper)}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
              title="Calculate starting & ending Eastings and Northings to center the plot perfectly inside the layout"
            >
              <Crosshair className="w-3.5 h-3.5" /> Auto-Centralize Plot in Grid
            </button>
          </div>

          {/* Easting Bounds Card */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <span>Easting Grid Range (X-Axis)</span>
                <span className="text-[10px] text-slate-400 font-mono font-normal">
                  ({gridInfo.eastings.length} lines • {gridInfo.totalCellsX} cells • Interval: {interval} ft)
                </span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      eastingMin: config.eastingMin - interval,
                      eastingMax: config.eastingMax - interval,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-mono border border-slate-700 cursor-pointer"
                  title="Shift Easting Window Left by 1 Interval"
                >
                  Shift -{interval}ft
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      eastingMin: config.eastingMin + interval,
                      eastingMax: config.eastingMax + interval,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-mono border border-slate-700 cursor-pointer"
                  title="Shift Easting Window Right by 1 Interval"
                >
                  Shift +{interval}ft
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      eastingMax: config.eastingMax + interval,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[10px] font-mono border border-slate-700 cursor-pointer"
                  title="Expand Easting Span by 1 Cell"
                >
                  +1 Cell
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">
                  Starting Easting (Min ft)
                </label>
                <input
                  type="number"
                  step={interval}
                  value={config.eastingMin}
                  onChange={(e) => onUpdateConfig({ eastingMin: Number(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold focus:border-amber-400"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">
                  Ending Easting (Max ft)
                </label>
                <input
                  type="number"
                  step={interval}
                  value={config.eastingMax}
                  onChange={(e) => onUpdateConfig({ eastingMax: Number(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold focus:border-amber-400"
                />
              </div>
            </div>
            <div className="text-[10px] font-mono text-slate-400">
              Active Easting Lines: {gridInfo.eastings.join(', ')}
            </div>
          </div>

          {/* Northing Bounds Card */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <span>Northing Grid Range (Y-Axis)</span>
                <span className="text-[10px] text-slate-400 font-mono font-normal">
                  ({gridInfo.northings.length} lines • {gridInfo.totalCellsY} cells • Interval: {interval} ft)
                </span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      northingMin: config.northingMin - interval,
                      northingMax: config.northingMax - interval,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-mono border border-slate-700 cursor-pointer"
                  title="Shift Northing Window Down by 1 Interval"
                >
                  Shift -{interval}ft
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      northingMin: config.northingMin + interval,
                      northingMax: config.northingMax + interval,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[10px] font-mono border border-slate-700 cursor-pointer"
                  title="Shift Northing Window Up by 1 Interval"
                >
                  Shift +{interval}ft
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      northingMax: config.northingMax + interval,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 text-[10px] font-mono border border-slate-700 cursor-pointer"
                  title="Expand Northing Span by 1 Cell"
                >
                  +1 Cell
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">
                  Starting Northing (Min ft)
                </label>
                <input
                  type="number"
                  step={interval}
                  value={config.northingMin}
                  onChange={(e) => onUpdateConfig({ northingMin: Number(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">
                  Ending Northing (Max ft)
                </label>
                <input
                  type="number"
                  step={interval}
                  value={config.northingMax}
                  onChange={(e) => onUpdateConfig({ northingMax: Number(e.target.value) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold focus:border-cyan-400"
                />
              </div>
            </div>
            <div className="text-[10px] font-mono text-slate-400">
              Active Northing Lines: {gridInfo.northings.join(', ')}
            </div>
          </div>

          {/* Plot vs Grid Centralization Diagnostics */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-200">Plot Extent:</span>
                <span className="font-mono text-slate-400 text-[11px]">
                  E: [{plotMinE.toFixed(1)}, {plotMaxE.toFixed(1)}] • N: [{plotMinN.toFixed(1)}, {plotMaxN.toFixed(1)}]
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-200">Plot Centroid:</span>
                <span className="font-mono text-amber-300 text-[11px]">
                  E {plotCenterE.toFixed(1)} ft, N {plotCenterN.toFixed(1)} ft
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold font-mono border ${
                  isPlotInside
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                }`}
              >
                {isPlotInside ? '✓ Plot Centered Inside Grid' : '⚠ Plot Extends Outside Grid'}
              </span>
            </div>
          </div>
        </div>

        {/* Section 2: Movable Layout & Sheet Margin Framing (v3.1.2) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Move className="w-4 h-4" /> Movable Layout & Sheet Margins (v3.1.2)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Shift the layout up, down, left, or right, or expand margins to make room at the top/bottom/sides without changing ground coordinates or plot geometry.
              </p>
            </div>
            <button
              onClick={() =>
                onUpdateConfig({
                  layoutShiftX: 0,
                  layoutShiftY: 0,
                  gridMarginTop: 165,
                  gridMarginBottom: 40,
                  gridMarginLeft: 60,
                  gridMarginRight: 60,
                })
              }
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Framing
            </button>
          </div>

          {/* Quick Framing Presets */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-200">One-Click Framing Presets</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateConfig({
                    layoutShiftX: 0,
                    layoutShiftY: 0,
                    gridMarginTop: 165,
                    gridMarginBottom: 40,
                    gridMarginLeft: 60,
                    gridMarginRight: 60,
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-amber-300 font-medium text-center transition-colors cursor-pointer"
              >
                Standard Balanced (Clean Table Distance)
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateConfig({
                    layoutShiftX: 0,
                    layoutShiftY: 0,
                    gridMarginTop: 160,
                    gridMarginBottom: 30,
                    gridMarginLeft: 60,
                    gridMarginRight: 60,
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-cyan-300 font-medium text-center transition-colors cursor-pointer"
              >
                Large Top Headroom
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateConfig({
                    layoutShiftX: 0,
                    layoutShiftY: 0,
                    gridMarginTop: 60,
                    gridMarginBottom: 110,
                    gridMarginLeft: 60,
                    gridMarginRight: 60,
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-emerald-300 font-medium text-center transition-colors cursor-pointer"
              >
                Large Bottom Space
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateConfig({
                    layoutShiftX: 0,
                    layoutShiftY: 0,
                    gridMarginTop: 90,
                    gridMarginBottom: 40,
                    gridMarginLeft: 120,
                    gridMarginRight: 30,
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-purple-300 font-medium text-center transition-colors cursor-pointer"
              >
                Wide Left Margin
              </button>
            </div>
          </div>

          {/* Layout Directional Shifters & Nudgers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                <span>Layout Position Shift</span>
                <span className="font-mono text-amber-400">
                  X: {shiftX}px, Y: {shiftY}px
                </span>
              </div>

              <div className="flex items-center justify-center gap-2 py-1">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ layoutShiftX: shiftX - 15 })}
                  className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                  title="Shift Layout Left"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ layoutShiftY: shiftY - 15 })}
                    className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                    title="Shift Layout Up (creates bottom room)"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ layoutShiftY: shiftY + 15 })}
                    className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                    title="Shift Layout Down (creates top room)"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ layoutShiftX: shiftX + 15 })}
                  className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                  title="Shift Layout Right"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">
                    Shift X (Left ↔ Right): {shiftX}px
                  </label>
                  <input
                    type="range"
                    min={-160}
                    max={160}
                    step={1}
                    value={shiftX}
                    onChange={(e) => onUpdateConfig({ layoutShiftX: Number(e.target.value) })}
                    className="w-full accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer mb-1.5"
                  />
                  <input
                    type="number"
                    step={5}
                    value={shiftX}
                    onChange={(e) => onUpdateConfig({ layoutShiftX: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">
                    Shift Y (Top ↕ Down): {shiftY}px
                  </label>
                  <input
                    type="range"
                    min={-160}
                    max={160}
                    step={1}
                    value={shiftY}
                    onChange={(e) => onUpdateConfig({ layoutShiftY: Number(e.target.value) })}
                    className="w-full accent-cyan-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer mb-1.5"
                  />
                  <input
                    type="number"
                    step={5}
                    value={shiftY}
                    onChange={(e) => onUpdateConfig({ layoutShiftY: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Individual Margins Fine-Tuner */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                <span>Custom Sheet Margins</span>
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Top Headroom (px)</label>
                  <input
                    type="number"
                    min={20}
                    max={250}
                    step={10}
                    value={mTop}
                    onChange={(e) => onUpdateConfig({ gridMarginTop: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Bottom Space (px)</label>
                  <input
                    type="number"
                    min={15}
                    max={250}
                    step={10}
                    value={mBottom}
                    onChange={(e) => onUpdateConfig({ gridMarginBottom: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Left Margin (px)</label>
                  <input
                    type="number"
                    min={10}
                    max={200}
                    step={10}
                    value={mLeft}
                    onChange={(e) => onUpdateConfig({ gridMarginLeft: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Right Margin (px)</label>
                  <input
                    type="number"
                    min={10}
                    max={200}
                    step={10}
                    value={mRight}
                    onChange={(e) => onUpdateConfig({ gridMarginRight: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Grid Text Movement & Line Extension Controls (v3.1.6) */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
                <span>Movable Grid Text & Line Extension</span>
                <Move className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <p className="text-[11px] text-slate-400">
                You can directly drag any Easting or Northing number on the map canvas to reposition it.
              </p>

              <div className="space-y-3 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={config.extendGridLinesToText ?? true}
                    onChange={(e) => onUpdateConfig({ extendGridLinesToText: e.target.checked })}
                    className="accent-amber-500 rounded"
                  />
                  <span>Extend grid lines to meet moved grid text</span>
                </label>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-slate-400">Grid Line Outer Extension</span>
                    <span className="font-mono text-amber-400 font-bold">{config.gridLineExtension || 0}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={2}
                    value={config.gridLineExtension || 0}
                    onChange={(e) => onUpdateConfig({ gridLineExtension: Number(e.target.value) })}
                    className="w-full accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                {config.gridTextOffsets && Object.keys(config.gridTextOffsets).length > 0 && (
                  <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                    <span className="text-[11px] text-slate-400">
                      {Object.keys(config.gridTextOffsets).length} grid label(s) customized
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ gridTextOffsets: {}, selectedGridTextRef: undefined })}
                      className="px-2 py-1 rounded bg-slate-850 hover:bg-slate-800 text-rose-400 text-[10px] font-medium border border-rose-900/40"
                    >
                      Reset Grid Text Positions
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'table') {
    const tableX = config.tablePosition?.x ?? 25;
    const tableY = config.tablePosition?.y ?? 6;
    const distanceDecimals = config.tableDistanceDecimals !== undefined ? config.tableDistanceDecimals : 1;
    const bearingFormat = config.tableBearingFormat || 'dm';
    const bearingDecimals = config.tableBearingDecimals !== undefined ? config.tableBearingDecimals : (bearingFormat === 'dm' ? 0 : 1);
    const showDistanceUnit = config.tableDistanceShowUnit === true;
    const tableTextHeight = config.tableTextHeight !== undefined && config.tableTextHeight > 0 ? config.tableTextHeight : 10;
    const isTextHeightExceeded = tableTextHeight > 10;

    return (
      <div className="no-print max-w-4xl mx-auto space-y-6 animate-in fade-in duration-150">
        {/* Table Formatting: Distance Decimals, Bearing Format & Text Height (v3.3.5) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" /> Plan Data Table Formatting (v3.3.6)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Customize precision &amp; text height: Default text height of 10 with auto text wrap when exceeding column/row size, bearing without decimals (056°01'), and 1 decimal place distance (543.5').
              </p>
            </div>
            <div className="px-2.5 py-1 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-xs font-bold">
              {bearingFormat === 'dm' ? 'DEG. MIN. (NO DEC)' : bearingFormat === 'dm_dec' ? 'DEG. MIN. (DEC)' : bearingFormat.toUpperCase()} • {distanceDecimals} dp • H:{tableTextHeight}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Distance Decimal Places */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Distance Decimal Places</span>
                <span className="text-xs font-mono font-bold text-amber-400">{distanceDecimals} dp</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[0, 1, 2, 3, 4].map((dp) => (
                  <button
                    key={dp}
                    type="button"
                    onClick={() => onUpdateConfig({ tableDistanceDecimals: dp })}
                    className={`py-2 rounded-lg text-center font-bold text-xs transition-colors cursor-pointer ${
                      distanceDecimals === dp
                        ? 'bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-400/50'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                    }`}
                  >
                    {dp} dp
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-slate-300">Foot Mark (') Suffix</span>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tableDistanceShowUnit: !showDistanceUnit })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    showDistanceUnit
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  {showDistanceUnit ? "ON (543.5')" : "OFF (543.5)"}
                </button>
              </div>
              <div className="text-[11px] text-slate-400 font-mono">
                Preview: <span className="text-amber-300 font-bold">{formatDistanceCustom(543.527, distanceDecimals, showDistanceUnit)}</span>
              </div>
            </div>

            {/* Bearing Angle Format */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">Bearing Angle Format</span>
                <span className="text-xs font-mono font-bold text-cyan-400">
                  {bearingFormat === 'dm' ? "056°01' (Default)" : bearingFormat === 'dm_dec' ? "056°01.3' (Decimals)" : bearingFormat.toUpperCase()}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tableBearingFormat: 'dm', tableBearingDecimals: 0 })}
                  className={`p-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    bearingFormat === 'dm'
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow-md ring-2 ring-cyan-400/50'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold">Deg, Min (Default)</div>
                  <div className="text-[10px] opacity-80 font-mono">056°01' (No Decimals)</div>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tableBearingFormat: 'dm_dec', tableBearingDecimals: bearingDecimals || 1 })}
                  className={`p-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    bearingFormat === 'dm_dec'
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow-md ring-2 ring-cyan-400/50'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold">Deg, Min (Decimals)</div>
                  <div className="text-[10px] opacity-80 font-mono">056°01.3' (With Dec)</div>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tableBearingFormat: 'dms' })}
                  className={`p-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    bearingFormat === 'dms'
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow-md ring-2 ring-cyan-400/50'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold">DMS Standard</div>
                  <div className="text-[10px] opacity-80 font-mono">056°01'15"</div>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tableBearingFormat: 'dms_dec', tableBearingDecimals: bearingDecimals || 1 })}
                  className={`p-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    bearingFormat === 'dms_dec'
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow-md ring-2 ring-cyan-400/50'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold">DMS (Decimals)</div>
                  <div className="text-[10px] opacity-80 font-mono">056°01'15.2"</div>
                </button>
              </div>

              {/* Bearing Decimals selector when decimals are enabled */}
              {(bearingFormat === 'dm_dec' || bearingFormat === 'dms_dec' || bearingFormat === 'deg_dec') && (
                <div className="mt-2 bg-slate-900/80 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-300">Bearing Decimal Precision:</span>
                  <div className="flex gap-1">
                    {[1, 2, 3].map((dp) => (
                      <button
                        key={dp}
                        type="button"
                        onClick={() => onUpdateConfig({ tableBearingDecimals: dp })}
                        className={`px-2 py-1 text-xs font-bold rounded ${
                          bearingDecimals === dp ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {dp} dp
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-[11px] text-slate-400 font-mono">
                Preview: <span className="text-cyan-300 font-bold">{formatBearingCustom(56, 1, 13, bearingFormat, bearingDecimals)}</span>
              </div>
            </div>

            {/* Table Text Height & Auto Text Wrap Card (Default: 10, v3.3.5) */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 sm:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-200">Table Text Height &amp; Auto Text Wrap</span>
                  <p className="text-[11px] text-slate-400">
                    Default text height is <span className="text-emerald-400 font-bold">10</span>. When increased, the columns and table automatically expand with auto text wrap when exceeding current column/row sizes.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    isTextHeightExceeded ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}>
                    {isTextHeightExceeded ? 'Auto-Wrap & Col Expand Active' : 'Standard 900 ft Bounds'}
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-400 bg-slate-900 px-2 py-1 rounded border border-slate-700">
                    {tableTextHeight} pt
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ tableTextHeight: Math.max(6, tableTextHeight - 1) })}
                    className="w-7 h-7 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-sm font-bold flex items-center justify-center cursor-pointer transition-colors"
                    title="Decrease table text height"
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
                        onUpdateConfig({ tableTextHeight: val });
                      }
                    }}
                    className="w-14 text-center bg-slate-950 border border-slate-700 rounded py-1 text-xs font-mono font-bold text-emerald-300 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ tableTextHeight: Math.min(26, tableTextHeight + 1) })}
                    className="w-7 h-7 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-sm font-bold flex items-center justify-center cursor-pointer transition-colors"
                    title="Increase table text height"
                  >
                    +
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {[6, 8, 10, 12, 14, 16, 20].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onUpdateConfig({ tableTextHeight: preset })}
                      className={`px-2.5 py-1 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                        tableTextHeight === preset
                          ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400 shadow-sm'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {preset}{preset === 10 ? ' (Def)' : ''}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Corner-Adjustable Table Size & Scale (v3.3.2) */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-200">Table Width &amp; Dynamic Scale (v3.3.2)</span>
                <p className="text-[11px] text-slate-400">
                  Corner-adjustable: Text height, rows, and columns automatically scale when table size is pulled or reduced.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tableCustomWidth: Math.round(330 * (config.scaleRatio ? 1 : 1)), tableCustomScale: 0.75 })}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition-colors cursor-pointer"
                  title="Automatically size table to fit cleanly inside two 1,000 ft grid cells"
                >
                  Fit Within 2 Grids (1,000 ft)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tableCustomWidth: undefined, tableCustomScale: undefined, tableVerticalScale: undefined, tableCustomHeight: undefined, tablePosition: undefined })}
                  className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
                  title="Reset table dimensions, position, and text scaling to standard 900 ft default"
                >
                  Reset Size &amp; Position
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Table Width (px):</span>
                  <span className="text-amber-300 font-mono font-bold">
                    {config.tableCustomWidth ? `${config.tableCustomWidth}px` : 'Standard (900 ft / 90% Grid)'}
                  </span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={650}
                  step={10}
                  value={config.tableCustomWidth || 380}
                  onChange={(e) => {
                    const w = Number(e.target.value);
                    const newScale = Number((w / 380).toFixed(2));
                    onUpdateConfig({ tableCustomWidth: w, tableCustomScale: newScale });
                  }}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Dynamic Text &amp; Row Scale:</span>
                  <span className="text-cyan-300 font-mono font-bold">
                    {Math.round((config.tableCustomScale || (config.tableCustomWidth ? config.tableCustomWidth / 380 : 1.0)) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.05}
                  value={config.tableCustomScale || 1.0}
                  onChange={(e) => onUpdateConfig({ tableCustomScale: Number(e.target.value) })}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Table Placement Controls (v3.1.6) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Move className="w-4 h-4" /> Plan Data Table Placement & Position (v3.1.2)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Move the table anywhere on the cadastral plan (top, bottom, left, right, or over any corner) or drag directly in preview.
              </p>
            </div>
            <button
              onClick={() => onUpdateConfig({ tablePosition: undefined })}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1.5 border border-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Position
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-slate-200">Table Position Presets</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => onUpdateConfig({ tablePosition: { x: 25, y: 6 } })}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-amber-300 font-medium text-center transition-colors cursor-pointer"
              >
                Top Center (Standard)
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ tablePosition: { x: -110, y: 6 } })}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 font-medium text-center transition-colors cursor-pointer"
              >
                Top Left Corner
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ tablePosition: { x: 160, y: 6 } })}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 font-medium text-center transition-colors cursor-pointer"
              >
                Top Right Corner
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ tablePosition: { x: 25, y: 410 } })}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-cyan-300 font-medium text-center transition-colors cursor-pointer"
              >
                Bottom Center (Above Footer)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-200">Directional Nudgers</div>
                <div className="text-[11px] text-slate-400">Step table position by 10px</div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tablePosition: { x: tableX - 10, y: tableY } })}
                  className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tablePosition: { x: tableX, y: tableY - 10 } })}
                  className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tablePosition: { x: tableX, y: tableY + 10 } })}
                  className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ tablePosition: { x: tableX + 10, y: tableY } })}
                  className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Table X (px)</label>
                <input
                  type="number"
                  step={5}
                  value={tableX}
                  onChange={(e) =>
                    onUpdateConfig({ tablePosition: { x: Number(e.target.value), y: tableY } })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Table Y (px)</label>
                <input
                  type="number"
                  step={5}
                  value={tableY}
                  onChange={(e) =>
                    onUpdateConfig({ tablePosition: { x: tableX, y: Number(e.target.value) } })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Structure & Custom Columns */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider">
                Plan Data Table Structure & Custom Columns
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Add extra columns (e.g. Remarks, Elevation, Height) or custom row entries to the Plan Data table.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={onAddTableColumn}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Column
              </button>
              <button
                onClick={onAddTableRow}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Custom Row
              </button>
            </div>
          </div>

          {/* Custom Columns List */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Custom Columns ({config.customColumns?.length || 0})
            </div>
            {!config.customColumns || config.customColumns.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-500 text-xs italic text-center">
                No custom columns added yet. Click &ldquo;Add Column&rdquo; above to include extra metadata.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {config.customColumns.map((col) => (
                  <div
                    key={col.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                  >
                    <span className="text-xs font-semibold text-slate-200">{col.label}</span>
                    <button
                      onClick={() => onRemoveTableColumn(col.id)}
                      className="p-1 rounded text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Custom Rows List */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Custom Table Rows ({config.customRows?.length || 0})
            </div>
            {!config.customRows || config.customRows.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-500 text-xs italic text-center">
                No custom rows added. Default boundary schedule rows are generated automatically from beacons.
              </div>
            ) : (
              <div className="space-y-1.5">
                {config.customRows.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                  >
                    <span className="text-xs font-mono text-slate-200">
                      {row.beaconFrom} &rarr; {row.beaconTo} | Dist: {row.distanceFt} ft
                    </span>
                    <button
                      onClick={() => onRemoveTableRow(row.id)}
                      className="p-1 rounded text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'roads') {
    return (
      <RoadReservationEditor
        config={config}
        onUpdateConfig={onUpdateConfig}
      />
    );
  }

  if (activeTab === 'diagram') {
    const curControl = config.controlPoint;
    const curClosure = config.closurePoint;
    const viewMode = config.diagramViewMode || (config.controlPoint ? 'side-by-side' : 'site-plan');

    return (
      <div className="no-print space-y-6 max-w-4xl mx-auto animate-in fade-in duration-150 pb-8">
        {/* Header & Overview Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
            <div>
              <h3 className="text-base font-bold text-amber-400 font-serif flex items-center gap-2">
                <Compass className="w-5 h-5 text-amber-400" />
                Diagram of Survey (Not Drawn to Scale) & Control Stations
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Generate a statutory Ghanaian Diagram of Survey with radiation rays to each plot corner and double-arrow closure baseline.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-300 font-semibold">Active View:</span>
              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ diagramViewMode: 'side-by-side', showDiagramOfSurvey: true })}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    viewMode === 'side-by-side'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Display Plan of Land and Diagram of Survey side-by-side on the sheet"
                >
                  📑 Side-by-Side
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ diagramViewMode: 'site-plan' })}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    viewMode === 'site-plan'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Display standard Plan of Land only"
                >
                  📐 Site Plan Only
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ diagramViewMode: 'diagram', showDiagramOfSurvey: true })}
                  className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                    viewMode === 'diagram'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Display Diagram of Survey only"
                >
                  🧭 Diagram Only
                </button>
              </div>
            </div>
          </div>

          {/* Quick presets & sample control setup */}
          <div className="flex items-center justify-between text-xs pt-1 flex-wrap gap-2">
            <span className="text-slate-400">
              Need a quick control station? Load standard Ghanaian SMD pillars or type ground coordinates below:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onUpdateConfig({
                    controlPoint: {
                      name: 'SGGA C2600 17 6',
                      northingFt: 364495.95,
                      eastingFt: 1199762.43,
                      role: 'control',
                    },
                    closurePoint: {
                      name: 'SGGA C2600 17 4',
                      northingFt: 363758.63,
                      eastingFt: 1199747.88,
                      role: 'closure',
                    },
                    showDiagramOfSurvey: true,
                    diagramViewMode: 'side-by-side',
                    includeControlInPlanData: true,
                  });
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-semibold border border-amber-500/40 transition-colors"
              >
                Load Sample Survey Control (SGGA C2600)
              </button>
              {(curControl || curClosure) && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateConfig({
                      controlPoint: null,
                      closurePoint: null,
                      diagramViewMode: 'site-plan',
                      includeControlInPlanData: false,
                    });
                  }}
                  className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-medium border border-rose-500/30 transition-colors"
                >
                  Clear Control Points
                </button>
              )}
            </div>
          </div>
        </div>

        {onBackToCsvImport && (
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-200">Re-assign Roles or Edit Coordinates in CSV?</span>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30">
                  CSV ROLES
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Switch back to the CSV point selector if you mistakenly assigned a plot corner as control point or need to adjust station labels without re-uploading.
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToCsvImport}
              className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to CSV Import &amp; Roles</span>
            </button>
          </div>
        )}

        {/* 2-Column Grid: Control Point Station & Closure Point Station */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Column 1: Control Point Station (Base / Radiation Origin) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" />
                Control Point Station (Base)
              </h4>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                Radiation Origin
              </span>
            </div>

            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">
                Pillar / Station Name
              </label>
              <input
                type="text"
                placeholder="e.g. SGGA C2600 17 6 or SGS.533"
                value={curControl?.name || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateConfig({
                    controlPoint: {
                      name: val,
                      northingFt: curControl?.northingFt || 364495.95,
                      eastingFt: curControl?.eastingFt || 1199762.43,
                      role: 'control',
                    },
                    showDiagramOfSurvey: true,
                  });
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-bold font-mono focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 text-xs font-medium mb-1">
                  Northing X (Ft)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="364495.95"
                  value={curControl?.northingFt ?? ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    onUpdateConfig({
                      controlPoint: {
                        name: curControl?.name || 'Control Station',
                        northingFt: isNaN(val) ? 0 : val,
                        eastingFt: curControl?.eastingFt || 1199762.43,
                        role: 'control',
                      },
                      showDiagramOfSurvey: true,
                    });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-xs font-medium mb-1">
                  Easting Y (Ft)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="1199762.43"
                  value={curControl?.eastingFt ?? ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    onUpdateConfig({
                      controlPoint: {
                        name: curControl?.name || 'Control Station',
                        northingFt: curControl?.northingFt || 364495.95,
                        eastingFt: isNaN(val) ? 0 : val,
                        role: 'control',
                      },
                      showDiagramOfSurvey: true,
                    });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Straight rays radiate from this station to each corner of your plot with directional arrowheads.
            </p>
          </div>

          {/* Column 2: Closure Point Station (Azimuth Reference / Check) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-sm font-bold text-violet-400 uppercase tracking-wider flex items-center gap-2">
                <Check className="w-4 h-4 text-violet-400" />
                Closure Point Station (Check)
              </h4>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-bold border border-violet-500/30">
                Double-Arrow Ray
              </span>
            </div>

            <div>
              <label className="block text-slate-400 text-xs font-medium mb-1">
                Closure Pillar Name
              </label>
              <input
                type="text"
                placeholder="e.g. SGGA C2600 17 4 or RO Pillar"
                value={curClosure?.name || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateConfig({
                    closurePoint: {
                      name: val,
                      northingFt: curClosure?.northingFt || 363758.63,
                      eastingFt: curClosure?.eastingFt || 1199747.88,
                      role: 'closure',
                    },
                    showDiagramOfSurvey: true,
                  });
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-bold font-mono focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 text-xs font-medium mb-1">
                  Northing X (Ft)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="363758.63"
                  value={curClosure?.northingFt ?? ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    onUpdateConfig({
                      closurePoint: {
                        name: curClosure?.name || 'Closure Station',
                        northingFt: isNaN(val) ? 0 : val,
                        eastingFt: curClosure?.eastingFt || 1199747.88,
                        role: 'closure',
                      },
                      showDiagramOfSurvey: true,
                    });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 text-xs font-medium mb-1">
                  Easting Y (Ft)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="1199747.88"
                  value={curClosure?.eastingFt ?? ''}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    onUpdateConfig({
                      closurePoint: {
                        name: curClosure?.name || 'Closure Station',
                        northingFt: curClosure?.northingFt || 363758.63,
                        eastingFt: isNaN(val) ? 0 : val,
                        role: 'closure',
                      },
                      showDiagramOfSurvey: true,
                    });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Connects from the Control Station with double arrows representing the control traverse check line.
            </p>
          </div>
        </div>

        {/* Plan Data Schedule & Diagram Styling Options */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h4 className="text-sm font-bold text-amber-400 uppercase tracking-wider border-b border-slate-800 pb-2">
            Plan Data Schedule & Ray Options
          </h4>

          <div className="space-y-3">
            {/* Include Control Tie in Plan Data Table Checkbox */}
            <label className="flex items-center gap-3 cursor-pointer bg-slate-950/60 p-3 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors">
              <input
                type="checkbox"
                checked={config.includeControlInPlanData !== false}
                onChange={(e) => onUpdateConfig({ includeControlInPlanData: e.target.checked })}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-700 bg-slate-900"
              />
              <div>
                <div className="text-xs font-bold text-slate-200">
                  Include Control Station Tie in Plan Data Table
                </div>
                <div className="text-[11px] text-slate-400">
                  Prepends Row 1 from Control Station ({curControl?.name || 'Control'}) to Plot Corner 1 with statutory Whole Circle Bearing and Ground Distance (as shown in standard Ghanaian cadastral plans).
                </div>
              </div>
            </label>

            {/* Show Directional Arrows Checkbox */}
            <label className="flex items-center gap-3 cursor-pointer bg-slate-950/60 p-3 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors">
              <input
                type="checkbox"
                checked={config.diagramShowRayArrows !== false}
                onChange={(e) => onUpdateConfig({ diagramShowRayArrows: e.target.checked })}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-700 bg-slate-900"
              />
              <div>
                <div className="text-xs font-bold text-slate-200">
                  Show Directional Arrowheads on Plot Rays
                </div>
                <div className="text-[11px] text-slate-400">
                  Places sharp arrowheads along rays pointing toward each corner beacon.
                </div>
              </div>
            </label>

            {/* Show Bearing & Distance Labels on Rays Checkbox */}
            <label className="flex items-center gap-3 cursor-pointer bg-slate-950/60 p-3 rounded-xl border border-slate-800 hover:border-slate-700 transition-colors">
              <input
                type="checkbox"
                checked={config.diagramShowRayLabels === true}
                onChange={(e) => onUpdateConfig({ diagramShowRayLabels: e.target.checked })}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 border-slate-700 bg-slate-900"
              />
              <div>
                <div className="text-xs font-bold text-slate-200">
                  Show Bearing &amp; Distance Labels on Rays
                </div>
                <div className="text-[11px] text-slate-400">
                  Prints the Whole Circle Bearing and ground distance above each ray (both the closure tie and control-to-corner rays). Off by default for a clean, uncluttered diagram.
                </div>
              </div>
            </label>

            {/* Plot Magnification Slider */}
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-200">
                  Plot Polygon Scale in Diagram:
                </span>
                <span className="font-mono text-amber-400 font-bold">
                  {(config.diagramScaleMultiplier || 1.0).toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.05"
                value={config.diagramScaleMultiplier || 1.0}
                onChange={(e) => onUpdateConfig({ diagramScaleMultiplier: parseFloat(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="text-[11px] text-slate-400">
                Adjusts the relative visual size of the plot boundary polygon on the "Not Drawn to Scale" diagram canvas.
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};