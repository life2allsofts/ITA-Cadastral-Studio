import React, { useState, useId, useEffect } from 'react';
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
  ArrowLeft,
  X,
  Sparkles,
  Info,
  CheckCircle2,
  Layers,
  RotateCcw,
  Compass,
  Terminal,
  FileCode,
  Maximize2,
  Minimize2,
  Map as MapIcon,
} from 'lucide-react';
import { MapDataset, MapPoint, MapLine } from '../../types';
import { BeaconEntry, calculateParcelArea } from '../../utils/cadastralPlan';
import { ghanaGridToWGS84 } from '../../utils/ghanaGrid';
import { inspectRawCsvRows, RawParsedCsvRow } from '../../utils/parsers';
import { BrandLogo } from '../BrandLogo';

export interface CsvPointEntry {
  id: string;
  northing: string;
  easting: string;
  label: string;
  role: 'corner' | 'control' | 'closure' | 'excluded';
}

interface SitePlanEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGeneratePlan: (
    beacons: BeaconEntry[],
    regionalNumber?: string,
    paperSize?: any,
    scaleRatio?: number,
    controlPoint?: any,
    closurePoint?: any
  ) => void;
  onOpenGisAreaTool: () => void;
  onShowOnGisMap?: (dataset: MapDataset) => void;
  onContinueCurrentPlan?: () => void;
  currentBeaconCount?: number;
  initialCsvText?: string;
  initialPoints?: CsvPointEntry[];
  initialActiveTab?: 'csv' | 'manual' | 'map';
  initialCsvSubView?: 'input' | 'roles';
}

const SAMPLE_4PT_CSV = `Northings, Eastings, Label
390532.20, 1311436.47, SGGA B1258/26/1
390529.81, 1311622.44, SGGA B1258/26/2
390291.10, 1311579.07, SGGA B1258/26/3
390305.96, 1311474.76, SGGA B1258/26/4`;

const SAMPLE_6PT_CSV = `Northings, Eastings, Label
398265.77, 1285606.78, SGGA 101/03/34
380331.76, 1294702.33, SGGA G4250/24/1
380343.89, 1294800.95, SGGA G4250/24/2
380273.25, 1294800.21, SGGA G4250/24/3
380257.88, 1294703.70, SGGA G4250/24/4
397904.20, 1285863.54, SGGA 101 03 35`;

export const SitePlanEntryModal: React.FC<SitePlanEntryModalProps> = ({
  isOpen,
  onClose,
  onGeneratePlan,
  onOpenGisAreaTool,
  onShowOnGisMap,
  onContinueCurrentPlan,
  currentBeaconCount = 4,
  initialCsvText,
  initialPoints,
  initialActiveTab,
  initialCsvSubView,
}) => {
  const fileInputId = useId();
  const [activeTab, setActiveTab] = useState<'csv' | 'manual' | 'map'>('csv');
  const [csvSubView, setCsvSubView] = useState<'input' | 'roles'>('input');
  const [csvText, setCsvText] = useState(initialCsvText || SAMPLE_6PT_CSV);
  const [copiedSample, setCopiedSample] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  // Fullscreen support
  const [internalFullscreen, setInternalFullscreen] = useState(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  useEffect(() => {
    const handleFsChange = () => {
      setInternalFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Sync initial state when modal is opened
  useEffect(() => {
    if (isOpen) {
      if (initialPoints && initialPoints.length > 0) {
        setCsvPoints(initialPoints);
        setActiveTab(initialActiveTab || 'csv');
        setCsvSubView(initialCsvSubView || 'roles');
      } else if (initialCsvText) {
        setCsvText(initialCsvText);
        try {
          const rows = inspectRawCsvRows(initialCsvText);
          if (rows.length > 0) {
            setCsvPoints(parseRowsToEntries(rows));
          }
        } catch {
          // ignore
        }
        setActiveTab(initialActiveTab || 'csv');
        setCsvSubView(initialCsvSubView || 'input');
      } else {
        setActiveTab(initialActiveTab || 'csv');
        setCsvSubView(initialCsvSubView || 'input');
      }
    }
  }, [isOpen, initialPoints, initialCsvText, initialActiveTab, initialCsvSubView]);

  // Target Layout Configuration (Paper Size & Scale)
  const [paperSize, setPaperSize] = useState<'A4' | 'A3' | 'A2' | 'A1' | 'A0'>('A4');
  const [scaleRatio, setScaleRatio] = useState<number>(2500);

  // Regional pillar prefix quick-stamper
  const [pillarPrefix, setPillarPrefix] = useState('SGGA B1258/26');

  // Convert raw parsed rows into interactive point entries with roles
  const parseRowsToEntries = (rows: RawParsedCsvRow[]): CsvPointEntry[] => {
    const is6Pt = rows.length >= 6;
    return rows.map((r, idx) => {
      let role: 'corner' | 'control' | 'closure' | 'excluded' = 'corner';
      if (is6Pt) {
        if (idx === 0) role = 'control';
        else if (idx === rows.length - 1) role = 'closure';
        else role = 'corner';
      }
      return {
        id: `csv_pt_${Date.now()}_${idx}`,
        northing: r.northing.toFixed(2),
        easting: r.easting.toFixed(2),
        label: r.beaconName || `${pillarPrefix}/${idx + 1}`,
        role,
      };
    });
  };

  // Parsed CSV points state
  const [csvPoints, setCsvPoints] = useState<CsvPointEntry[]>(() => {
    try {
      const rows = inspectRawCsvRows(initialCsvText || SAMPLE_6PT_CSV);
      return parseRowsToEntries(rows);
    } catch {
      return [];
    }
  });

  // Manual input rows state: [Northings, Eastings, Label, Role]
  const [manualRows, setManualRows] = useState<CsvPointEntry[]>([
    { id: 'm0', northing: '398265.77', easting: '1285606.78', label: 'SGGA 101/03/34', role: 'control' },
    { id: 'm1', northing: '380331.76', easting: '1294702.33', label: 'SGGA G4250/24/1', role: 'corner' },
    { id: 'm2', northing: '380343.89', easting: '1294800.95', label: 'SGGA G4250/24/2', role: 'corner' },
    { id: 'm3', northing: '380273.25', easting: '1294800.21', label: 'SGGA G4250/24/3', role: 'corner' },
    { id: 'm4', northing: '380257.88', easting: '1294703.70', label: 'SGGA G4250/24/4', role: 'corner' },
    { id: 'm5', northing: '397904.20', easting: '1285863.54', label: 'SGGA 101 03 35', role: 'closure' },
  ]);

  // Quick multi-line paste modal toggle
  const [isQuickPasteOpen, setIsQuickPasteOpen] = useState(false);
  const [quickPasteText, setQuickPasteText] = useState('');

  // Startup Greeting & "Do not show again" preference
  const [doNotShowAgain, setDoNotShowAgain] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ita_cadastral_studio_hide_siteplan_on_startup') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleDoNotShowAgain = (checked: boolean) => {
    setDoNotShowAgain(checked);
    try {
      if (checked) {
        localStorage.setItem('ita_cadastral_studio_hide_siteplan_on_startup', 'true');
      } else {
        localStorage.removeItem('ita_cadastral_studio_hide_siteplan_on_startup');
      }
    } catch {
      // ignore
    }
  };

  if (!isOpen) return null;

  const handleCopySample = () => {
    navigator.clipboard.writeText(SAMPLE_6PT_CSV);
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 2000);
  };

  const handleParseCsvText = (text: string) => {
    try {
      const rows = inspectRawCsvRows(text);
      if (rows.length === 0) {
        setParseError('No valid survey points found. Please check coordinates format.');
        return false;
      }
      const entries = parseRowsToEntries(rows);
      setCsvPoints(entries);
      setParseError(null);
      return true;
    } catch (err: any) {
      setParseError(err.message || 'Error parsing CSV file');
      return false;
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
        if (handleParseCsvText(content)) {
          setCsvSubView('roles');
        }
      }
    };
    reader.readAsText(file);
  };

  const handleLoadSample = (sampleType: '4pt' | '6pt') => {
    const text = sampleType === '6pt' ? SAMPLE_6PT_CSV : SAMPLE_4PT_CSV;
    setCsvText(text);
    handleParseCsvText(text);
    setCsvSubView('roles');
  };

  // Change point role cleanly with mutual exclusivity for Control & Closure
  const handleChangeRole = (
    pointId: string,
    newRole: 'corner' | 'control' | 'closure' | 'excluded',
    target: 'csv' | 'manual' = 'csv'
  ) => {
    const updater = (prev: CsvPointEntry[]) =>
      prev.map((pt) => {
        if (pt.id === pointId) {
          return { ...pt, role: newRole };
        }
        // If assigning a new control point, revert previous control point to corner
        if (newRole === 'control' && pt.role === 'control') {
          return { ...pt, role: 'corner' as const };
        }
        // If assigning a new closure point, revert previous closure point to corner
        if (newRole === 'closure' && pt.role === 'closure') {
          return { ...pt, role: 'corner' as const };
        }
        return pt;
      });

    if (target === 'csv') {
      setCsvPoints(updater);
    } else {
      setManualRows(updater);
    }
  };

  const handlePointFieldChange = (
    pointId: string,
    field: 'northing' | 'easting' | 'label',
    value: string,
    target: 'csv' | 'manual' = 'csv'
  ) => {
    const updater = (prev: CsvPointEntry[]) =>
      prev.map((pt) => (pt.id === pointId ? { ...pt, [field]: value } : pt));
    if (target === 'csv') {
      setCsvPoints(updater);
    } else {
      setManualRows(updater);
    }
  };

  const handleAddPointRow = (target: 'csv' | 'manual' = 'csv') => {
    const currentList = target === 'csv' ? csvPoints : manualRows;
    const newIdx = currentList.length + 1;
    const newPt: CsvPointEntry = {
      id: `pt_${Date.now()}_${newIdx}`,
      northing: '',
      easting: '',
      label: `${pillarPrefix}/${newIdx}`,
      role: 'corner',
    };
    if (target === 'csv') {
      setCsvPoints([...csvPoints, newPt]);
    } else {
      setManualRows([...manualRows, newPt]);
    }
  };

  const handleRemovePointRow = (pointId: string, target: 'csv' | 'manual' = 'csv') => {
    if (target === 'csv') {
      if (csvPoints.length <= 3) return;
      setCsvPoints(csvPoints.filter((pt) => pt.id !== pointId));
    } else {
      if (manualRows.length <= 3) return;
      setManualRows(manualRows.filter((pt) => pt.id !== pointId));
    }
  };

  const handleApplyPrefix = (target: 'csv' | 'manual' = 'csv') => {
    if (!pillarPrefix.trim()) return;
    const updater = (prev: CsvPointEntry[]) =>
      prev.map((r, idx) => ({
        ...r,
        label: `${pillarPrefix.trim()}/${idx + 1}`,
      }));
    if (target === 'csv') {
      setCsvPoints(updater);
    } else {
      setManualRows(updater);
    }
  };

  // Resolve fresh CSV entries when user clicks actions directly from raw CSV paste/upload view
  const getResolvedCsvEntries = (): CsvPointEntry[] => {
    if (csvSubView === 'roles') {
      return csvPoints;
    }
    try {
      const rows = inspectRawCsvRows(csvText);
      if (rows.length > 0) {
        const entries = parseRowsToEntries(rows);
        setCsvPoints(entries);
        return entries;
      }
    } catch {
      // fall through to existing csvPoints
    }
    return csvPoints;
  };

  // Convert points to cadastral plan generation package
  const handleGeneratePlan = (targetList: CsvPointEntry[]) => {
    const cornerRows = targetList.filter(
      (r) =>
        r.role === 'corner' &&
        r.northing.trim() !== '' &&
        r.easting.trim() !== '' &&
        !isNaN(Number(r.northing)) &&
        !isNaN(Number(r.easting))
    );

    if (cornerRows.length < 3) {
      setParseError('At least 3 valid Plot Corners are required to construct a closed cadastral parcel.');
      return;
    }

    const beacons: BeaconEntry[] = cornerRows.map((r, idx) => {
      const n = parseFloat(r.northing);
      const e = parseFloat(r.easting);
      const wgs = ghanaGridToWGS84(e, n);
      return {
        id: `beacon_gen_${Date.now()}_${idx + 1}`,
        name: r.label.trim() || `${pillarPrefix}/${idx + 1}`,
        northingFt: n,
        eastingFt: e,
        lat: wgs.lat,
        lon: wgs.lon,
      };
    });

    // Control Station extraction
    const ctrlRow = targetList.find(
      (r) =>
        r.role === 'control' &&
        r.northing.trim() !== '' &&
        r.easting.trim() !== '' &&
        !isNaN(Number(r.northing)) &&
        !isNaN(Number(r.easting))
    );
    const controlPoint = ctrlRow
      ? {
          name: ctrlRow.label.trim() || 'CONTROL',
          northingFt: parseFloat(ctrlRow.northing),
          eastingFt: parseFloat(ctrlRow.easting),
          lat: ghanaGridToWGS84(parseFloat(ctrlRow.easting), parseFloat(ctrlRow.northing)).lat,
          lon: ghanaGridToWGS84(parseFloat(ctrlRow.easting), parseFloat(ctrlRow.northing)).lon,
          role: 'control' as const,
        }
      : null;

    // Closure Station extraction
    const closeRow = targetList.find(
      (r) =>
        r.role === 'closure' &&
        r.northing.trim() !== '' &&
        r.easting.trim() !== '' &&
        !isNaN(Number(r.northing)) &&
        !isNaN(Number(r.easting))
    );
    const closurePoint = closeRow
      ? {
          name: closeRow.label.trim() || 'CLOSURE',
          northingFt: parseFloat(closeRow.northing),
          eastingFt: parseFloat(closeRow.easting),
          lat: ghanaGridToWGS84(parseFloat(closeRow.easting), parseFloat(closeRow.northing)).lat,
          lon: ghanaGridToWGS84(parseFloat(closeRow.easting), parseFloat(closeRow.northing)).lon,
          role: 'closure' as const,
        }
      : null;

    onGeneratePlan(beacons, pillarPrefix, paperSize, scaleRatio, controlPoint, closurePoint);
    onClose();
  };

  // Plot CSV / pasted / manual coordinates onto the interactive GIS Map
  const handleShowOnGisMap = (targetList: CsvPointEntry[]) => {
    const validRows = targetList.filter(
      (r) =>
        r.role !== 'excluded' &&
        r.northing.trim() !== '' &&
        r.easting.trim() !== '' &&
        !isNaN(Number(r.northing)) &&
        !isNaN(Number(r.easting))
    );

    if (validRows.length === 0) {
      setParseError('At least 1 valid coordinate row is required to display on GIS Map.');
      return;
    }

    const now = Date.now();
    const points: MapPoint[] = [];
    const cornerCoords: [number, number][] = [];
    let controlPoint: MapPoint | null = null;
    let firstCornerCoord: [number, number] | null = null;

    validRows.forEach((r, idx) => {
      const n = parseFloat(r.northing);
      const e = parseFloat(r.easting);
      const wgs = ghanaGridToWGS84(e, n);
      const isControl = r.role === 'control';
      const isClosure = r.role === 'closure';
      const isCorner = r.role === 'corner';

      const pt: MapPoint = {
        id: `gis_entry_pt_${idx + 1}_${now}`,
        name: r.label.trim() || `${pillarPrefix}/${idx + 1}`,
        lat: wgs.lat,
        lon: wgs.lon,
        eastingFt: e,
        northingFt: n,
        group: isControl ? 'Control Point (Base)' : isClosure ? 'Closure Control Point' : 'Plot Corner',
        color: isControl ? '#ef4444' : isClosure ? '#8b5cf6' : '#ec4899',
        markerStyle: isControl ? 'triangle' : isClosure ? 'square' : 'circle',
        details: {
          'Northing (X)': `${n.toFixed(2)} ft`,
          'Easting (Y)': `${e.toFixed(2)} ft`,
          Role: isControl ? 'Control Station' : isClosure ? 'Closure Check Station' : 'Boundary Corner',
        },
      };

      points.push(pt);
      if (isControl && !controlPoint) controlPoint = pt;
      if (isCorner) {
        cornerCoords.push([wgs.lat, wgs.lon]);
        if (!firstCornerCoord) firstCornerCoord = [wgs.lat, wgs.lon];
      }
    });

    const lines: MapLine[] = [];
    const planLabel = pillarPrefix.trim() || 'Cadastral Parcel';
    if (cornerCoords.length >= 3) {
      lines.push({
        id: `parcel_boundary_gis_${now}`,
        name: `${planLabel} - Parcel Boundary`,
        coordinates: [...cornerCoords, cornerCoords[0]],
        strokeColor: '#ec4899',
        strokeWidth: 3,
        fillColor: '#ec489922',
        isPolygon: true,
        dashed: false,
      });
    } else if (cornerCoords.length === 2) {
      lines.push({
        id: `parcel_line_gis_${now}`,
        name: `${planLabel} - Boundary Line`,
        coordinates: cornerCoords,
        strokeColor: '#3b82f6',
        strokeWidth: 2.5,
        dashed: true,
      });
    }

    if (controlPoint && firstCornerCoord) {
      const ctrl = controlPoint as MapPoint;
      lines.push({
        id: `tie_line_gis_${now}`,
        name: `Tie Line: ${ctrl.name}`,
        coordinates: [[ctrl.lat, ctrl.lon], firstCornerCoord],
        strokeColor: '#ef4444',
        strokeWidth: 2,
        dashed: true,
      });
    }

    const cornerCount = validRows.filter((r) => r.role === 'corner').length;
    const dataset: MapDataset = {
      id: `gis_entry_ds_${now}`,
      title: planLabel,
      description: `Plotted ${points.length} stations (${cornerCount} plot corners) from ${activeTab === 'manual' ? 'Manual Entry' : 'CSV Import'}`,
      sourceFormat: 'csv',
      points,
      lines,
      metadata: {
        figureTitle: planLabel,
        crsUsed: 'Ghana National Grid (EPSG:2136)',
      },
      createdAt: new Date().toISOString(),
    };

    setParseError(null);
    if (onShowOnGisMap) {
      onShowOnGisMap(dataset);
    }
    onClose();
  };

  // Preview metrics calculations
  const activePointsList = activeTab === 'csv' ? csvPoints : manualRows;
  const activeCornersPreview = activePointsList
    .filter(
      (r) =>
        r.role === 'corner' &&
        !isNaN(Number(r.northing)) &&
        !isNaN(Number(r.easting)) &&
        r.northing.trim() !== ''
    )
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
    });

  const activeControlPt = activePointsList.find((r) => r.role === 'control');
  const activeClosurePt = activePointsList.find((r) => r.role === 'closure');
  const areaPreview = activeCornersPreview.length >= 3 ? calculateParcelArea(activeCornersPreview) : null;

  return (
    <div className="fixed inset-0 z-[1000000] w-full h-[100dvh] bg-slate-950 flex flex-col overflow-hidden text-slate-100 select-none animate-in fade-in duration-150">
      <div className="w-full h-full flex-1 min-h-0 bg-slate-900 border-0 rounded-none shadow-none overflow-hidden flex flex-col">
        {/* Header */}
        <div className="shrink-0 px-3 sm:px-5 py-2.5 sm:py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between select-none">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <BrandLogo size={32} className="shrink-0 sm:w-9 sm:h-9" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
                  Cadastral Site Plan Generator
                </h2>
                <span className="text-[11px] font-mono font-bold text-amber-300 shrink-0">
                  v3.3.7
                </span>
              </div>
              <p className="hidden sm:block text-xs text-slate-400 mt-0.5 truncate">
                ITA-Cadastral-Studio • Ghana Grid (EPSG:2136): <span className="text-amber-300 font-mono font-bold">Northings, Eastings, Label</span> &bull; Configure Control Point, Closure &amp; Plot Corners
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              title={internalFullscreen ? "Exit Fullscreen (F11 / Esc)" : "Full Screen Mode (F11)"}
              aria-label={internalFullscreen ? "Exit Fullscreen" : "Full Screen"}
            >
              {internalFullscreen ? <Minimize2 className="w-4 h-4 text-cyan-400" /> : <Maximize2 className="w-4 h-4 text-cyan-400" />}
              <span className="hidden sm:inline">{internalFullscreen ? 'Exit Full' : 'Full Screen'}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab navigation: CSV Import | Manual Coordinates | Area Polygon Tool */}
        <div className="shrink-0 px-3 sm:px-5 pt-2 sm:pt-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-2 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => setActiveTab('csv')}
              className={`px-2.5 sm:px-3.5 py-2 rounded-t-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'csv'
                  ? 'border-amber-400 text-amber-300 bg-slate-900/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Upload className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
              <span>1. Import CSV &amp; Assign Roles</span>
            </button>

            <button
              onClick={() => setActiveTab('manual')}
              className={`px-2.5 sm:px-3.5 py-2 rounded-t-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'manual'
                  ? 'border-amber-400 text-amber-300 bg-slate-900/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400 shrink-0" />
              <span>2. Enter Coordinates Manually</span>
            </button>

            <button
              onClick={() => setActiveTab('map')}
              className={`px-2.5 sm:px-3.5 py-2 rounded-t-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer border-b-2 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'map'
                  ? 'border-amber-400 text-amber-300 bg-slate-900/80'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-pink-400 shrink-0" />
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
              className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <span>View Current Plan ({currentBeaconCount} pts)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-3 sm:space-y-4 text-slate-200">
          {/* TAB 1: CSV IMPORT WITH POINT ROLES ASSIGNMENT */}
          {activeTab === 'csv' && (
            <div className="space-y-4">
              {/* Sub-view switcher: Raw CSV Text vs Interactive Point Roles Table */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">CSV Workflow:</span>
                  <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs">
                    <button
                      type="button"
                      onClick={() => setCsvSubView('input')}
                      className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        csvSubView === 'input'
                          ? 'bg-amber-500 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Raw CSV Text &amp; Upload</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCsvSubView('roles')}
                      className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        csvSubView === 'roles'
                          ? 'bg-amber-500 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Point Roles &amp; Table ({csvPoints.length} pts)</span>
                    </button>
                  </div>
                </div>

                {/* Quick Sample Loaders */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleLoadSample('4pt')}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300 text-[11px] font-semibold border border-slate-700 transition-colors cursor-pointer"
                    title="Load standard 4-corner boundary plot"
                  >
                    4-Corner Plot
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadSample('6pt')}
                    className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold transition-colors cursor-pointer"
                    title="Load 6-point survey with Control Station, 4 Plot Corners, and Closure Station"
                  >
                    6-Pt Survey (Control + Corners + Closure)
                  </button>
                </div>
              </div>

              {/* VIEW A: RAW CSV TEXT & FILE UPLOAD */}
              {csvSubView === 'input' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-300 flex items-center gap-1.5">
                        <Info className="w-4 h-4 text-amber-400" />
                        Required Column Format: Northings, Eastings, Label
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
                    <div className="bg-slate-900/90 rounded-xl p-2.5 font-mono text-[11px] text-emerald-300 border border-slate-800 select-all overflow-x-auto">
                      398265.77, 1285606.78, SGGA 101/03/34 (Control Station)<br />
                      380331.76, 1294702.33, SGGA G4250/24/1 (Plot Corner 1)<br />
                      380343.89, 1294800.95, SGGA G4250/24/2 (Plot Corner 2)<br />
                      380273.25, 1294800.21, SGGA G4250/24/3 (Plot Corner 3)<br />
                      380257.88, 1294703.70, SGGA G4250/24/4 (Plot Corner 4)<br />
                      397904.20, 1285863.54, SGGA 101 03 35 (Closure Station)
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor={fileInputId}
                        className="h-32 border-2 border-dashed border-slate-700 hover:border-amber-400/80 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors bg-slate-950/40 text-center"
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
                        Or Paste Raw Survey Coordinates Directly:
                      </label>
                      <textarea
                        rows={5}
                        value={csvText}
                        onChange={(e) => {
                          setCsvText(e.target.value);
                          handleParseCsvText(e.target.value);
                        }}
                        placeholder="Paste Northings, Eastings, Label..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 font-mono text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (handleParseCsvText(csvText)) {
                          setCsvSubView('roles');
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-amber-500/20"
                    >
                      <span>Proceed to Point Roles &amp; Coordinate Table</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* VIEW B: INTERACTIVE POINT ROLES, SELECTION & EDITING TABLE */}
              {csvSubView === 'roles' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  {/* Top Notification Bar with Back to CSV Button */}
                  <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCsvSubView('input')}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                        title="Click back to CSV import if you need to edit or re-upload raw CSV"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back to CSV Import / Re-upload</span>
                      </button>

                      <span className="text-slate-400 text-[11px] hidden md:inline">
                        Select role for each point: <strong className="text-emerald-300">Plot Corner</strong>, <strong className="text-amber-300">Control Point</strong>, or <strong className="text-cyan-300">Closure Point</strong>.
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleAddPointRow('csv')}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                        title="Add a new point to the table"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Point</span>
                      </button>
                    </div>
                  </div>

                  {/* Role Assignment Selectors (Dropdowns for Control & Closure) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {/* Control Point Dropdown */}
                    <div className="p-3 rounded-xl bg-slate-950 border border-amber-500/40 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-amber-300 flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-amber-400" />
                          <span>Control Point (Radiation Base Station):</span>
                        </label>
                        {activeControlPt && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded font-mono font-bold bg-amber-500/25 text-amber-200">
                            ASSIGNED
                          </span>
                        )}
                      </div>
                      <select
                        value={activeControlPt?.id || ''}
                        onChange={(e) => {
                          const targetId = e.target.value;
                          if (!targetId) {
                            if (activeControlPt) handleChangeRole(activeControlPt.id, 'corner', 'csv');
                          } else {
                            handleChangeRole(targetId, 'control', 'csv');
                          }
                        }}
                        className="w-full bg-slate-900 border border-slate-700 text-slate-200 font-mono text-xs rounded-lg p-1.5 focus:outline-none focus:border-amber-400"
                      >
                        <option value="">[ None / Not in CSV ]</option>
                        {csvPoints.map((pt, idx) => (
                          <option key={pt.id} value={pt.id}>
                            #{idx + 1}: {pt.label} (N: {pt.northing}, E: {pt.easting})
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-400">
                        Origin for radiating rays in the Diagram of Survey. If mistakenly assigned, select &ldquo;None&rdquo; or click &ldquo;Corner&rdquo; in the table below.
                      </p>
                    </div>

                    {/* Closure Station Dropdown */}
                    <div className="p-3 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-cyan-300 flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Closure Station (Verification Tie):</span>
                        </label>
                        {activeClosurePt && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded font-mono font-bold bg-cyan-500/25 text-cyan-200">
                            ASSIGNED
                          </span>
                        )}
                      </div>
                      <select
                        value={activeClosurePt?.id || ''}
                        onChange={(e) => {
                          const targetId = e.target.value;
                          if (!targetId) {
                            if (activeClosurePt) handleChangeRole(activeClosurePt.id, 'corner', 'csv');
                          } else {
                            handleChangeRole(targetId, 'closure', 'csv');
                          }
                        }}
                        className="w-full bg-slate-900 border border-slate-700 text-slate-200 font-mono text-xs rounded-lg p-1.5 focus:outline-none focus:border-cyan-400"
                      >
                        <option value="">[ None / Not in CSV ]</option>
                        {csvPoints.map((pt, idx) => (
                          <option key={pt.id} value={pt.id}>
                            #{idx + 1}: {pt.label} (N: {pt.northing}, E: {pt.easting})
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-400">
                        Station for closure tie ray with double arrows (&lt;&lt; / &gt;&gt;).
                      </p>
                    </div>
                  </div>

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
                        onClick={() => handleApplyPrefix('csv')}
                        className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold cursor-pointer transition-colors"
                        title="Apply prefix to all rows as prefix/1, prefix/2..."
                      >
                        Apply to All
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-slate-400">Plot Corners:</span>
                      <span className="font-mono font-bold text-emerald-400 px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40">
                        {activeCornersPreview.length} corners
                      </span>
                      {areaPreview && (
                        <span className="font-mono text-amber-300 font-bold ml-1">
                          {areaPreview.acres.toFixed(3)} Acres ({areaPreview.hectares.toFixed(3)} Ha)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Interactive Points Table with Role Badges & Direct Coordinate Editing */}
                  <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/50 max-h-72 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800 sticky top-0 z-10">
                        <tr>
                          <th className="py-2.5 px-3 w-10">#</th>
                          <th className="py-2.5 px-3 w-44 text-amber-300">Point Role (Click to Switch)</th>
                          <th className="py-2.5 px-3 text-amber-300">Northings (ft)</th>
                          <th className="py-2.5 px-3 text-cyan-300">Eastings (ft)</th>
                          <th className="py-2.5 px-3 text-emerald-300">Corner / Station Label</th>
                          <th className="py-2.5 px-2 w-10 text-center"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono">
                        {csvPoints.map((row, idx) => {
                          const isCorner = row.role === 'corner';
                          const isCtrl = row.role === 'control';
                          const isClose = row.role === 'closure';

                          return (
                            <tr
                              key={row.id}
                              className={`transition-colors ${
                                isCtrl
                                  ? 'bg-amber-500/10 hover:bg-amber-500/15'
                                  : isClose
                                  ? 'bg-cyan-500/10 hover:bg-cyan-500/15'
                                  : isCorner
                                  ? 'hover:bg-slate-800/30'
                                  : 'opacity-50 hover:bg-slate-900'
                              }`}
                            >
                              <td className="py-2 px-3 text-slate-400 font-bold">{idx + 1}</td>
                              
                              {/* Role Selector Buttons */}
                              <td className="py-1.5 px-3">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleChangeRole(row.id, 'corner', 'csv')}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                      isCorner
                                        ? 'bg-emerald-500 text-slate-950 font-black shadow-sm'
                                        : 'bg-slate-900 hover:bg-slate-800 text-slate-400'
                                    }`}
                                    title="Mark as Parcel Boundary Corner Beacon"
                                  >
                                    Corner
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleChangeRole(row.id, 'control', 'csv')}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                      isCtrl
                                        ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                                        : 'bg-slate-900 hover:bg-slate-800 text-slate-400'
                                    }`}
                                    title="Mark as Control Station (Base for Radiation Rays)"
                                  >
                                    Control
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleChangeRole(row.id, 'closure', 'csv')}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                                      isClose
                                        ? 'bg-cyan-500 text-slate-950 font-black shadow-sm'
                                        : 'bg-slate-900 hover:bg-slate-800 text-slate-400'
                                    }`}
                                    title="Mark as Closure Check Station (Double Arrow Ray)"
                                  >
                                    Closure
                                  </button>
                                </div>
                              </td>

                              {/* Editable Coordinates & Label */}
                              <td className="py-1.5 px-3">
                                <input
                                  type="text"
                                  value={row.northing}
                                  onChange={(e) => handlePointFieldChange(row.id, 'northing', e.target.value, 'csv')}
                                  placeholder="e.g. 390532.20"
                                  className="w-full bg-slate-900/90 border border-slate-700 rounded px-2 py-1 text-xs text-amber-300 font-mono focus:outline-none focus:border-amber-400"
                                />
                              </td>
                              <td className="py-1.5 px-3">
                                <input
                                  type="text"
                                  value={row.easting}
                                  onChange={(e) => handlePointFieldChange(row.id, 'easting', e.target.value, 'csv')}
                                  placeholder="e.g. 1311436.47"
                                  className="w-full bg-slate-900/90 border border-slate-700 rounded px-2 py-1 text-xs text-cyan-300 font-mono focus:outline-none focus:border-cyan-400"
                                />
                              </td>
                              <td className="py-1.5 px-3">
                                <input
                                  type="text"
                                  value={row.label}
                                  onChange={(e) => handlePointFieldChange(row.id, 'label', e.target.value, 'csv')}
                                  placeholder="Beacon Name"
                                  className="w-full bg-slate-900/90 border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-400"
                                />
                              </td>
                              <td className="py-1.5 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemovePointRow(row.id, 'csv')}
                                  className="text-slate-500 hover:text-red-400 p-1 cursor-pointer transition-colors"
                                  title="Delete point"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Parse error alert */}
              {parseError && (
                <div className="p-3 bg-red-950/40 border border-red-500/50 rounded-xl text-xs text-red-300 flex items-center gap-2">
                  <X className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{parseError}</span>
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
                    onClick={() => handleAddPointRow('manual')}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Corner</span>
                  </button>
                </div>
              </div>

              {/* Rows Table */}
              <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950/50 max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800 sticky top-0 z-10">
                    <tr>
                      <th className="py-2.5 px-3 w-10">#</th>
                      <th className="py-2.5 px-3 w-44 text-amber-300">Point Role</th>
                      <th className="py-2.5 px-3 text-amber-300">Northings (ft)</th>
                      <th className="py-2.5 px-3 text-cyan-300">Eastings (ft)</th>
                      <th className="py-2.5 px-3 text-emerald-300">Corner Label</th>
                      <th className="py-2.5 px-2 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {manualRows.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-2 px-3 text-slate-400 font-bold">{idx + 1}</td>
                        <td className="py-1.5 px-3">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleChangeRole(row.id, 'corner', 'manual')}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                row.role === 'corner' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-400'
                              }`}
                            >
                              Corner
                            </button>
                            <button
                              type="button"
                              onClick={() => handleChangeRole(row.id, 'control', 'manual')}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                row.role === 'control' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-400'
                              }`}
                            >
                              Control
                            </button>
                            <button
                              type="button"
                              onClick={() => handleChangeRole(row.id, 'closure', 'manual')}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                row.role === 'closure' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-400'
                              }`}
                            >
                              Closure
                            </button>
                          </div>
                        </td>
                        <td className="py-1.5 px-3">
                          <input
                            type="text"
                            value={row.northing}
                            onChange={(e) => handlePointFieldChange(row.id, 'northing', e.target.value, 'manual')}
                            placeholder="e.g. 390532.20"
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-amber-300 font-mono focus:outline-none focus:border-amber-400"
                          />
                        </td>
                        <td className="py-1.5 px-3">
                          <input
                            type="text"
                            value={row.easting}
                            onChange={(e) => handlePointFieldChange(row.id, 'easting', e.target.value, 'manual')}
                            placeholder="e.g. 1311436.47"
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-cyan-300 font-mono focus:outline-none focus:border-cyan-400"
                          />
                        </td>
                        <td className="py-1.5 px-3">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) => handlePointFieldChange(row.id, 'label', e.target.value, 'manual')}
                            placeholder="Beacon Name"
                            className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-400"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemovePointRow(row.id, 'manual')}
                            className="text-slate-500 hover:text-red-400 p-1 cursor-pointer transition-colors"
                            title="Delete corner"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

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

          {/* Common Target Sheet Layout Setup (Paper Size & Scale) */}
          {activeTab !== 'map' && (
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4 flex-wrap">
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
          )}
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-3 sm:px-5 py-2.5 sm:py-3.5 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 select-none">
          {/* Primary Action Buttons: Side-by-side 2-column grid on mobile so both Show on GIS Map & Generate Site Plan are always visible */}
          <div className="order-1 sm:order-2 flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
            {(activeTab === 'csv' || activeTab === 'manual') && (
              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto sm:order-2">
                <button
                  type="button"
                  onClick={() =>
                    handleShowOnGisMap(
                      activeTab === 'csv' ? getResolvedCsvEntries() : manualRows
                    )
                  }
                  className="w-full sm:w-auto px-2.5 sm:px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer"
                  title={
                    activeTab === 'csv'
                      ? 'Plot imported or pasted coordinates on the interactive GIS Map'
                      : 'Plot manually entered coordinates on the interactive GIS Map'
                  }
                >
                  <MapIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                  <span>Show on GIS Map</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleGeneratePlan(
                      activeTab === 'csv' ? getResolvedCsvEntries() : manualRows
                    )
                  }
                  className="w-full sm:w-auto px-2.5 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap shadow-md shadow-amber-500/20 transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span>Generate Site Plan</span>
                </button>
              </div>
            )}

            <div className="flex items-center justify-between sm:justify-end gap-2 sm:order-1">
              {activeTab === 'csv' && csvSubView === 'roles' && (
                <button
                  type="button"
                  onClick={() => setCsvSubView('input')}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] sm:text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit CSV Text</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ml-auto sm:ml-0"
              >
                Cancel
              </button>
            </div>
          </div>

          <div className="order-2 sm:order-1 flex flex-wrap items-center justify-between sm:justify-start gap-2.5">
            {onContinueCurrentPlan && currentBeaconCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onContinueCurrentPlan();
                  onClose();
                }}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] sm:text-xs font-bold transition-colors cursor-pointer"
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
        </div>
      </div>
    </div>
  );
};
