import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Printer,
  Download,
  FileText,
  Sliders,
  Settings,
  Sparkles,
  MapPin,
  Compass,
  Layers,
  Check,
  RefreshCw,
  Edit3,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Info,
  Calendar,
  User,
  ShieldCheck,
  Building,
  Plus,
  Trash2,
  Type,
  Columns,
  Table as TableIcon,
  HelpCircle,
  Move,
  RotateCcw,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { MapPoint, MapLine } from '../types';
import {
  CadastralPlanConfig,
  BeaconEntry,
  calculateParcelArea,
  computeAutoGridIntersection,
  generateBoundarySchedule,
  TieLineEntry,
  CadastralTableColumn,
  CustomTableRow,
  GHANA_REGIONS,
} from '../utils/cadastralPlan';
import { wgs84ToGhanaGrid, ghanaGridToWGS84 } from '../utils/ghanaGrid';

interface CadastralPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  datasetPoints: MapPoint[];
  datasetLines: MapLine[];
  drawnBox?: {
    eastingMin: number;
    eastingMax: number;
    northingMin: number;
    northingMax: number;
  } | null;
}

// Reusable inline editable text component for HTML sheet elements
interface InlineTextProps {
  value: string;
  onChange: (val: string) => void;
  className?: string;
  inputClassName?: string;
  multiline?: boolean;
  tag?: 'div' | 'span' | 'h1' | 'h2' | 'p';
  placeholder?: string;
  title?: string;
  isEditingGlobal?: boolean;
}

const InlineText: React.FC<InlineTextProps> = ({
  value,
  onChange,
  className = '',
  inputClassName = '',
  multiline = false,
  tag: Tag = 'span',
  placeholder = 'Click to edit...',
  title = 'Double-click to edit text',
  isEditingGlobal = true,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    setTempValue(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    setIsEditing(false);
    if (tempValue !== value) {
      onChange(tempValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !multiline) {
      handleSave();
    } else if (e.key === 'Escape') {
      setTempValue(value);
      setIsEditing(false);
    }
  };

  if (isEditing) {
    if (multiline) {
      return (
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          value={tempValue}
          onChange={(e) => setTempValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className={`w-full bg-amber-50 text-neutral-900 border border-amber-500 rounded p-1 font-serif text-inherit outline-none shadow-sm ${inputClassName}`}
          rows={2}
        />
      );
    }
    return (
      <input
        ref={inputRef as React.RefObject<HTMLInputElement>}
        type="text"
        value={tempValue}
        onChange={(e) => setTempValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className={`bg-amber-50 text-neutral-900 border border-amber-500 rounded px-1.5 py-0.5 font-serif text-inherit outline-none shadow-sm min-w-[60px] ${inputClassName}`}
      />
    );
  }

  return (
    <Tag
      onDoubleClick={() => setIsEditing(true)}
      title={title}
      className={`inline-block group relative transition-colors ${
        isEditingGlobal ? 'hover:bg-amber-50/80 hover:outline hover:outline-1 hover:outline-amber-400/80 rounded px-0.5 cursor-pointer' : ''
      } ${className}`}
    >
      {value || <span className="italic text-neutral-400">{placeholder}</span>}
      {isEditingGlobal && (
        <span className="no-print opacity-0 group-hover:opacity-100 transition-opacity absolute -top-3.5 right-0 bg-amber-600 text-white text-[8px] font-sans px-1 py-0.2 rounded shadow pointer-events-none">
          Double-click to edit
        </span>
      )}
    </Tag>
  );
};

export const CadastralPlanModal: React.FC<CadastralPlanModalProps> = ({
  isOpen,
  onClose,
  datasetPoints,
  datasetLines,
  drawnBox,
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'preview' | 'details' | 'grid' | 'table'>('preview');
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [editingBeaconId, setEditingBeaconId] = useState<string | null>(null);
  const [newBeaconName, setNewBeaconName] = useState('');
  const [customAreaText, setCustomAreaText] = useState<string | null>(null);
  const [showEditHints, setShowEditHints] = useState(true);

  // State for dragging beacon labels
  const [draggingBeaconId, setDraggingBeaconId] = useState<string | null>(null);
  const [dragStartPos, setDragStartPos] = useState<{ x: number; y: number } | null>(null);
  const [initialOffset, setInitialOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hasMovedDuringDrag, setHasMovedDuringDrag] = useState(false);
  const svgMapRef = useRef<SVGSVGElement>(null);

  // Reset all movable label positions back to default
  const handleResetLabelOffsets = () => {
    setConfig((prev) => ({
      ...prev,
      beacons: prev.beacons.map((b) => ({ ...b, offsetX: 0, offsetY: 0 })),
    }));
  };

  // Dragging event handlers
  const handleLabelMouseDown = (beaconId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const beacon = config.beacons.find((b) => b.id === beaconId);
    setDraggingBeaconId(beaconId);
    setDragStartPos({ x: e.clientX, y: e.clientY });
    setInitialOffset({ x: beacon?.offsetX || 0, y: beacon?.offsetY || 0 });
    setHasMovedDuringDrag(false);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!draggingBeaconId || !dragStartPos) return;
    const dx = e.clientX - dragStartPos.x;
    const dy = e.clientY - dragStartPos.y;

    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
      setHasMovedDuringDrag(true);
    }

    const newOffsetX = initialOffset.x + dx;
    const newOffsetY = initialOffset.y + dy;

    setConfig((prev) => ({
      ...prev,
      beacons: prev.beacons.map((b) =>
        b.id === draggingBeaconId
          ? { ...b, offsetX: newOffsetX, offsetY: newOffsetY }
          : b
      ),
    }));
  }, [draggingBeaconId, dragStartPos, initialOffset]);

  const handleMouseUp = useCallback(() => {
    if (draggingBeaconId) {
      setDraggingBeaconId(null);
      setDragStartPos(null);
    }
  }, [draggingBeaconId]);

  useEffect(() => {
    if (draggingBeaconId) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [draggingBeaconId, handleMouseMove, handleMouseUp]);

  // Initialize Cadastral Plan Configuration with standard Survey & Mapping Division (Lands Commission) defaults
  const [config, setConfig] = useState<CadastralPlanConfig>(() => {
    let initialBeacons: BeaconEntry[] = [];

    if (datasetPoints && datasetPoints.length >= 3) {
      initialBeacons = datasetPoints.map((p, idx) => {
        const ghana = p.eastingFt && p.northingFt ? { eastingFt: p.eastingFt, northingFt: p.northingFt } : wgs84ToGhanaGrid(p.lat, p.lon);
        return {
          id: p.id,
          name: p.name.includes('/') ? p.name : `SGGA.C3335/26/${idx + 1}`,
          lat: p.lat,
          lon: p.lon,
          eastingFt: ghana.eastingFt,
          northingFt: ghana.northingFt,
        };
      });
    } else if (datasetLines && datasetLines.length > 0) {
      const poly = datasetLines.find((l) => l.isPolygon) || datasetLines[0];
      if (poly && poly.coordinates.length >= 3) {
        const coords = [...poly.coordinates];
        if (
          coords.length > 3 &&
          coords[0][0] === coords[coords.length - 1][0] &&
          coords[0][1] === coords[coords.length - 1][1]
        ) {
          coords.pop();
        }
        initialBeacons = coords.map((c, idx) => {
          const ghana = wgs84ToGhanaGrid(c[0], c[1]);
          return {
            id: `beacon_${idx + 1}`,
            name: `SGGA.C3335/26/${idx + 1}`,
            lat: c[0],
            lon: c[1],
            eastingFt: ghana.eastingFt,
            northingFt: ghana.northingFt,
          };
        });
      }
    }

    // Default sample beacons if dataset is empty
    if (initialBeacons.length === 0) {
      const sample1 = ghanaGridToWGS84(1311436.47, 390532.2);
      const sample2 = ghanaGridToWGS84(1311622.44, 390529.81);
      const sample3 = ghanaGridToWGS84(1311579.07, 390291.1);
      const sample4 = ghanaGridToWGS84(1311474.76, 390305.96);

      initialBeacons = [
        { id: 'b1', name: 'SGGA.C3335/26/1', lat: sample1.lat, lon: sample1.lon, eastingFt: 1311436.47, northingFt: 390532.2 },
        { id: 'b2', name: 'SGGA.C3335/26/2', lat: sample2.lat, lon: sample2.lon, eastingFt: 1311622.44, northingFt: 390529.81 },
        { id: 'b3', name: 'SGGA.C3335/26/3', lat: sample3.lat, lon: sample3.lon, eastingFt: 1311579.07, northingFt: 390291.1 },
        { id: 'b4', name: 'SGGA.C3335/26/4', lat: sample4.lat, lon: sample4.lon, eastingFt: 1311474.76, northingFt: 390305.96 },
      ];
    }

    const gridBox = drawnBox || computeAutoGridIntersection(initialBeacons, 1000);

    return {
      title: 'PLAN OF LAND',
      clientNames: 'WILLIAM APPIAGYEI AND HANNAH ASIEDUAA BOATENG',
      legendDescription: 'Shewn Edged Pink',
      scaleText: 'Scale 1 : 2500',
      scaleRatio: 2500,
      paperSize: 'A4',
      orientation: 'portrait',
      locality: 'NEW NINGO',
      district: 'Ni.P.D.A.',
      region: 'GREATER ACCRA',
      regionalSurveyorCode: 'GAR', // Default Greater Accra Region code
      surveyorName: 'DANIEL ODOTEI BROWN',
      surveyorType: 'Licensed Surveyor',
      surveyorLicenseNo: 'No. 334',
      surveyorAddress: 'P.O. BOX CT 9416, CANTONMENTS',
      surveyDate: '24-04-2026',
      regionalSurveyorOffice: 'GREATER ACCRA',
      directorOfSurveysDate: '25-MAY-2026',
      directorOfSurveysName: 'KWAME ASAMOAH OWUSU',
      referenceMeridian: 'Meridian 1° West.\nNational Grid.',
      colorEdge: '#ec4899', // Pink
      eastingMin: gridBox.eastingMin,
      eastingMax: gridBox.eastingMax,
      northingMin: gridBox.northingMin,
      northingMax: gridBox.northingMax,
      gridInterval: 1000,
      beacons: initialBeacons,
      tieLines: [
        {
          id: 'tie_1',
          beaconFrom: 'SGGA.EX.TD.19/2',
          northingX: 358320.5,
          eastingY: 1260681.89,
          bearingDeg: 57,
          bearingMin: 36,
          distanceFt: 60113.4,
          beaconTo: 'SGGA.C3335/26/1',
        },
      ],
      customColumns: [],
      customRows: [],
    };
  });

  // Re-sync beacons when opened with new points/box
  useEffect(() => {
    if (drawnBox) {
      setConfig((prev) => ({
        ...prev,
        eastingMin: drawnBox.eastingMin,
        eastingMax: drawnBox.eastingMax,
        northingMin: drawnBox.northingMin,
        northingMax: drawnBox.northingMax,
      }));
    } else if (datasetPoints && datasetPoints.length >= 3) {
      const beacons: BeaconEntry[] = datasetPoints.map((p, idx) => {
        const ghana = p.eastingFt && p.northingFt ? { eastingFt: p.eastingFt, northingFt: p.northingFt } : wgs84ToGhanaGrid(p.lat, p.lon);
        return {
          id: p.id,
          name: p.name.includes('/') ? p.name : `SGGA.C3335/26/${idx + 1}`,
          lat: p.lat,
          lon: p.lon,
          eastingFt: ghana.eastingFt,
          northingFt: ghana.northingFt,
        };
      });

      const autoGrid = computeAutoGridIntersection(beacons, config.gridInterval);
      setConfig((prev) => ({
        ...prev,
        beacons,
        eastingMin: autoGrid.eastingMin,
        eastingMax: autoGrid.eastingMax,
        northingMin: autoGrid.northingMin,
        northingMax: autoGrid.northingMax,
      }));
    }
  }, [isOpen, drawnBox]);

  if (!isOpen) return null;

  const area = calculateParcelArea(config.beacons);
  const boundarySchedule = generateBoundarySchedule(config.beacons);

  // Auto-center 4 Grid Lines calculations
  const handleAutoCenterGrid = (interval: number) => {
    const autoGrid = computeAutoGridIntersection(config.beacons, interval);
    setConfig((prev) => ({
      ...prev,
      eastingMin: autoGrid.eastingMin,
      eastingMax: autoGrid.eastingMax,
      northingMin: autoGrid.northingMin,
      northingMax: autoGrid.northingMax,
      gridInterval: interval,
    }));
  };

  // SVG Coordinate Conversion for Canvas Rendering inside the 4-grid intersection box
  const mapBoxWidth = 520;
  const mapBoxHeight = 560;

  // Margin padding inside the grid box so the 4 intersection lines form a neat square
  const gridMarginX = 60;
  const gridMarginY = 60;
  const gridInnerWidth = mapBoxWidth - gridMarginX * 2; // 400
  const gridInnerHeight = mapBoxHeight - gridMarginY * 2; // 440

  const toSvgX = (eastingFt: number) => {
    const eMin = config.eastingMin;
    const eMax = config.eastingMax;
    const ratio = (eastingFt - eMin) / (eMax - eMin);
    return gridMarginX + ratio * gridInnerWidth;
  };

  const toSvgY = (northingFt: number) => {
    const nMin = config.northingMin;
    const nMax = config.northingMax;
    // Y-axis inverted in SVG (North goes up)
    const ratio = (northingFt - nMin) / (nMax - nMin);
    return mapBoxHeight - gridMarginY - ratio * gridInnerHeight;
  };

  // Polygon Path for parcel boundary
  const polygonPointsSvg = config.beacons
    .map((b) => `${toSvgX(b.eastingFt)},${toSvgY(b.northingFt)}`)
    .join(' ');

  // Update a beacon name and automatically update tied lines & schedule
  const handleRenameBeacon = (beaconId: string, newName: string) => {
    if (!newName.trim()) return;
    setConfig((prev) => {
      const oldBeacon = prev.beacons.find((b) => b.id === beaconId);
      const oldName = oldBeacon?.name;

      const updatedBeacons = prev.beacons.map((b) =>
        b.id === beaconId ? { ...b, name: newName.trim() } : b
      );

      // Also update any tieLines referencing old name
      const updatedTieLines = prev.tieLines?.map((t) => {
        let toName = t.beaconTo;
        let fromName = t.beaconFrom;
        if (oldName && t.beaconTo === oldName) toName = newName.trim();
        if (oldName && t.beaconFrom === oldName) fromName = newName.trim();
        return { ...t, beaconTo: toName, beaconFrom: fromName };
      });

      return {
        ...prev,
        beacons: updatedBeacons,
        tieLines: updatedTieLines,
      };
    });
    setEditingBeaconId(null);
  };

  // Region selection helper
  const handleSelectRegion = (regionName: string) => {
    const reg = GHANA_REGIONS.find((r) => r.name.toLowerCase() === regionName.toLowerCase());
    setConfig((prev) => ({
      ...prev,
      region: reg ? reg.name : regionName.toUpperCase(),
      regionalSurveyorCode: reg ? reg.code : prev.regionalSurveyorCode,
      regionalSurveyorOffice: reg ? reg.name : prev.regionalSurveyorOffice,
    }));
  };

  // Table Management Handlers
  const handleAddTableColumn = () => {
    const colName = prompt('Enter new column title (e.g., REMARKS, ELEVATION, OWNER, STATION):', 'REMARKS');
    if (!colName || !colName.trim()) return;
    const colId = `col_${Date.now()}`;
    const newCol: CadastralTableColumn = {
      id: colId,
      label: colName.trim().toUpperCase(),
      align: 'left',
      isCustom: true,
    };
    setConfig((prev) => ({
      ...prev,
      customColumns: [...(prev.customColumns || []), newCol],
    }));
  };

  const handleRemoveTableColumn = (colId: string) => {
    setConfig((prev) => ({
      ...prev,
      customColumns: (prev.customColumns || []).filter((c) => c.id !== colId),
    }));
  };

  const handleAddTableRow = () => {
    const newRowId = `row_${Date.now()}`;
    const lastBeacon = config.beacons[config.beacons.length - 1];
    const newRow: CustomTableRow = {
      id: newRowId,
      beaconFrom: lastBeacon ? lastBeacon.name : 'STN.1',
      northingX: lastBeacon ? lastBeacon.northingFt.toFixed(2) : '390000.00',
      eastingY: lastBeacon ? lastBeacon.eastingFt.toFixed(2) : '1311000.00',
      bearingDeg: '00',
      bearingMin: '00',
      distanceFt: '0.0',
      beaconTo: 'STN.2',
      customValues: {},
      isCustomRow: true,
    };
    setConfig((prev) => ({
      ...prev,
      customRows: [...(prev.customRows || []), newRow],
    }));
  };

  const handleRemoveTableRow = (rowId: string) => {
    setConfig((prev) => ({
      ...prev,
      customRows: (prev.customRows || []).filter((r) => r.id !== rowId),
    }));
  };

  const handleUpdateCustomRowCell = (rowId: string, field: string, value: string) => {
    setConfig((prev) => ({
      ...prev,
      customRows: (prev.customRows || []).map((r) => {
        if (r.id === rowId) {
          if (field in r) {
            return { ...r, [field]: value };
          }
          return {
            ...r,
            customValues: {
              ...(r.customValues || {}),
              [field]: value,
            },
          };
        }
        return r;
      }),
    }));
  };

  // Export handlers
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = async () => {
    if (!printRef.current) return;
    try {
      setIsExporting(true);
      setExportNotice('Rendering high-resolution Cadastral Sheet PNG...');
      const dataUrl = await toPng(printRef.current, { quality: 0.98, pixelRatio: 3 });
      const link = document.createElement('a');
      link.download = `Cadastral_Site_Plan_${config.locality.replace(/\s+/g, '_')}_${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      setExportNotice('Cadastral Plan downloaded successfully!');
      setTimeout(() => setExportNotice(null), 3000);
    } catch (err) {
      console.error('PNG export failed', err);
      setExportNotice('Export failed. Please try print dialog.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="cadastral-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="cadastral-modal-container bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-6xl max-h-[96vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Top Header (Hidden during print) */}
        <div className="no-print px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-base sm:text-lg font-bold text-slate-100">
                  Cadastral Site Plan Generator
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-500/20 text-pink-300 border border-pink-500/30">
                  Standard 4-Grid A4 Format
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <Edit3 className="w-3 h-3" /> Double-Click to Edit Text
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Official Lands Commission (Survey & Mapping Division) format • 1:2500 on A4 • Ghana Grid (EPSG:2136)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Tab Switcher */}
            <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800">
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'preview' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Plan Sheet Preview
              </button>
              <button
                onClick={() => setActiveTab('details')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'details' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Titles & Approvals
              </button>
              <button
                onClick={() => setActiveTab('table')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'table' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Plan Data Table
              </button>
              <button
                onClick={() => setActiveTab('grid')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'grid' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                4-Grid Setup
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="cadastral-modal-body flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/50">
          {activeTab === 'details' && (
            <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto animate-in fade-in duration-150">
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
                    onChange={(e) => setConfig({ ...config, title: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 font-serif font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-xs font-medium mb-1">Applicant / Client Names (e.g. for ...)</label>
                  <textarea
                    rows={2}
                    value={config.clientNames}
                    onChange={(e) => setConfig({ ...config, clientNames: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-serif font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Locality</label>
                    <input
                      type="text"
                      value={config.locality}
                      onChange={(e) => setConfig({ ...config, locality: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">District / Assembly</label>
                    <input
                      type="text"
                      value={config.district}
                      onChange={(e) => setConfig({ ...config, district: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Region (16 Regions)</label>
                    <select
                      value={config.region}
                      onChange={(e) => handleSelectRegion(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-1.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-amber-500"
                    >
                      {GHANA_REGIONS.map((r) => (
                        <option key={r.code} value={r.name}>
                          {r.name} ({r.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Regional Surveyor Abbreviation */}
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-300 text-xs font-bold flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-amber-400" /> Regional Surveyor Code in Brackets
                    </label>
                    <span className="text-[10px] text-amber-400 font-mono">e.g. Regional Surveyor, ({config.regionalSurveyorCode || 'GAR'})</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <input
                        type="text"
                        placeholder="e.g. GAR, AR, CR, WR"
                        value={config.regionalSurveyorCode}
                        onChange={(e) => setConfig({ ...config, regionalSurveyorCode: e.target.value.toUpperCase() })}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center">
                      Represents the administrative region (e.g. GAR = Greater Accra, AR = Ashanti)
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Legend / Edging</label>
                    <input
                      type="text"
                      value={config.legendDescription}
                      onChange={(e) => setConfig({ ...config, legendDescription: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-serif italic focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Scale Display</label>
                    <input
                      type="text"
                      value={config.scaleText}
                      onChange={(e) => setConfig({ ...config, scaleText: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-serif focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Licensed Surveyor & Regional Approvals */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-2">
                  <ShieldCheck className="w-4 h-4" /> Surveyor Stamp & Approvals
                </h3>

                <div>
                  <label className="block text-slate-400 text-xs font-medium mb-1">Licensed Surveyor Name</label>
                  <input
                    type="text"
                    value={config.surveyorName}
                    onChange={(e) => setConfig({ ...config, surveyorName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 font-serif font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">License / Reg No.</label>
                    <input
                      type="text"
                      value={config.surveyorLicenseNo}
                      onChange={(e) => setConfig({ ...config, surveyorLicenseNo: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Survey Date</label>
                    <input
                      type="text"
                      value={config.surveyDate}
                      onChange={(e) => setConfig({ ...config, surveyDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 text-xs font-medium mb-1">Surveyor Postal Address</label>
                  <input
                    type="text"
                    value={config.surveyorAddress}
                    onChange={(e) => setConfig({ ...config, surveyorAddress: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Regional Approver</label>
                    <input
                      type="text"
                      value={config.directorOfSurveysName}
                      onChange={(e) => setConfig({ ...config, directorOfSurveysName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-serif focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-xs font-medium mb-1">Approval Date</label>
                    <input
                      type="text"
                      value={config.directorOfSurveysDate}
                      onChange={(e) => setConfig({ ...config, directorOfSurveysDate: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'table' && (
            <div className="no-print max-w-4xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                    <TableIcon className="w-4 h-4" /> Plan Data Table Manager
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Customize rows and columns displayed in the official site plan data table.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleAddTableColumn}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Columns className="w-3.5 h-3.5" /> + Add Column
                  </button>
                  <button
                    onClick={handleAddTableRow}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> + Add Row
                  </button>
                </div>
              </div>

              {/* Custom Columns List */}
              {(config.customColumns && config.customColumns.length > 0) && (
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-xs font-bold text-slate-300 mb-2">Custom Added Columns:</div>
                  <div className="flex flex-wrap gap-2">
                    {config.customColumns.map((col) => (
                      <div
                        key={col.id}
                        className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-amber-300 font-mono font-bold"
                      >
                        <span>{col.label}</span>
                        <button
                          onClick={() => handleRemoveTableColumn(col.id)}
                          className="text-red-400 hover:text-red-300"
                          title="Remove column"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Beacons / Boundary Schedule List with Inline Renaming */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                  <span>Parcel Beacons ({config.beacons.length} Corners)</span>
                  <span className="text-[10px] text-slate-400 font-normal">Edit names below or double click directly on the canvas</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {config.beacons.map((b, idx) => (
                    <div key={b.id || idx} className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-between gap-2">
                      <div className="text-xs font-mono">
                        <span className="text-slate-400 text-[10px]">Corner {idx + 1}: </span>
                        <input
                          type="text"
                          value={b.name}
                          onChange={(e) => handleRenameBeacon(b.id, e.target.value)}
                          className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs text-amber-300 font-bold font-mono focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 text-right">
                        <div>E: {b.eastingFt.toFixed(1)}</div>
                        <div>N: {b.northingFt.toFixed(1)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Custom Extra Rows */}
              {(config.customRows && config.customRows.length > 0) && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                  <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Custom Extra Rows ({config.customRows.length})
                  </div>
                  <div className="space-y-2">
                    {config.customRows.map((row) => (
                      <div key={row.id} className="p-3 bg-slate-900 rounded-lg border border-slate-800 grid grid-cols-6 gap-2 items-center text-xs">
                        <input
                          type="text"
                          value={row.beaconFrom}
                          onChange={(e) => handleUpdateCustomRowCell(row.id, 'beaconFrom', e.target.value)}
                          placeholder="From"
                          className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200 font-mono text-[11px]"
                        />
                        <input
                          type="text"
                          value={row.northingX || ''}
                          onChange={(e) => handleUpdateCustomRowCell(row.id, 'northingX', e.target.value)}
                          placeholder="Northing"
                          className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200 font-mono text-[11px]"
                        />
                        <input
                          type="text"
                          value={row.eastingY || ''}
                          onChange={(e) => handleUpdateCustomRowCell(row.id, 'eastingY', e.target.value)}
                          placeholder="Easting"
                          className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200 font-mono text-[11px]"
                        />
                        <input
                          type="text"
                          value={row.distanceFt || ''}
                          onChange={(e) => handleUpdateCustomRowCell(row.id, 'distanceFt', e.target.value)}
                          placeholder="Dist (ft)"
                          className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200 font-mono text-[11px]"
                        />
                        <input
                          type="text"
                          value={row.beaconTo}
                          onChange={(e) => handleUpdateCustomRowCell(row.id, 'beaconTo', e.target.value)}
                          placeholder="To"
                          className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200 font-mono text-[11px]"
                        />
                        <button
                          onClick={() => handleRemoveTableRow(row.id)}
                          className="p-1.5 text-red-400 hover:text-red-300 flex items-center justify-center"
                          title="Delete row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'grid' && (
            <div className="no-print max-w-3xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 animate-in fade-in duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                    <Compass className="w-4 h-4" /> 4-Line Grid Intersections & Centering
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Controls the 4 intersecting Easting/Northing lines forming the square around the plot.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAutoCenterGrid(1000)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Auto-Center 1,000 ft Grid
                  </button>
                  <button
                    onClick={() => handleAutoCenterGrid(500)}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Auto-Center 500 ft Grid
                  </button>
                </div>
              </div>

              {/* 4 Intersection Corners Matrix */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-4">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Corner Intersections Matrix (Ghana Grid Survey Feet)
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <div className="text-[11px] font-bold text-amber-400 mb-1">Top-Left Corner</div>
                    <div>Easting: <span className="text-slate-100 font-bold">{config.eastingMin.toLocaleString()}</span></div>
                    <div>Northing: <span className="text-slate-100 font-bold">{config.northingMax.toLocaleString()}</span></div>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <div className="text-[11px] font-bold text-amber-400 mb-1">Top-Right Corner</div>
                    <div>Easting: <span className="text-slate-100 font-bold">{config.eastingMax.toLocaleString()}</span></div>
                    <div>Northing: <span className="text-slate-100 font-bold">{config.northingMax.toLocaleString()}</span></div>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <div className="text-[11px] font-bold text-amber-400 mb-1">Bottom-Left Corner</div>
                    <div>Easting: <span className="text-slate-100 font-bold">{config.eastingMin.toLocaleString()}</span></div>
                    <div>Northing: <span className="text-slate-100 font-bold">{config.northingMin.toLocaleString()}</span></div>
                  </div>

                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                    <div className="text-[11px] font-bold text-amber-400 mb-1">Bottom-Right Corner</div>
                    <div>Easting: <span className="text-slate-100 font-bold">{config.eastingMax.toLocaleString()}</span></div>
                    <div>Northing: <span className="text-slate-100 font-bold">{config.northingMin.toLocaleString()}</span></div>
                  </div>
                </div>

                {/* Direct Coordinate Inputs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div>
                    <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Easting Min (ft)</label>
                    <input
                      type="number"
                      step={500}
                      value={config.eastingMin}
                      onChange={(e) => setConfig({ ...config, eastingMin: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Easting Max (ft)</label>
                    <input
                      type="number"
                      step={500}
                      value={config.eastingMax}
                      onChange={(e) => setConfig({ ...config, eastingMax: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-amber-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Northing Min (ft)</label>
                    <input
                      type="number"
                      step={500}
                      value={config.northingMin}
                      onChange={(e) => setConfig({ ...config, northingMin: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px] uppercase font-bold mb-1">Northing Max (ft)</label>
                    <input
                      type="number"
                      step={500}
                      value={config.northingMax}
                      onChange={(e) => setConfig({ ...config, northingMax: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-cyan-300 font-mono font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Cadastral Sheet Preview & Print Container */}
          <div className={`flex flex-col items-center justify-center ${activeTab === 'preview' ? 'block' : 'hidden print:block'}`}>
            {/* Interactive Editing & Movable Labels Notice Banner (Hidden during print) */}
            <div className="no-print mb-3 px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex flex-wrap items-center justify-between gap-2 w-full max-w-[794px]">
              <div className="flex items-center gap-2">
                <Move className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>
                  <strong>Interactive Canvas & Movable Labels:</strong> Drag any corner beacon label to reposition it if overlapping. Double-click any label, text, or table cell to edit.
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleResetLabelOffsets}
                  className="text-[11px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 flex items-center gap-1 cursor-pointer transition-colors"
                  title="Reset all beacon labels to their default positions"
                >
                  <RotateCcw className="w-3 h-3" /> Reset Label Positions
                </button>
                <button
                  onClick={() => setShowEditHints(!showEditHints)}
                  className="text-[11px] underline text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  {showEditHints ? 'Hide Highlights' : 'Show Highlights'}
                </button>
              </div>
            </div>

            {/* Printable Standard A4 Cadastral Plan Sheet Container */}
            <div
              ref={printRef}
              id="cadastral-print-sheet"
              style={{ width: '794px', height: '1120px' }}
              className="bg-white text-black font-serif p-6 shadow-2xl relative select-none border border-neutral-300 box-border flex flex-col justify-between"
            >
                {/* 1. Master Outer Border with Crisp 2.5px Neatline & Clean Intersecting Margins */}
                <div className="border-[2.5px] border-black w-full h-full flex flex-col justify-between box-border">
                  
                  {/* Top Block: Title, Clients & Subtitle */}
                  <div className="text-center border-b-[2px] border-black pt-2 pb-2 px-4 flex-shrink-0">
                    <h1 className="text-xl sm:text-2xl font-bold tracking-widest uppercase font-serif mb-0.5">
                      <InlineText
                        value={config.title}
                        onChange={(val) => setConfig({ ...config, title: val })}
                        className="font-bold tracking-widest"
                        isEditingGlobal={showEditHints}
                      />
                    </h1>

                    <div className="text-xs sm:text-sm font-semibold uppercase tracking-wider font-serif">
                      for{' '}
                      <InlineText
                        value={config.clientNames}
                        onChange={(val) => setConfig({ ...config, clientNames: val })}
                        className="font-bold underline decoration-1 underline-offset-2"
                        isEditingGlobal={showEditHints}
                      />
                    </div>

                    <div className="text-xs italic font-serif mt-0.5 text-neutral-800">
                      —{' '}
                      <InlineText
                        value={config.legendDescription}
                        onChange={(val) => setConfig({ ...config, legendDescription: val })}
                        className="italic"
                        isEditingGlobal={showEditHints}
                      />{' '}
                      —
                    </div>

                    {/* Scale & Computed Area Bar */}
                    <div className="flex items-center justify-between mt-1.5 pt-1 px-2 text-xs font-serif border-t border-neutral-400">
                      <div className="font-bold">
                        <InlineText
                          value={config.scaleText}
                          onChange={(val) => setConfig({ ...config, scaleText: val })}
                          className="font-bold"
                          isEditingGlobal={showEditHints}
                        />
                      </div>
                      <div className="font-bold">
                        <InlineText
                          value={customAreaText || `Area = ${area.acres.toFixed(2)} Acres Or ${area.hectares.toFixed(2)} Hectares`}
                          onChange={(val) => setCustomAreaText(val)}
                          className="font-bold"
                          isEditingGlobal={showEditHints}
                          title="Double-click to edit or override Area text"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Locality / District / Region Header Grid with Crisp Edge-to-Edge Divider Intersections */}
                  <div className="grid grid-cols-3 text-center border-b-[2px] border-black text-xs font-serif divide-x-[2px] divide-black flex-shrink-0">
                    <div className="py-1 px-2">
                      <div className="font-bold uppercase tracking-wider text-[9.5px]">LOCALITY</div>
                      <div className="font-serif font-semibold text-xs sm:text-sm uppercase mt-0.5">
                        <InlineText
                          value={config.locality}
                          onChange={(val) => setConfig({ ...config, locality: val })}
                          className="font-semibold"
                          isEditingGlobal={showEditHints}
                        />
                      </div>
                    </div>
                    <div className="py-1 px-2">
                      <div className="font-bold uppercase tracking-wider text-[9.5px]">DISTRICT</div>
                      <div className="font-serif font-semibold text-xs sm:text-sm uppercase mt-0.5">
                        <InlineText
                          value={config.district}
                          onChange={(val) => setConfig({ ...config, district: val })}
                          className="font-semibold"
                          isEditingGlobal={showEditHints}
                        />
                      </div>
                    </div>
                    <div className="py-1 px-2">
                      <div className="font-bold uppercase tracking-wider text-[9.5px]">REGION</div>
                      <div className="font-serif font-semibold text-xs sm:text-sm uppercase mt-0.5">
                        <InlineText
                          value={config.region}
                          onChange={(val) => setConfig({ ...config, region: val })}
                          className="font-semibold"
                          isEditingGlobal={showEditHints}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Main Cadastral Map Canvas & 4-Line Grid Intersections */}
                  <div className="relative flex-1 flex flex-col items-center justify-center min-h-[500px] overflow-hidden">
                    {/* SVG Map Rendering with Exact Intersecting Grid Lines & Crosshairs */}
                    <svg
                      width={mapBoxWidth}
                      height={mapBoxHeight}
                      viewBox={`0 0 ${mapBoxWidth} ${mapBoxHeight}`}
                      className="overflow-visible"
                    >
                      {/* Grid Outer Neatlines */}
                      <rect
                        x={gridMarginX}
                        y={gridMarginY}
                        width={gridInnerWidth}
                        height={gridInnerHeight}
                        fill="#ffffff"
                        stroke="#000000"
                        strokeWidth="1.5"
                      />

                      {/* 4 Intersecting Grid Lines with Full Neatline Crossing & Outer Ticks */}
                      {/* Vertical Left Line (Easting Min) */}
                      <line
                        x1={toSvgX(config.eastingMin)}
                        y1={gridMarginY - 14}
                        x2={toSvgX(config.eastingMin)}
                        y2={mapBoxHeight - gridMarginY + 14}
                        stroke="#000000"
                        strokeWidth="0.8"
                      />
                      {/* Vertical Right Line (Easting Max) */}
                      <line
                        x1={toSvgX(config.eastingMax)}
                        y1={gridMarginY - 14}
                        x2={toSvgX(config.eastingMax)}
                        y2={mapBoxHeight - gridMarginY + 14}
                        stroke="#000000"
                        strokeWidth="0.8"
                      />

                      {/* Horizontal Top Line (Northing Max) */}
                      <line
                        x1={gridMarginX - 14}
                        y1={toSvgY(config.northingMax)}
                        x2={mapBoxWidth - gridMarginX + 14}
                        y2={toSvgY(config.northingMax)}
                        stroke="#000000"
                        strokeWidth="0.8"
                      />
                      {/* Horizontal Bottom Line (Northing Min) */}
                      <line
                        x1={gridMarginX - 14}
                        y1={toSvgY(config.northingMin)}
                        x2={mapBoxWidth - gridMarginX + 14}
                        y2={toSvgY(config.northingMin)}
                        stroke="#000000"
                        strokeWidth="0.8"
                      />

                      {/* 4 Grid Intersection Crosshairs (+) */}
                      {[
                        [toSvgX(config.eastingMin), toSvgY(config.northingMax)],
                        [toSvgX(config.eastingMax), toSvgY(config.northingMax)],
                        [toSvgX(config.eastingMin), toSvgY(config.northingMin)],
                        [toSvgX(config.eastingMax), toSvgY(config.northingMin)],
                      ].map(([ix, iy], cIdx) => (
                        <g key={`cross_${cIdx}`}>
                          <line x1={ix - 6} y1={iy} x2={ix + 6} y2={iy} stroke="#000" strokeWidth="1.2" />
                          <line x1={ix} y1={iy - 6} x2={ix} y2={iy + 6} stroke="#000" strokeWidth="1.2" />
                        </g>
                      ))}

                      {/* Top Grid Labels */}
                      <text
                        x={toSvgX(config.eastingMin)}
                        y={gridMarginY - 18}
                        textAnchor="middle"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.eastingMin}
                      </text>
                      <text
                        x={toSvgX(config.eastingMax)}
                        y={gridMarginY - 18}
                        textAnchor="middle"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.eastingMax}
                      </text>

                      {/* Bottom Grid Labels */}
                      <text
                        x={toSvgX(config.eastingMin)}
                        y={mapBoxHeight - gridMarginY + 26}
                        textAnchor="middle"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.eastingMin}
                      </text>
                      <text
                        x={toSvgX(config.eastingMax)}
                        y={mapBoxHeight - gridMarginY + 26}
                        textAnchor="middle"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.eastingMax}
                      </text>

                      {/* Left Grid Labels */}
                      <text
                        x={gridMarginX - 18}
                        y={toSvgY(config.northingMax) + 4}
                        textAnchor="end"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.northingMax}
                      </text>
                      <text
                        x={gridMarginX - 18}
                        y={toSvgY(config.northingMin) + 4}
                        textAnchor="end"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.northingMin}
                      </text>

                      {/* Right Grid Labels */}
                      <text
                        x={mapBoxWidth - gridMarginX + 18}
                        y={toSvgY(config.northingMax) + 4}
                        textAnchor="start"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.northingMax}
                      </text>
                      <text
                        x={mapBoxWidth - gridMarginX + 18}
                        y={toSvgY(config.northingMin) + 4}
                        textAnchor="start"
                        className="text-[11px] font-mono font-bold"
                        fill="#000"
                      >
                        {config.northingMin}
                      </text>

                      {/* Draw Parcel Polygon with Standard Edging */}
                      {config.beacons.length >= 3 && (
                        <>
                          <polygon
                            points={polygonPointsSvg}
                            fill="#fdf2f8"
                            fillOpacity="0.5"
                            stroke="#ec4899"
                            strokeWidth="4"
                            strokeLinejoin="round"
                          />
                          <polygon
                            points={polygonPointsSvg}
                            fill="none"
                            stroke="#000000"
                            strokeWidth="1.2"
                            strokeDasharray="4, 3"
                          />
                        </>
                      )}

                      {/* Render Beacons (Circles & Movable / Double-Click Editable Corner Labels) */}
                      {config.beacons.map((b, idx) => {
                        const bx = toSvgX(b.eastingFt);
                        const by = toSvgY(b.northingFt);
                        const isEven = idx % 2 === 0;
                        const isCurrentlyEditing = editingBeaconId === b.id;
                        const isDraggingThis = draggingBeaconId === b.id;
                        const offX = b.offsetX || 0;
                        const offY = b.offsetY || 0;

                        // Default un-offset position
                        const baseX = isEven ? bx - 8 : bx + 8;
                        const baseY = by - 6;

                        // Rendered text position with drag offsets
                        const textX = baseX + offX;
                        const textY = baseY + offY;

                        return (
                          <g key={b.id || idx} className="group">
                            <circle cx={bx} cy={by} r="3.5" fill="#000" stroke="#fff" strokeWidth="1" />

                            {/* Connecting leader line when label is dragged away from beacon anchor */}
                            {(Math.abs(offX) > 10 || Math.abs(offY) > 10) && (
                              <line
                                x1={bx}
                                y1={by}
                                x2={textX}
                                y2={textY}
                                stroke="#94a3b8"
                                strokeWidth="0.8"
                                strokeDasharray="2, 2"
                              />
                            )}

                            {isCurrentlyEditing ? (
                              <foreignObject
                                x={textX - (isEven ? 132 : 8)}
                                y={textY - 18}
                                width="140"
                                height="32"
                                className="overflow-visible"
                              >
                                <input
                                  type="text"
                                  autoFocus
                                  defaultValue={b.name}
                                  onBlur={(e) => handleRenameBeacon(b.id, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleRenameBeacon(b.id, (e.target as HTMLInputElement).value);
                                    if (e.key === 'Escape') setEditingBeaconId(null);
                                  }}
                                  className="w-full bg-amber-50 text-neutral-900 border-2 border-amber-500 rounded px-1.5 py-0.5 text-[10px] font-serif font-bold shadow-md outline-none"
                                />
                              </foreignObject>
                            ) : (
                              <g
                                onMouseDown={(e) => handleLabelMouseDown(b.id, e)}
                                onDoubleClick={(e) => {
                                  e.stopPropagation();
                                  setEditingBeaconId(b.id);
                                  setNewBeaconName(b.name);
                                }}
                                className="cursor-move"
                              >
                                {/* Invisible larger touch/click target for smooth dragging and double clicking */}
                                <rect
                                  x={isEven ? textX - 102 : textX - 8}
                                  y={textY - 14}
                                  width="110"
                                  height="18"
                                  fill="transparent"
                                  className="cursor-move"
                                />
                                <text
                                  x={textX}
                                  y={textY}
                                  textAnchor={isEven ? 'end' : 'start'}
                                  className={`text-[9.5px] font-serif font-bold tracking-tight select-none transition-colors ${
                                    isDraggingThis
                                      ? 'fill-amber-600 font-extrabold'
                                      : 'fill-black hover:fill-amber-700'
                                  }`}
                                >
                                  {b.name}
                                </text>
                              </g>
                            )}
                          </g>
                        );
                      })}
                    </svg>

                    {/* Standard North Arrow (Left Side) */}
                    <div className="absolute left-3 top-16 flex flex-col items-center select-none text-center">
                      <div className="relative flex flex-col items-center">
                        <svg width="24" height="65" viewBox="0 0 24 65">
                          <polygon points="12,0 20,40 12,32 4,40" fill="#000" />
                          <line x1="12" y1="32" x2="12" y2="60" stroke="#000" strokeWidth="1.5" />
                        </svg>
                        <span className="font-serif font-black text-sm -mt-1">N</span>
                      </div>
                      <div className="text-[7.5px] italic font-serif leading-tight mt-1 text-center whitespace-pre-line text-neutral-800 max-w-[90px]">
                        <InlineText
                          value={config.referenceMeridian}
                          onChange={(val) => setConfig({ ...config, referenceMeridian: val })}
                          multiline
                          isEditingGlobal={showEditHints}
                        />
                      </div>
                    </div>

                    {/* Boundary Schedule / Plan Data Table with Add Row/Column and Editable Cells */}
                    <div className="absolute top-2 right-2 bg-white/95 border border-black p-1 shadow-sm max-w-[370px]">
                      {/* Table Controls (Hidden in Print) */}
                      <div className="no-print flex items-center justify-between border-b border-black pb-1 mb-1 px-1">
                        <span className="text-[8px] font-bold font-serif uppercase tracking-wider">
                          PLAN DATA
                        </span>
                        <div className="flex items-center gap-1.5 text-[8px]">
                          <button
                            onClick={handleAddTableColumn}
                            className="px-1 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold border border-amber-300 cursor-pointer flex items-center gap-0.5"
                            title="Add a custom column to table"
                          >
                            <Plus className="w-2.5 h-2.5" /> Col
                          </button>
                          <button
                            onClick={handleAddTableRow}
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
                                    if (b) handleRenameBeacon(b.id, val);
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
                                    if (nextB) handleRenameBeacon(nextB.id, val);
                                  }}
                                  isEditingGlobal={showEditHints}
                                />
                              </td>
                              {config.customColumns?.map((col) => (
                                <td key={col.id} className="px-1 py-0.5 text-left border-l border-neutral-200">
                                  <InlineText
                                    value={row.customValues?.[col.id] || ''}
                                    placeholder="—"
                                    onChange={(val) => {
                                      row.customValues = { ...(row.customValues || {}), [col.id]: val };
                                    }}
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
                                  onChange={(val) => {
                                    setConfig((prev) => ({
                                      ...prev,
                                      tieLines: prev.tieLines?.map((t, tIdx) => tIdx === idx ? { ...t, beaconFrom: val } : t),
                                    }));
                                  }}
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
                                  onChange={(val) => {
                                    setConfig((prev) => ({
                                      ...prev,
                                      tieLines: prev.tieLines?.map((t, tIdx) => tIdx === idx ? { ...t, beaconTo: val } : t),
                                    }));
                                  }}
                                  isEditingGlobal={showEditHints}
                                />
                              </td>
                              {config.customColumns?.map((col) => (
                                <td key={col.id} className="px-1 py-0.5 text-left border-l border-neutral-200">
                                  <InlineText
                                    value={tie.customValues?.[col.id] || ''}
                                    placeholder="—"
                                    onChange={(val) => {
                                      tie.customValues = { ...(tie.customValues || {}), [col.id]: val };
                                    }}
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
                                  onChange={(val) => handleUpdateCustomRowCell(crow.id, 'beaconFrom', val)}
                                  isEditingGlobal={showEditHints}
                                />
                              </td>
                              <td className="px-1 py-0.5 text-right">
                                <InlineText
                                  value={String(crow.northingX || '')}
                                  onChange={(val) => handleUpdateCustomRowCell(crow.id, 'northingX', val)}
                                  isEditingGlobal={showEditHints}
                                />
                              </td>
                              <td className="px-1 py-0.5 text-right">
                                <InlineText
                                  value={String(crow.eastingY || '')}
                                  onChange={(val) => handleUpdateCustomRowCell(crow.id, 'eastingY', val)}
                                  isEditingGlobal={showEditHints}
                                />
                              </td>
                              <td className="px-1 py-0.5 text-center">
                                <InlineText
                                  value={`${crow.bearingDeg || '00'} ${crow.bearingMin || '00'}`}
                                  onChange={(val) => {
                                    const parts = val.split(' ');
                                    handleUpdateCustomRowCell(crow.id, 'bearingDeg', parts[0] || '00');
                                    handleUpdateCustomRowCell(crow.id, 'bearingMin', parts[1] || '00');
                                  }}
                                  isEditingGlobal={showEditHints}
                                />
                              </td>
                              <td className="px-1 py-0.5 text-right">
                                <InlineText
                                  value={String(crow.distanceFt || '')}
                                  onChange={(val) => handleUpdateCustomRowCell(crow.id, 'distanceFt', val)}
                                  isEditingGlobal={showEditHints}
                                />
                              </td>
                              <td className="px-1 py-0.5 text-right font-semibold">
                                <InlineText
                                  value={crow.beaconTo}
                                  onChange={(val) => handleUpdateCustomRowCell(crow.id, 'beaconTo', val)}
                                  isEditingGlobal={showEditHints}
                                />
                              </td>
                              {config.customColumns?.map((col) => (
                                <td key={col.id} className="px-1 py-0.5 text-left border-l border-neutral-200">
                                  <InlineText
                                    value={crow.customValues?.[col.id] || ''}
                                    placeholder="—"
                                    onChange={(val) => handleUpdateCustomRowCell(crow.id, col.id, val)}
                                    isEditingGlobal={showEditHints}
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Regional Surveyor Red Stamp Watermark */}
                    <div className="absolute bottom-6 right-6 transform -rotate-12 border-2 border-red-600 px-4 py-2 rounded-lg text-center opacity-85 select-none pointer-events-none">
                      <div className="text-[10px] font-black uppercase text-red-600 tracking-wider">
                        APPROVED BY
                      </div>
                      <div className="text-xs font-black uppercase text-red-600 tracking-widest">
                        THE REGIONAL SURVEYOR
                      </div>
                      <div className="text-[9px] font-bold text-red-600">
                        {config.regionalSurveyorOffice} ({config.regionalSurveyorCode || 'GAR'})
                      </div>
                    </div>
                  </div>

                  {/* Bottom Footer: Surveyor Certificate & Regional Approvals with Crisp 90-degree Corner Intersections */}
                  <div className="border-t-[2px] border-black grid grid-cols-3 divide-x-[2px] divide-black text-xs font-serif pt-1.5 pb-1 flex-shrink-0 min-h-[125px]">
                    {/* Left: Licensed Surveyor Certification */}
                    <div className="px-2.5 flex flex-col justify-between">
                      <p className="text-[7.5px] italic leading-tight font-serif text-neutral-800">
                        I,{' '}
                        <InlineText
                          value={config.surveyorName}
                          onChange={(val) => setConfig({ ...config, surveyorName: val })}
                          className="font-bold not-italic"
                          isEditingGlobal={showEditHints}
                        />
                        ,{' '}
                        <InlineText
                          value={config.surveyorType}
                          onChange={(val) => setConfig({ ...config, surveyorType: val })}
                          className="font-medium"
                          isEditingGlobal={showEditHints}
                        />
                        , certify that this plan is faithfully and correctly executed and accurately shows the land within the limits of the description given to me by my client.
                      </p>

                      <div className="flex items-center justify-between mt-1 pt-1 border-t border-neutral-300">
                        <div className="text-[7.5px] font-mono">
                          Date:{' '}
                          <InlineText
                            value={config.surveyDate}
                            onChange={(val) => setConfig({ ...config, surveyDate: val })}
                            className="font-bold underline"
                            isEditingGlobal={showEditHints}
                          />
                        </div>
                        <div className="text-[7.5px] font-serif font-bold text-right">
                          <InlineText
                            value={`${config.surveyorType} ${config.surveyorLicenseNo}`}
                            onChange={(val) => setConfig({ ...config, surveyorLicenseNo: val })}
                            isEditingGlobal={showEditHints}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Center: Approved Seal Box */}
                    <div className="px-2 flex flex-col items-center justify-center text-center">
                      <div className="text-[8.5px] font-bold uppercase tracking-widest text-neutral-600">
                        APPROVED SEAL
                      </div>
                      <div className="w-14 h-14 rounded-full border border-dashed border-neutral-400 mt-1 flex items-center justify-center text-[7.5px] text-neutral-400">
                        Official Seal
                      </div>
                    </div>

                    {/* Right: Regional Surveyor Sign-Off with Regional Abbreviation */}
                    <div className="px-2.5 flex flex-col justify-between">
                      <div className="text-[8.5px] font-bold uppercase tracking-widest text-neutral-800 text-center">
                        APPROVED BY
                      </div>

                      <div className="text-center my-0.5">
                        <div className="font-serif italic font-bold text-xs text-blue-900">
                          <InlineText
                            value={config.directorOfSurveysName}
                            onChange={(val) => setConfig({ ...config, directorOfSurveysName: val })}
                            className="font-serif italic font-bold text-xs text-blue-900"
                            isEditingGlobal={showEditHints}
                          />
                        </div>
                        <div className="text-[7.5px] font-mono text-neutral-600">
                          <InlineText
                            value={config.directorOfSurveysDate}
                            onChange={(val) => setConfig({ ...config, directorOfSurveysDate: val })}
                            className="font-mono text-neutral-600"
                            isEditingGlobal={showEditHints}
                          />
                        </div>
                      </div>

                      <div className="text-center border-t border-neutral-400 pt-0.5 text-[7.5px] font-serif leading-tight">
                        <div className="font-bold">
                          Regional Surveyor, (
                          <InlineText
                            value={config.regionalSurveyorCode || 'GAR'}
                            onChange={(val) => setConfig({ ...config, regionalSurveyorCode: val.toUpperCase() })}
                            className="font-bold text-neutral-900"
                            title="Double-click to change Region Code (e.g. GAR, AR, WR, CR)"
                            isEditingGlobal={showEditHints}
                          />
                          )
                        </div>
                        <div className="italic text-neutral-600">for: Director of Surveys</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        {/* Modal Bottom Actions (Hidden during print) */}
        <div className="no-print px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            {exportNotice ? (
              <span className="text-emerald-400 font-bold flex items-center gap-1.5 animate-pulse">
                <Check className="w-4 h-4" /> {exportNotice}
              </span>
            ) : (
              <span>
                Region Code: <strong className="text-amber-400">({config.regionalSurveyorCode || 'GAR'})</strong> • Standard Scale: <strong>1:2500</strong> on A4 Sheet
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-2"
            >
              <Printer className="w-4 h-4" /> Print / Save as PDF
            </button>
            <button
              onClick={handleDownloadPng}
              disabled={isExporting}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-bold transition-all shadow-lg shadow-amber-500/20 cursor-pointer flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> {isExporting ? 'Generating...' : 'Export High-Res PNG'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
