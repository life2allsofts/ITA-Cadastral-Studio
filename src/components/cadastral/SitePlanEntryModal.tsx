import React, { useState, useId } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Keyboard,
  MapPin,
  Plus,
  Trash2,
  Copy,
  Check,
  ArrowRight,
  X,
  Sparkles,
  Info,
  CheckCircle2,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { BeaconEntry, calculateParcelArea } from '../../utils/cadastralPlan';
import { ghanaGridToWGS84 } from '../../utils/ghanaGrid';
import { inspectRawCsvRows } from '../../utils/parsers';

interface SitePlanEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGeneratePlan: (beacons: BeaconEntry[], regionalNumber?: string, paperSize?: any, scaleRatio?: number) => void;
  onOpenGisAreaTool: () => void;
  onContinueCurrentPlan?: () => void;
  currentBeaconCount?: number;
}

const SAMPLE_CSV = `Northings, Eastings, Label
390532.20, 1311436.47, SGGA B1258/26/1
390529.81, 1311622.44, SGGA B1258/26/2
390291.10, 1311579.07, SGGA B1258/26/3
390305.96, 1311474.76, SGGA B1258/26/4`;

export const SitePlanEntryModal: React.FC<SitePlanEntryModalProps> = ({
  isOpen,
  onClose,
  onGeneratePlan,
  onOpenGisAreaTool,
  onContinueCurrentPlan,
  currentBeaconCount = 4,
}) => {
  const fileInputId = useId();
  const [activeTab, setActiveTab] = useState<'csv' | 'manual' | 'map'>('csv');
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [copiedSample, setCopiedSample] = useState(false);
  const [parsedBeacons, setParsedBeacons] = useState<BeaconEntry[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  // Target Layout Configuration (Paper Size & Scale)
  const [paperSize, setPaperSize] = useState<'A4' | 'A3' | 'A2' | 'A1' | 'A0'>('A4');
  const [scaleRatio, setScaleRatio] = useState<number>(2500);

  // Regional pillar prefix quick-stamper
  const [pillarPrefix, setPillarPrefix] = useState('SGGA B1258/26');

  // Manual input rows state: [Northings, Eastings, Label]
  const [manualRows, setManualRows] = useState<
    { id: string; northing: string; easting: string; label: string }[]
  >([
    { id: 'm1', northing: '390532.20', easting: '1311436.47', label: 'SGGA B1258/26/1' },
    { id: 'm2', northing: '390529.81', easting: '1311622.44', label: 'SGGA B1258/26/2' },
    { id: 'm3', northing: '390291.10', easting: '1311579.07', label: 'SGGA B1258/26/3' },
    { id: 'm4', northing: '390305.96', easting: '1311474.76', label: 'SGGA B1258/26/4' },
  ]);

  // Quick multi-line paste modal toggle
  const [isQuickPasteOpen, setIsQuickPasteOpen] = useState(false);
  const [quickPasteText, setQuickPasteText] = useState('');

  // Startup Greeting & "Do not show again" preference (v3.3.0)
  const [doNotShowAgain, setDoNotShowAgain] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mapforge_hide_siteplan_on_startup') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleDoNotShowAgain = (checked: boolean) => {
    setDoNotShowAgain(checked);
    try {
      if (checked) {
        localStorage.setItem('mapforge_hide_siteplan_on_startup', 'true');
      } else {
        localStorage.removeItem('mapforge_hide_siteplan_on_startup');
      }
    } catch {
      // ignore
    }
  };

  if (!isOpen) return null;

  const handleCopySample = () => {
    navigator.clipboard.writeText(SAMPLE_CSV);
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 2000);
  };

  const parseInputText = (text: string) => {
    try {
      const rows = inspectRawCsvRows(text);
      if (rows.length === 0) {
        setParseError('No valid survey points found. Please check coordinates format.');
        setParsedBeacons([]);
        return [];
      }
      const beacons: BeaconEntry[] = rows.map((r, idx) => {
        const wgs = ghanaGridToWGS84(r.easting, r.northing);
        return {
          id: `beacon_imp_${Date.now()}_${idx + 1}`,
          name: r.beaconName || `SGGA B1258/26/${idx + 1}`,
          northingFt: r.northing,
          eastingFt: r.easting,
          lat: wgs.lat,
          lon: wgs.lon,
        };
      });
      setParseError(null);
      setParsedBeacons(beacons);
      return beacons;
    } catch (err: any) {
      setParseError(err.message || 'Error parsing CSV file');
      setParsedBeacons([]);
      return [];
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setCsvText(content);
        parseInputText(content);
      }
    };
    reader.readAsText(file);
  };

  const handleGenerateFromCsv = () => {
    const beacons = parsedBeacons.length > 0 ? parsedBeacons : parseInputText(csvText);
    if (beacons.length >= 3) {
      onGeneratePlan(beacons, pillarPrefix, paperSize, scaleRatio);
      onClose();
    } else {
      setParseError('At least 3 corner beacons are required to construct a closed cadastral parcel.');
    }
  };

  const handleApplyPrefix = () => {
    if (!pillarPrefix.trim()) return;
    setManualRows((prev) =>
      prev.map((r, idx) => ({
        ...r,
        label: `${pillarPrefix.trim()}/${idx + 1}`,
      }))
    );
  };

  const handleProcessQuickPaste = () => {
    if (!quickPasteText.trim()) return;
    try {
      const rows = inspectRawCsvRows(quickPasteText);
      if (rows.length >= 3) {
        setManualRows(
          rows.map((r, idx) => ({
            id: `paste_${Date.now()}_${idx + 1}`,
            northing: r.northing.toFixed(2),
            easting: r.easting.toFixed(2),
            label: r.beaconName || `${pillarPrefix}/${idx + 1}`,
          }))
        );
        setIsQuickPasteOpen(false);
        setQuickPasteText('');
        setParseError(null);
      } else {
        setParseError('Please provide at least 3 rows in format: Northings, Eastings, Label');
      }
    } catch {
      setParseError('Failed to parse coordinates. Check format: Northings, Eastings, Label');
    }
  };

  const handleLoadStandardSample = () => {
    setManualRows([
      { id: 'm1', northing: '390532.20', easting: '1311436.47', label: 'SGGA B1258/26/1' },
      { id: 'm2', northing: '390529.81', easting: '1311622.44', label: 'SGGA B1258/26/2' },
      { id: 'm3', northing: '390291.10', easting: '1311579.07', label: 'SGGA B1258/26/3' },
      { id: 'm4', northing: '390305.96', easting: '1311474.76', label: 'SGGA B1258/26/4' },
    ]);
  };

  const handleAddManualRow = () => {
    const nextIdx = manualRows.length + 1;
    setManualRows([
      ...manualRows,
      {
        id: `m_${Date.now()}_${nextIdx}`,
        northing: '',
        easting: '',
        label: `${pillarPrefix}/${nextIdx}`,
      },
    ]);
  };

  const handleRemoveManualRow = (id: string) => {
    if (manualRows.length <= 3) return;
    setManualRows(manualRows.filter((r) => r.id !== id));
  };

  const handleManualRowChange = (id: string, field: 'northing' | 'easting' | 'label', val: string) => {
    setManualRows(manualRows.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  };

  const handleGenerateFromManual = () => {
    const validRows = manualRows.filter(
      (r) => r.northing.trim() !== '' && r.easting.trim() !== '' && !isNaN(Number(r.northing)) && !isNaN(Number(r.easting))
    );

    if (validRows.length < 3) {
      setParseError('Please enter valid numeric Northings and Eastings for at least 3 parcel corners.');
      return;
    }

    const beacons: BeaconEntry[] = validRows.map((r, idx) => {
      const n = parseFloat(r.northing);
      const e = parseFloat(r.easting);
      const wgs = ghanaGridToWGS84(e, n);
      return {
        id: `beacon_manual_${Date.now()}_${idx + 1}`,
        name: r.label.trim() || `${pillarPrefix}/${idx + 1}`,
        northingFt: n,
        eastingFt: e,
        lat: wgs.lat,
        lon: wgs.lon,
      };
    });

    onGeneratePlan(beacons, pillarPrefix, paperSize, scaleRatio);
    onClose();
  };

  // Preview metrics
  const activeBeaconsPreview = activeTab === 'manual'
    ? manualRows.filter((r) => !isNaN(Number(r.northing)) && !isNaN(Number(r.easting)) && r.northing.trim() !== '')
        .map((r, idx) => {
          const n = parseFloat(r.northing);
          const e = parseFloat(r.easting);
          const wgs = ghanaGridToWGS84(e, n);
          return {
            id: r.id || `${idx}`,
            name: r.label,
            northingFt: n,
            eastingFt: e,
            lat: wgs.lat,
            lon: wgs.lon,
          };
        })
    : (parsedBeacons.length > 0 ? parsedBeacons : inspectRawCsvRows(csvText).map((r, idx) => {
        const wgs = ghanaGridToWGS84(r.easting, r.northing);
        return {
          id: `preview_${idx}`,
          name: r.beaconName,
          northingFt: r.northing,
          eastingFt: r.easting,
          lat: wgs.lat,
          lon: wgs.lon,
        };
      }));

  const areaPreview = activeBeaconsPreview.length >= 3 ? calculateParcelArea(activeBeaconsPreview) : null;

  return (
    <div className="fixed inset-0 z-[1000000] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-3xl bg-slate-900 border border-amber-500/50 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between select-none">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center font-bold shadow-md shadow-amber-500/20">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white tracking-tight">
                  Statutory Lands Commission Site Plan Generator
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  v3.3.0
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Standard Ghana Grid (EPSG:2136) coordinate format: <span className="text-amber-300 font-mono font-bold">Northings, Eastings, Label</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab navigation: CSV Import | Manual Coordinates | Area Polygon Tool */}
        <div className="px-5 pt-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('csv')}
              className={`px-3.5 py-2 rounded-t-xl text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-2 ${
                activeTab === 'csv'
                  ? 'border-amber-400 text-amber-300 bg-slate-900/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Upload className="w-4 h-4 text-emerald-400" />
              <span>1. Import CSV File</span>
            </button>

            <button
              onClick={() => setActiveTab('manual')}
              className={`px-3.5 py-2 rounded-t-xl text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-2 ${
                activeTab === 'manual'
                  ? 'border-amber-400 text-amber-300 bg-slate-900/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Keyboard className="w-4 h-4 text-cyan-400" />
              <span>2. Enter Coordinates Manually</span>
            </button>

            <button
              onClick={() => setActiveTab('map')}
              className={`px-3.5 py-2 rounded-t-xl text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-2 ${
                activeTab === 'map'
                  ? 'border-amber-400 text-amber-300 bg-slate-900/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapPin className="w-4 h-4 text-pink-400" />
              <span>3. Area Polygon Tool (GIS Map)</span>
            </button>
          </div>

          {onContinueCurrentPlan && currentBeaconCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onContinueCurrentPlan();
                onClose();
              }}
              className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>View Current Plan ({currentBeaconCount} pts)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-slate-200">
          {/* TAB 1: CSV IMPORT */}
          {activeTab === 'csv' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-amber-400" />
                    Required Column Order: Northings, Eastings, Label
                  </span>
                  <button
                    onClick={handleCopySample}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {copiedSample ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSample ? 'Copied!' : 'Copy Sample Format'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Upload or paste your Ghana National Grid (EPSG:2136) survey points in survey feet. Format supports comma, tab, space, or semicolon separated columns:
                </p>
                <div className="bg-slate-900/90 rounded-xl p-2.5 font-mono text-[11px] text-emerald-300 border border-slate-800 select-all">
                  390532.20, 1311436.47, SGGA B1258/26/1<br />
                  390529.81, 1311622.44, SGGA B1258/26/2<br />
                  390291.10, 1311579.07, SGGA B1258/26/3<br />
                  390305.96, 1311474.76, SGGA B1258/26/4
                </div>
              </div>

              {/* File upload drag zone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={fileInputId}
                    className="h-28 border-2 border-dashed border-slate-700 hover:border-amber-400/80 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors bg-slate-950/40 text-center"
                  >
                    <Upload className="w-6 h-6 text-amber-400 animate-bounce" />
                    <span className="text-xs font-bold text-slate-200">Click to Browse CSV / TXT File</span>
                    <span className="text-[10px] text-slate-400">Supports .csv, .txt, .dat</span>
                  </label>
                  <input
                    id={fileInputId}
                    type="file"
                    accept=".csv,.txt,.dat"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Or Paste CSV Data Directly:
                  </label>
                  <textarea
                    rows={4}
                    value={csvText}
                    onChange={(e) => {
                      setCsvText(e.target.value);
                      parseInputText(e.target.value);
                    }}
                    placeholder="Paste Northings, Eastings, Label..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 font-mono text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Parse error alert */}
              {parseError && (
                <div className="p-3 bg-red-950/40 border border-red-500/50 rounded-xl text-xs text-red-300 flex items-center gap-2">
                  <X className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{parseError}</span>
                </div>
              )}

              {/* Parsed Points Live Summary */}
              {activeBeaconsPreview.length > 0 && (
                <div className="p-3 bg-emerald-950/30 border border-emerald-500/40 rounded-xl flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="font-bold text-emerald-300">
                      Detected {activeBeaconsPreview.length} Corner Beacons
                    </span>
                  </div>
                  {areaPreview && (
                    <span className="font-mono text-amber-300 font-bold">
                      Area: {areaPreview.acres.toFixed(3)} Acres ({areaPreview.hectares.toFixed(3)} Ha)
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MANUAL COORDINATES ENTRY */}
          {activeTab === 'manual' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-200">
                    Input Corner Coordinates (Northings, Eastings, Label)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Required coordinate format: <span className="text-amber-300 font-mono font-bold">Northings, Eastings, Label</span> (Ghana Grid EPSG:2136 survey feet).
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setIsQuickPasteOpen(!isQuickPasteOpen)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer border border-cyan-500/30"
                    title="Paste multi-line coordinates in Northings, Eastings, Label format"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Paste Lines</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadStandardSample}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer border border-amber-500/30"
                    title="Load standard 4-corner cadastral plot"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Sample Plot</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddManualRow}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Corner</span>
                  </button>
                </div>
              </div>

              {/* Quick Multi-Line Paste Box (Expandable) */}
              {isQuickPasteOpen && (
                <div className="p-3 bg-slate-950 rounded-2xl border border-cyan-500/40 space-y-2 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                      <Copy className="w-3.5 h-3.5" />
                      Paste Multi-Line Coordinates (Northings, Eastings, Label):
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsQuickPasteOpen(false)}
                      className="text-slate-400 hover:text-white text-xs cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={quickPasteText}
                    onChange={(e) => setQuickPasteText(e.target.value)}
                    placeholder="390532.20, 1311436.47, SGGA B1258/26/1&#10;390529.81, 1311622.44, SGGA B1258/26/2&#10;390291.10, 1311579.07, SGGA B1258/26/3&#10;390305.96, 1311474.76, SGGA B1258/26/4"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 font-mono text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setQuickPasteText(SAMPLE_CSV)}
                      className="px-2 py-1 text-[11px] text-slate-400 hover:text-amber-300 cursor-pointer"
                    >
                      Insert Sample
                    </button>
                    <button
                      type="button"
                      onClick={handleProcessQuickPaste}
                      className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
                    >
                      Parse &amp; Populate Table
                    </button>
                  </div>
                </div>
              )}

              {/* Pillar Prefix Stamper Bar */}
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400 font-semibold text-[11px]">Regional Prefix:</span>
                  <input
                    type="text"
                    value={pillarPrefix}
                    onChange={(e) => setPillarPrefix(e.target.value)}
                    placeholder="e.g. SGGA B1258/26"
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-amber-300 font-mono font-bold w-36 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPrefix}
                    className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold cursor-pointer transition-colors"
                    title="Apply prefix to all rows as prefix/1, prefix/2..."
                  >
                    Apply to All
                  </button>
                </div>
                <div className="flex items-center gap-1 text-[10px]">
                  <span className="text-slate-500">Presets:</span>
                  {['SGGA B1258/26', 'SGGA.C3335/26', 'SGA 105/26'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPillarPrefix(p)}
                      className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 font-mono cursor-pointer border border-slate-800"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rows Table */}
              <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/50 max-h-60 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800 sticky top-0">
                    <tr>
                      <th className="py-2 px-3 w-12">#</th>
                      <th className="py-2 px-3 text-amber-300">Northings (ft)</th>
                      <th className="py-2 px-3 text-cyan-300">Eastings (ft)</th>
                      <th className="py-2 px-3 text-emerald-300">Corner Label</th>
                      <th className="py-2 px-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {manualRows.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-1.5 px-3 text-slate-400 font-bold">{idx + 1}</td>
                        <td className="py-1.5 px-3">
                          <input
                            type="text"
                            value={row.northing}
                            onChange={(e) => handleManualRowChange(row.id, 'northing', e.target.value)}
                            placeholder="e.g. 390532.20"
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs text-amber-200 focus:outline-none focus:border-amber-400 font-mono font-bold"
                          />
                        </td>
                        <td className="py-1.5 px-3">
                          <input
                            type="text"
                            value={row.easting}
                            onChange={(e) => handleManualRowChange(row.id, 'easting', e.target.value)}
                            placeholder="e.g. 1311436.47"
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs text-cyan-200 focus:outline-none focus:border-amber-400 font-mono font-bold"
                          />
                        </td>
                        <td className="py-1.5 px-3">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) => handleManualRowChange(row.id, 'label', e.target.value)}
                            placeholder={`${pillarPrefix}/${idx + 1}`}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-400 font-mono font-semibold"
                          />
                        </td>
                        <td className="py-1.5 px-3 text-center">
                          {manualRows.length > 3 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveManualRow(row.id)}
                              className="text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                              title="Delete row"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SHARED STATUTORY SHEET CONFIGURATION BAR */}
          <div className="p-3 bg-slate-950/90 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Target Site Plan Sheet:
              </span>
              <div className="flex items-center gap-1.5">
                <label className="text-[11px] text-slate-400">Paper Size:</label>
                <select
                  value={paperSize}
                  onChange={(e) => setPaperSize(e.target.value as any)}
                  className="bg-slate-900 border border-slate-700 text-amber-300 font-bold rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-amber-400"
                >
                  <option value="A4">A4 (1×1 Grid Cell)</option>
                  <option value="A3">A3 (2×2 Grid Cells)</option>
                  <option value="A2">A2 (3×3 Grid Cells)</option>
                  <option value="A1">A1 (5×5 Grid Cells)</option>
                  <option value="A0">A0 (7×7 Grid Cells)</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <label className="text-[11px] text-slate-400">Scale:</label>
                <select
                  value={scaleRatio}
                  onChange={(e) => setScaleRatio(Number(e.target.value))}
                  className="bg-slate-900 border border-slate-700 text-cyan-300 font-bold rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-cyan-400"
                >
                  <option value={1250}>1 : 1,250</option>
                  <option value={2500}>1 : 2,500 (Standard)</option>
                  <option value={5000}>1 : 5,000</option>
                  <option value={10000}>1 : 10,000</option>
                </select>
              </div>
            </div>
            <div className="text-[11px] font-mono text-emerald-400 font-semibold">
              Grid: 1,000 ft Golden West (EPSG:2136)
            </div>
          </div>

          {/* TAB 3: AREA POLYGON TOOL ON GIS MAP */}
          {activeTab === 'map' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-950/40 via-indigo-950/40 to-slate-950 border border-purple-500/40 space-y-3">
                <div className="flex items-center gap-2 text-purple-300 font-extrabold text-sm">
                  <MapPin className="w-5 h-5 text-pink-400" />
                  <span>Draft Parcel Boundaries Interactively on Satellite Imagery</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  The Site Plan Generator is separated from the GIS Map, but connected: clicking below opens the GIS Map and immediately arms the <strong className="text-pink-300">Polygon Area Tool</strong>.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] font-mono text-slate-300">
                  <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <span className="text-pink-400 font-bold block mb-1">Step 1</span>
                    Click corners on satellite imagery to plot boundary vertices.
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <span className="text-purple-400 font-bold block mb-1">Step 2</span>
                    Double-click or click Close Polygon to finish drafting.
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                    <span className="text-emerald-400 font-bold block mb-1">Step 3</span>
                    Click &ldquo;Generate Cadastral Plan&rdquo; to launch the official plan sheet!
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onOpenGisAreaTool();
                    onClose();
                  }}
                  className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 hover:from-pink-400 hover:to-indigo-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-950/30 transition-all cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Open GIS Map &amp; Draw with Area Polygon Tool</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between select-none">
          <div className="flex items-center gap-3">
            {onContinueCurrentPlan && currentBeaconCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onContinueCurrentPlan();
                  onClose();
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                <span>Continue Active Plan</span>
              </button>
            )}

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-400 hover:text-amber-300 transition-colors select-none">
              <input
                type="checkbox"
                checked={doNotShowAgain}
                onChange={(e) => handleToggleDoNotShowAgain(e.target.checked)}
                className="rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer w-3.5 h-3.5"
              />
              <span className="hidden sm:inline">Do not show window on startup</span>
              <span className="sm:hidden text-[10px]">Don&apos;t show on startup</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {activeTab === 'csv' && (
              <button
                type="button"
                onClick={handleGenerateFromCsv}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Generate Statutory Site Plan</span>
              </button>
            )}

            {activeTab === 'manual' && (
              <button
                type="button"
                onClick={handleGenerateFromManual}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Generate Statutory Site Plan</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
