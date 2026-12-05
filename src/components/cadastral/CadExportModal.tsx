import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  FileCode,
  Layers,
  CheckSquare,
  Square,
  AlertTriangle,
  Download,
  Sparkles,
  Compass,
  Table,
  MapPin,
  Maximize2,
  FileSpreadsheet,
  Award,
  Navigation,
  Milestone,
  Grid
} from 'lucide-react';
import {
  CadastralPlanConfig,
  CadastralBoundaryScheduleRow,
  CadastralGridLineStyle,
} from '../../utils/cadastralPlan';
import {
  CadastralAreaStats,
  CadastralDxfExportOptions,
  CadTablePlacement,
  CadNorthArrowPlacement,
  downloadCadastralDXF,
  downloadCadastralDWG
} from '../../utils/cadastralDxf';

interface CadExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: CadastralPlanConfig;
  areaStats?: CadastralAreaStats;
  boundarySchedule?: CadastralBoundaryScheduleRow[];
  initialFormat?: 'dxf' | 'dwg';
  onExportSuccess?: (message: string) => void;
}

export const CadExportModal: React.FC<CadExportModalProps> = ({
  isOpen,
  onClose,
  config,
  areaStats,
  boundarySchedule,
  initialFormat = 'dxf',
  onExportSuccess,
}) => {
  const [format, setFormat] = useState<'dxf' | 'dwg'>(initialFormat);

  // Export selection options (v3.2.4: Control points & edge bearings unchecked by default!)
  const [includeLayoutBorder, setIncludeLayoutBorder] = useState(true);
  const [includeHeader, setIncludeHeader] = useState(true);
  const [includeParcelBoundary, setIncludeParcelBoundary] = useState(true);
  const [includeBeacons, setIncludeBeacons] = useState(true);
  const [includeBearingsDistances, setIncludeBearingsDistances] = useState(false); // False by default per cadastral plan format!
  const [includeDataTable, setIncludeDataTable] = useState(true);
  const [includeNorthArrow, setIncludeNorthArrow] = useState(true);
  const [includeFooter, setIncludeFooter] = useState(true);
  const [includeRoads, setIncludeRoads] = useState(true);
  const [includeGridLines, setIncludeGridLines] = useState(true);
  const [includeGridLabels, setIncludeGridLabels] = useState(true);
  const [includeControlPoints, setIncludeControlPoints] = useState(false); // Unchecked by default!

  // Table & North Arrow placement customization (v3.3.4)
  const [tablePlacement, setTablePlacement] = useState<CadTablePlacement>('top');
  const [northArrowPlacement, setNorthArrowPlacement] = useState<CadNorthArrowPlacement>('left');
  const [gridLineStyle, setGridLineStyle] = useState<CadastralGridLineStyle>(
    config.gridLineStyle || 'border_trimmed'
  );
  const [tableTextHeight, setTableTextHeight] = useState<number>(
    config.tableTextHeight !== undefined && config.tableTextHeight > 0 ? config.tableTextHeight : 10
  );
  const [exportError, setExportError] = useState<string | null>(null);

  const defaultBaseName = `Cadastral_Plan_${(config.locality || 'Site').replace(/[^a-zA-Z0-9_-]/g, '_')}_EPSG2136`;
  const [customFilename, setCustomFilename] = useState('');

  // Strictly enforce control points are excluded by default when modal opens (v3.3.4)
  useEffect(() => {
    if (isOpen) {
      setIncludeControlPoints(false);
      setIncludeGridLines(true);
      setIncludeGridLabels(true);
      setFormat(initialFormat);
      setIncludeBearingsDistances(false);
      setGridLineStyle(config.gridLineStyle || 'border_trimmed');
      setTableTextHeight(
        config.tableTextHeight !== undefined && config.tableTextHeight > 0 ? config.tableTextHeight : 10
      );
      setExportError(null);
    }
  }, [isOpen, initialFormat, config.tableTextHeight, config.gridLineStyle]);

  // Calculate distance between parcel center and control point if present
  const controlInfo = useMemo(() => {
    if (!config.tieLines || config.tieLines.length === 0) return null;
    const tie = config.tieLines[0];
    if (!tie.eastingY || !tie.northingX || !config.beacons || config.beacons.length === 0) return null;

    const avgE = config.beacons.reduce((sum, b) => sum + b.eastingFt, 0) / config.beacons.length;
    const avgN = config.beacons.reduce((sum, b) => sum + b.northingFt, 0) / config.beacons.length;
    const distToParcel = Math.sqrt(
      Math.pow(tie.eastingY - avgE, 2) + Math.pow(tie.northingX - avgN, 2)
    );

    return {
      stationName: tie.beaconFrom || 'Control Station',
      distFt: Math.round(distToParcel),
      isFar: distToParcel > 1000,
    };
  }, [config.tieLines, config.beacons]);

  // Presets handlers
  const handleSelectPreset = (preset: 'parcel_only' | 'standard' | 'complete') => {
    if (preset === 'parcel_only') {
      setIncludeLayoutBorder(false);
      setIncludeHeader(false);
      setIncludeParcelBoundary(true);
      setIncludeBeacons(true);
      setIncludeBearingsDistances(false); // False by default; bearings & distances are in the schedule
      setIncludeDataTable(false);
      setIncludeNorthArrow(false);
      setIncludeFooter(false);
      setIncludeRoads(true);
      setIncludeGridLines(false);
      setIncludeGridLabels(false);
      setIncludeControlPoints(false);
    } else if (preset === 'standard') {
      setIncludeLayoutBorder(true);
      setIncludeHeader(true);
      setIncludeParcelBoundary(true);
      setIncludeBeacons(true);
      setIncludeBearingsDistances(false); // False by default per cadastral plan format
      setIncludeDataTable(true);
      setIncludeNorthArrow(true);
      setIncludeFooter(true);
      setIncludeRoads(true);
      setIncludeGridLines(true);
      setIncludeGridLabels(true);
      setIncludeControlPoints(false); // Excluded by default
    } else if (preset === 'complete') {
      setIncludeLayoutBorder(true);
      setIncludeHeader(true);
      setIncludeParcelBoundary(true);
      setIncludeBeacons(true);
      setIncludeBearingsDistances(false);
      setIncludeDataTable(true);
      setIncludeNorthArrow(true);
      setIncludeFooter(true);
      setIncludeRoads(true);
      setIncludeGridLines(true);
      setIncludeGridLabels(true);
      setIncludeControlPoints(true);
    }
  };

  if (!isOpen) return null;

  const currentExtName = format === 'dwg' ? '.dwg' : '.dxf';
  const effectiveFilename = customFilename.trim()
    ? customFilename.endsWith(currentExtName)
      ? customFilename.trim()
      : `${customFilename.trim()}${currentExtName}`
    : `${defaultBaseName}${currentExtName}`;

  const handleExport = () => {
    const exportOptions: CadastralDxfExportOptions = {
      includeLayoutBorder,
      includeHeader,
      includeParcelBoundary,
      includeBeacons,
      includeBearingsDistances,
      includeDataTable,
      includeNorthArrow,
      includeFooter,
      includeRoads,
      includeGridLines,
      includeGridLabels,
      includeControlPoints,
      includeDiagramOfSurvey: includeControlPoints,
      format,
      tablePlacement,
      northArrowPlacement,
      gridLineStyle,
      tableTextHeight: tableTextHeight > 0 ? tableTextHeight : 10,
    };

    try {
      setExportError(null);
      let savedName = '';
      if (format === 'dwg') {
        savedName = downloadCadastralDWG(
          config,
          areaStats,
          boundarySchedule,
          effectiveFilename,
          exportOptions
        );
      } else {
        savedName = downloadCadastralDXF(
          config,
          areaStats,
          boundarySchedule,
          effectiveFilename,
          exportOptions
        );
      }

      const controlStatus = includeControlPoints
        ? 'including remote control station'
        : 'without distant control points (clean zoom-to-fit)';

      onExportSuccess?.(`Exported ${savedName} ${controlStatus}`);
      onClose();
    } catch (err) {
      console.error('CAD export failed:', err);
      setExportError(
        err instanceof Error
          ? `Failed to generate CAD export file: ${err.message}`
          : 'Failed to generate CAD export file.'
      );
    }
  };

  const selectedCount = [
    includeLayoutBorder,
    includeHeader,
    includeParcelBoundary,
    includeBeacons,
    includeBearingsDistances,
    includeDataTable,
    includeNorthArrow,
    includeFooter,
    includeRoads,
    includeGridLines,
    includeGridLabels,
    includeControlPoints,
  ].filter(Boolean).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 flex items-center justify-center">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-100">
                  CAD Export Studio (DWG / DXF)
                </h3>
                <span className="text-[11px] font-mono font-bold text-cyan-300">
                  v3.3.7
                </span>
              </div>
              <p className="text-xs text-slate-400">
                ITA-Cadastral-Studio • Select layers to export. Control points excluded by default for tight Zoom-to-Fit.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Format Selector */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFormat('dxf')}
              className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                format === 'dxf'
                  ? 'bg-cyan-500/15 border-cyan-500 text-cyan-200 shadow-md shadow-cyan-500/10'
                  : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <FileCode className={`w-5 h-5 mt-0.5 ${format === 'dxf' ? 'text-cyan-400' : 'text-slate-400'}`} />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  AutoCAD DXF (.dxf)
                  {format === 'dxf' && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                  Universal AC1009 ASCII format for AutoCAD, Civil 3D, QGIS & LibreCAD.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFormat('dwg')}
              className={`p-3 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                format === 'dwg'
                  ? 'bg-cyan-500/15 border-cyan-500 text-cyan-200 shadow-md shadow-cyan-500/10'
                  : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Layers className={`w-5 h-5 mt-0.5 ${format === 'dwg' ? 'text-cyan-400' : 'text-slate-400'}`} />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  AutoCAD Drawing (.dwg)
                  {format === 'dwg' && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                  Genuine binary AutoCAD DWG (AC1032) format for direct opening in AutoCAD with zero errors.
                </div>
              </div>
            </button>
          </div>

          {/* v3.2.8 Control Points Notice Card */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-amber-200/90 leading-relaxed">
              <span className="font-bold text-amber-300">Clean Zoom-to-Fit Protection (v3.2.8): </span>
              In surveying, control points (SGS pillars, town datums) are often thousands of feet away from the site.
              {controlInfo && controlInfo.isFar && (
                <span className="text-amber-100 font-semibold"> (Station {controlInfo.stationName} is ~{controlInfo.distFt.toLocaleString()} ft away). </span>
              )}
              Excluding control points ensures that when you open the file in CAD and use{' '}
              <span className="font-mono bg-amber-500/20 px-1 py-0.5 rounded text-amber-200 font-bold">Zoom Extents</span>,
              your parcel and layout fill the viewport immediately without blank space.
            </div>
          </div>

          {/* Quick Presets */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-between">
              <span>Quick Presets</span>
              <span className="text-slate-500 text-[10px] font-normal">Click to apply standard configuration</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleSelectPreset('parcel_only')}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-xs text-slate-200 text-left transition-colors flex items-center gap-2"
              >
                <Maximize2 className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                <div>
                  <div className="font-bold">Parcel Only</div>
                  <div className="text-[10px] text-slate-400">Pure boundary & roads</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPreset('standard')}
                className="px-3 py-2 rounded-xl bg-cyan-950/40 hover:bg-cyan-900/40 border border-cyan-700/60 text-xs text-cyan-100 text-left transition-colors flex items-center gap-2"
              >
                <Award className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <div>
                  <div className="font-bold text-cyan-200">Standard Plan (Default)</div>
                  <div className="text-[10px] text-cyan-300/70">Full sheet layout without CP</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPreset('complete')}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-xs text-slate-200 text-left transition-colors flex items-center gap-2"
              >
                <Layers className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                <div>
                  <div className="font-bold">Full Geodetic Plan</div>
                  <div className="text-[10px] text-slate-400">Includes control & grid</div>
                </div>
              </button>
            </div>
          </div>

          {/* Detailed Layer Selection */}
          <div className="space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Layers & Drawing Components ({selectedCount} Selected)</span>
            </div>

            {/* Section 1: Parcel & Geometry */}
            <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2.5">
              <div className="text-xs font-bold text-slate-300 flex items-center gap-2 border-b border-slate-800/80 pb-1.5">
                <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                Parcel Geometry & Infrastructure
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none hover:text-slate-100">
                  <input
                    type="checkbox"
                    checked={includeParcelBoundary}
                    onChange={(e) => setIncludeParcelBoundary(e.target.checked)}
                    className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                  />
                  <span>Parcel Boundary & Area Text</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none hover:text-slate-100">
                  <input
                    type="checkbox"
                    checked={includeBeacons}
                    onChange={(e) => setIncludeBeacons(e.target.checked)}
                    className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                  />
                  <span>Corner Beacons & Name Labels</span>
                </label>

                <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer select-none hover:text-slate-100">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={includeBearingsDistances}
                      onChange={(e) => setIncludeBearingsDistances(e.target.checked)}
                      className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                    />
                    <span>Parcel Edge Bearings & Distances</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {includeBearingsDistances ? 'Active on Edge' : 'Off (Standard: in Plan Data Table)'}
                  </span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none hover:text-slate-100">
                  <input
                    type="checkbox"
                    checked={includeRoads}
                    onChange={(e) => setIncludeRoads(e.target.checked)}
                    className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                  />
                  <span>Road Corridors & Reservations</span>
                </label>
              </div>
            </div>

            {/* Section 2: Sheet Layout & Documentation Blocks */}
            <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2.5">
              <div className="text-xs font-bold text-slate-300 flex items-center gap-2 border-b border-slate-800/80 pb-1.5">
                <Compass className="w-3.5 h-3.5 text-amber-400" />
                Cadastral Sheet Layout &amp; Documentation
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none hover:text-slate-100">
                  <input
                    type="checkbox"
                    checked={includeLayoutBorder}
                    onChange={(e) => setIncludeLayoutBorder(e.target.checked)}
                    className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                  />
                  <span>Master Sheet Border & Neatlines</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none hover:text-slate-100">
                  <input
                    type="checkbox"
                    checked={includeHeader}
                    onChange={(e) => setIncludeHeader(e.target.checked)}
                    className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                  />
                  <span>Title Block & Header Section</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none hover:text-slate-100">
                  <input
                    type="checkbox"
                    checked={includeDataTable}
                    onChange={(e) => setIncludeDataTable(e.target.checked)}
                    className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                  />
                  <span>Plan Data Table (Coordinates)</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none hover:text-slate-100">
                  <input
                    type="checkbox"
                    checked={includeFooter}
                    onChange={(e) => setIncludeFooter(e.target.checked)}
                    className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                  />
                  <span>Surveyor Certificate Footer</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer select-none hover:text-slate-100">
                  <input
                    type="checkbox"
                    checked={includeNorthArrow}
                    onChange={(e) => setIncludeNorthArrow(e.target.checked)}
                    className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                  />
                  <span>Vector North Arrow</span>
                </label>

                {/* Placement controls for Plan Data Table & North Arrow */}
                {(includeDataTable || includeNorthArrow) && (
                  <div className="col-span-1 sm:col-span-2 pt-2 border-t border-slate-800/80 space-y-2.5">
                    {includeDataTable && (
                      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs space-y-2.5">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-bold text-slate-200 flex items-center gap-1.5">
                              <Table className="w-3.5 h-3.5 text-cyan-400" />
                              Plan Data Table Placement
                            </span>
                            <span className="text-[10px] text-cyan-400 font-medium">960 ft (20 ft grid inset)</span>
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                            {[
                              { id: 'top', label: 'Top (Default)' },
                              { id: 'bottom', label: 'Bottom' },
                              { id: 'top_right', label: 'Top-Right' },
                              { id: 'top_left', label: 'Top-Left' },
                              { id: 'bottom_right', label: 'Btm-Right' },
                              { id: 'bottom_left', label: 'Btm-Left' },
                            ].map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setTablePlacement(opt.id as CadTablePlacement)}
                                className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all text-center ${
                                  tablePlacement === opt.id
                                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 hover:text-white border border-slate-700/60'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Plan Data Table Text Height Selector */}
                        <div className="pt-2 border-t border-slate-800/80">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="font-bold text-slate-200">
                              Plan Data Table Text Height
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setTableTextHeight((h) => Math.max(4, Number((h - 1).toFixed(1))))}
                                className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold flex items-center justify-center cursor-pointer"
                                aria-label="Decrease table text height"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min={4}
                                max={30}
                                step={1}
                                value={tableTextHeight}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  if (!Number.isNaN(v)) {
                                    setTableTextHeight(Math.max(4, Math.min(30, v)));
                                  }
                                }}
                                className="w-14 h-6 px-1.5 rounded-md bg-slate-950 border border-slate-700 text-center text-[11px] font-mono font-bold text-cyan-300 focus:outline-none focus:border-cyan-500"
                              />
                              <button
                                type="button"
                                onClick={() => setTableTextHeight((h) => Math.min(30, Number((h + 1).toFixed(1))))}
                                className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold flex items-center justify-center cursor-pointer"
                                aria-label="Increase table text height"
                              >
                                +
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                            {[6, 8, 10, 12, 14, 16].map((h) => (
                              <button
                                key={h}
                                type="button"
                                onClick={() => setTableTextHeight(h)}
                                className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all text-center cursor-pointer ${
                                  tableTextHeight === h
                                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 hover:text-white border border-slate-700/60'
                                }`}
                              >
                                {h === 10 ? '10 (Def)' : h}
                              </button>
                            ))}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1.5 leading-tight">
                            Fits 960 ft wide with 20 ft offset from left & right grid lines; columns auto-wrap based on text length and height.
                          </p>
                        </div>
                      </div>
                    )}

                    {includeNorthArrow && (
                      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-slate-200 flex items-center gap-1.5">
                            <Compass className="w-3.5 h-3.5 text-amber-400" />
                            Vector North Arrow Placement
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                          {[
                            { id: 'left', label: 'Left (Default)' },
                            { id: 'top_left', label: 'Top-Left' },
                            { id: 'top_right', label: 'Top-Right' },
                            { id: 'bottom_left', label: 'Bottom-Left' },
                            { id: 'bottom_right', label: 'Bottom-Right' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setNorthArrowPlacement(opt.id as CadNorthArrowPlacement)}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all text-center ${
                                northArrowPlacement === opt.id
                                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 hover:text-white border border-slate-700/60'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Section 3: Geodetic Control & Ghana Grid Net */}
            <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2.5">
              <div className="text-xs font-bold text-slate-300 flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                <span className="flex items-center gap-2">
                  <Grid className="w-3.5 h-3.5 text-indigo-400" />
                  National Grid & Geodetic Control Stations
                </span>
                <span className="text-[10px] text-cyan-400 font-mono">Grid On • Control Excluded</span>
              </div>
              <div className="space-y-2">
                {/* Control Points checkbox with warning highlight */}
                <div
                  className={`p-2.5 rounded-xl border transition-colors ${
                    includeControlPoints
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-100'
                      : 'bg-slate-900/60 border-slate-800 text-slate-300'
                  }`}
                >
                  <label className="flex items-start gap-2.5 text-xs cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeControlPoints}
                      onChange={(e) => setIncludeControlPoints(e.target.checked)}
                      className="rounded border-slate-700 text-amber-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4 mt-0.5"
                    />
                    <div>
                      <div className="font-bold flex items-center gap-2">
                        <span>Control Points & Reference Tie Lines</span>
                        {includeControlPoints && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            May expand extents
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        Exports the remote base station / SGS pillar and dashed tie line. Leave unchecked if you want AutoCAD
                        Zoom-to-Fit to frame only your site.
                      </p>
                    </div>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none hover:text-slate-200">
                    <input
                      type="checkbox"
                      checked={includeGridLines}
                      onChange={(e) => setIncludeGridLines(e.target.checked)}
                      className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                    />
                    <span>Ghana Grid Net Lines & Crosshairs</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none hover:text-slate-200">
                    <input
                      type="checkbox"
                      checked={includeGridLabels}
                      onChange={(e) => setIncludeGridLabels(e.target.checked)}
                      className="rounded border-slate-700 text-cyan-500 focus:ring-0 focus:ring-offset-0 bg-slate-800 w-4 h-4"
                    />
                    <span>Neatline Grid Coordinate Numbers</span>
                  </label>
                </div>

                {/* CAD Grid Line Style Selector */}
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-300 flex items-center justify-between">
                    <span>Grid Line Style in CAD Export</span>
                    <span className="text-[10px] font-mono text-cyan-300">
                      {gridLineStyle === 'border_trimmed' ? 'Technical Guidelines (2008)' : 'Classic Edge-Stop'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="group" aria-label="CAD Grid Line Style">
                    <button
                      type="button"
                      data-testid="cad-grid-style-border_trimmed"
                      aria-pressed={gridLineStyle === 'border_trimmed'}
                      onClick={() => setGridLineStyle('border_trimmed')}
                      className={`px-3 py-2 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                        gridLineStyle === 'border_trimmed'
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 font-bold'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      Border-to-Border Trimmed (Technical Guidelines)
                    </button>
                    <button
                      type="button"
                      data-testid="cad-grid-style-edge_ticks"
                      aria-pressed={gridLineStyle === 'edge_ticks'}
                      onClick={() => setGridLineStyle('edge_ticks')}
                      className={`px-3 py-2 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                        gridLineStyle === 'edge_ticks'
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 font-bold'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      Edge Ticks (Stop at Text)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2">
            The resulting plans and data can be reviewed by licensed surveyors, who determine whether the source data and generated output are suitable for their intended purpose.
          </p>

          {/* Filename Customization */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Export Filename
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customFilename}
                placeholder={`${defaultBaseName}${currentExtName}`}
                onChange={(e) => setCustomFilename(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
              />
              <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-2 rounded-xl flex-shrink-0">
                {currentExtName}
              </span>
            </div>
          </div>
          {/* Export Error Banner (if any) */}
          {exportError && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <span>{exportError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-950/90 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 ${
                includeControlPoints
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              }`}
            >
              {includeControlPoints ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  Control Points: Included
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                  Zoom-to-Fit: Tight Frame
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 text-xs font-black shadow-lg shadow-cyan-500/25 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download {format.toUpperCase()}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
