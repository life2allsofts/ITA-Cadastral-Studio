import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  Printer,
  Download,
  FileText,
  Edit3,
  Move,
  RotateCcw,
  Layers,
  Grid,
  ChevronDown,
  Check,
  Compass,
  Ruler,
  Box,
  MapPin,
  Sliders,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Undo2,
  Redo2,
  Lock,
  Unlock,
  FileSpreadsheet,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Scale,
  BookOpen,
  FileCode,
  Eye,
  EyeOff,
  Route,
  Paintbrush,
  Settings,
  ArrowLeft,
  Terminal,
  MousePointer,
  Hand,
  Magnet,
  Settings2,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { MapPoint, MapLine, MapDataset } from '../types';
import { downloadCadastralDXF, downloadCadastralDWG } from '../utils/cadastralDxf';
import { CadExportModal } from './cadastral/CadExportModal';
import { autoSaveCadastralConfig, loadSavedCadastralConfig } from '../utils/autoSaveManager';
import {
  CadastralPlanConfig,
  CadastralPaperSize,
  BeaconEntry,
  calculateParcelArea,
  computeAutoGridIntersection,
  computeGridBoundsForPaperAndScale,
  computeRoadAreaBreakdown,
  generateBoundarySchedule,
  CadastralTableColumn,
  CustomTableRow,
  CadastralBoundaryScheduleRow,
  calculateBearingAndDistance,
  getGridLinesForPaperSize,
  getGridIntervalForScale,
  formatBearingDMS,
  formatDistanceFt,
  computeCadastralCanvasLayout,
  SnapTarget,
  getPaperDimensions,
  getMapBoxDimensionsForPaper,
  getPaperScaleRatio,
  CADASTRAL_SCALES,
  DEFAULT_SNAP_SETTINGS,
  SnapSettings,
  findNearestSnapTarget,
  SurveyControlPoint,
  detectControlAndPlotPoints,
  extractRegionalNumber,
  isControlStationName,
} from '../utils/cadastralPlan';
import { wgs84ToGhanaGrid, ghanaGridToWGS84 } from '../utils/ghanaGrid';
import { parseCSV, inspectRawCsvRows } from '../utils/parsers';
import { SAMPLE_GHANA_GRID_CSV } from '../data/sampleDatasets';
import { CadastralPlanHeader } from './cadastral/CadastralPlanHeader';
import { CadastralPlanFooter } from './cadastral/CadastralPlanFooter';
import { CadastralPlanDataTable } from './cadastral/CadastralPlanDataTable';
import { CadastralMapCanvas } from './cadastral/CadastralMapCanvas';
import { CadastralPlanForms } from './cadastral/CadastralPlanForms';
import { CadastralDiagramOfSurvey } from './cadastral/CadastralDiagramOfSurvey';
import {
  CadastralCommandBar,
  CommandBarPosition,
  CadastralToolMode,
} from './cadastral/CadastralCommandBar';
import { CadastralInquiryTerminal } from './cadastral/CadastralInquiryTerminal';
import { InquiryMode, InquiryPoint, InquiryLog } from './cadastral/inquiryTypes';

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
  initialBeacons?: BeaconEntry[];
  initialPaperSize?: CadastralPaperSize;
  initialScaleRatio?: number;
  initialGridInterval?: number;
  initialTab?: 'preview' | 'details' | 'grid' | 'table' | 'roads' | 'diagram' | 'settings';
  initialControlPoint?: SurveyControlPoint | null;
  initialClosurePoint?: SurveyControlPoint | null;
  initialDiagramViewMode?: 'site-plan' | 'diagram' | 'side-by-side';
  onDatasetParsed?: (dataset: MapDataset) => void;
  onOpenUserGuide?: () => void;
  onBackToCsvImport?: (points?: any[], paperSize?: any, scaleRatio?: number) => void;
}

const PAPER_SIZES: { id: CadastralPaperSize; label: string; gridDesc: string; ticksDesc: string }[] = [
  { id: 'A4', label: 'A4 Canvas', gridDesc: '1×1 Grid', ticksDesc: '4 Corner Ticks' },
  { id: 'A3', label: 'A3 Canvas', gridDesc: '2×2 Grid', ticksDesc: '9 Grid Ticks' },
  { id: 'A2', label: 'A2 Canvas', gridDesc: '3×3 Grid', ticksDesc: '16 Grid Ticks' },
  { id: 'A1', label: 'A1 Canvas', gridDesc: '5×5 Grid', ticksDesc: '36 Grid Ticks' },
  { id: 'A0', label: 'A0 Canvas', gridDesc: '7×7 Grid', ticksDesc: '64 Grid Ticks' },
];

export const CadastralPlanModal: React.FC<CadastralPlanModalProps> = ({
  isOpen,
  onClose,
  datasetPoints,
  datasetLines,
  drawnBox,
  initialBeacons: propInitialBeacons,
  initialPaperSize,
  initialScaleRatio,
  initialGridInterval,
  initialTab,
  initialControlPoint,
  initialClosurePoint,
  initialDiagramViewMode,
  onDatasetParsed,
  onOpenUserGuide,
  onBackToCsvImport,
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'preview' | 'details' | 'grid' | 'table' | 'roads' | 'diagram' | 'settings'>(initialTab || 'preview');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [editingBeaconId, setEditingBeaconId] = useState<string | null>(null);
  const [customAreaText, setCustomAreaText] = useState<string | null>(null);
  const [showEditHints, setShowEditHints] = useState(true);
  const [showPaperMenu, setShowPaperMenu] = useState(false);

  // CSV Import Direct Header Dialog State
  const [showCsvImportModal, setShowCsvImportModal] = useState(false);
  const [importCsvText, setImportCsvText] = useState<string>(SAMPLE_GHANA_GRID_CSV);
  const [importPaperSize, setImportPaperSize] = useState<CadastralPaperSize>(initialPaperSize || 'A4');
  const [importScaleRatio, setImportScaleRatio] = useState<number>(initialScaleRatio || 2500);
  const [importGridInterval, setImportGridInterval] = useState<number>(1000);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  // Inquiry tool state
  const [inquiryMode, setInquiryMode] = useState<InquiryMode>('none');
  const [clickedInquiryPoints, setClickedInquiryPoints] = useState<InquiryPoint[]>([]);
  const [inquiryLogs, setInquiryLogs] = useState<InquiryLog[]>([]);
  const [isTerminalMinimized, setIsTerminalMinimized] = useState(false);
  const [datumElevation, setDatumElevation] = useState<number>(0);
  const [showInquiryExitPrompt, setShowInquiryExitPrompt] = useState(false);

  // Full-Sheet Inquiry magnetic snap and hover cursor state (v3.2.5)
  const [activeSheetSnap, setActiveSheetSnap] = useState<{
    screenX: number;
    screenY: number;
    svgX: number;
    svgY: number;
    eastingFt: number;
    northingFt: number;
    label: string;
    sheetXmm?: number;
    sheetYmm?: number;
  } | null>(null);

  const [sheetHoverPos, setSheetHoverPos] = useState<{
    screenX: number;
    screenY: number;
    svgX: number;
    svgY: number;
    eastingFt: number;
    northingFt: number;
  } | null>(null);

  // AutoCAD DXF / DWG Selective Export Modal State (v3.2.4)
  const [showCadExportModal, setShowCadExportModal] = useState(false);
  const [cadExportFormat, setCadExportFormat] = useState<'dxf' | 'dwg'>('dxf');

  // Preview Canvas Zoom & Mobile View Fit State (v3.1.5)
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [previewFitScale, setPreviewFitScale] = useState<number>(1);
  const previewViewportRef = useRef<HTMLDivElement>(null);
  const touchStartDistRef = useRef<number | null>(null);
  const touchStartZoomRef = useRef<number>(1);

  // Mouse wheel zoom on preview canvas
  const handlePreviewWheel = (e: React.WheelEvent) => {
    if (draggingElement || draggingBeaconId) return;
    // Zoom in / out with mouse scroll
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.88;
    setPreviewZoom((prev) => Math.min(Math.max(prev * factor, 0.25), 3.0));
  };

  // Mobile 2-Finger Pinch-to-Zoom Handler for Cadastral Plan Sheet
  useEffect(() => {
    const el = previewViewportRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        touchStartDistRef.current = dist;
        touchStartZoomRef.current = previewZoom;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && touchStartDistRef.current !== null) {
        e.preventDefault();
        const currentDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (touchStartDistRef.current > 10) {
          const factor = currentDist / touchStartDistRef.current;
          const newZoom = Math.min(Math.max(touchStartZoomRef.current * factor, 0.2), 3.5);
          setPreviewZoom(newZoom);
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        touchStartDistRef.current = null;
      }
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd);
    el.addEventListener('touchcancel', handleTouchEnd);

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [previewZoom]);

  // State for dragging beacon labels
  const [draggingBeaconId, setDraggingBeaconId] = useState<string | null>(null);
  const [dragStartPos, setDragStartPos] = useState<{ x: number; y: number } | null>(null);
  const [initialOffset, setInitialOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hasMovedDuringDrag, setHasMovedDuringDrag] = useState(false);

  // State for dragging Plan Data Table, North Arrow, and Layout Frame
  const [draggingElement, setDraggingElement] = useState<'table' | 'northArrow' | 'layout' | null>(null);
  const [elementDragStartPos, setElementDragStartPos] = useState<{ x: number; y: number } | null>(null);
  const [elementInitialPos, setElementInitialPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Movable Command Bar & Pan/Select State (v3.2.3)
  const [commandBarPosition, setCommandBarPosition] = useState<CommandBarPosition>('top');
  const [isCommandBarLocked, setIsCommandBarLocked] = useState<boolean>(true);
  const [toolMode, setToolMode] = useState<CadastralToolMode>('select');
  const [snapSettings, setSnapSettings] = useState<SnapSettings>(DEFAULT_SNAP_SETTINGS);
  const [showSnapPopover, setShowSnapPopover] = useState(false);
  const snapPopoverRef = useRef<HTMLDivElement>(null);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const initialPanRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (snapPopoverRef.current && !snapPopoverRef.current.contains(e.target as Node)) {
        setShowSnapPopover(false);
      }
    };
    if (showSnapPopover) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSnapPopover]);

  const handleStartPan = (e: React.MouseEvent) => {
    setIsPanning(true);
    panStartRef.current = { x: e.clientX, y: e.clientY };
    initialPanRef.current = { ...panOffset };
  };

  // Reset all movable element and label positions back to default
  const handleResetLabelOffsets = () => {
    setConfig((prev) => ({
      ...prev,
      tablePosition: undefined,
      northArrowPosition: undefined,
      layoutShiftX: 0,
      layoutShiftY: 0,
      beacons: prev.beacons.map((b) => ({ ...b, offsetX: 0, offsetY: 0 })),
    }));
    setPanOffset({ x: 0, y: 0 });
  };

  // Dragging event handlers for Beacon Labels
  const handleLabelMouseDown = (beaconId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const beacon = config.beacons.find((b) => b.id === beaconId);
    setDraggingBeaconId(beaconId);
    setDragStartPos({ x: e.clientX, y: e.clientY });
    setInitialOffset({ x: beacon?.offsetX || 0, y: beacon?.offsetY || 0 });
    setHasMovedDuringDrag(false);
  };

  // Dragging handler for Plan Data Table
  const handleTableMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraggingElement('table');
    setElementDragStartPos({ x: e.clientX, y: e.clientY });
    const defaultTableW = Math.min(Math.round(layout.gridInnerWidth * 0.94), 950);
    const tableW = config.tableCustomWidth !== undefined ? config.tableCustomWidth : defaultTableW;
    const defaultTablePos = {
      x: Math.round(layout.gridLeft + (layout.gridInnerWidth - tableW) / 2),
      y: Math.round(layout.gridTop + 8 * scaleFactor),
    };
    const curPos = config.tablePosition || defaultTablePos;
    setElementInitialPos(curPos);
  };

  // Dragging handler for North Arrow
  const handleNorthArrowMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraggingElement('northArrow');
    setElementDragStartPos({ x: e.clientX, y: e.clientY });
    // Default north arrow pos: 118 ft from eastings grid line on the left, between bottom & top northing lines (v3.3.5)
    const defaultArrowPos = {
      x: Math.round(layout.toSvgX(gridInfo.gridEastingMin - 118)),
      y: Math.round((layout.gridTop + layout.gridBottom) / 2 - 36 * scaleFactor),
    };
    const curPos = config.northArrowPosition || defaultArrowPos;
    setElementInitialPos(curPos);
  };

  // Dragging handler for Layout Frame
  const handleLayoutMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraggingElement('layout');
    setElementDragStartPos({ x: e.clientX, y: e.clientY });
    const curPos = {
      x: config.layoutShiftX || 0,
      y: config.layoutShiftY || 0,
    };
    setElementInitialPos(curPos);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPanOffset({
        x: initialPanRef.current.x + dx,
        y: initialPanRef.current.y + dy,
      });
      return;
    }

    if (draggingBeaconId && dragStartPos) {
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
      return;
    }

    if (draggingElement && elementDragStartPos) {
      const dx = e.clientX - elementDragStartPos.x;
      const dy = e.clientY - elementDragStartPos.y;

      const newX = elementInitialPos.x + dx;
      const newY = elementInitialPos.y + dy;

      if (draggingElement === 'table') {
        setConfig((prev) => ({
          ...prev,
          tablePosition: { x: Math.round(newX), y: Math.round(newY) },
        }));
      } else if (draggingElement === 'northArrow') {
        setConfig((prev) => ({
          ...prev,
          northArrowPosition: { x: Math.round(newX), y: Math.round(newY) },
        }));
      } else if (draggingElement === 'layout') {
        setConfig((prev) => ({
          ...prev,
          layoutShiftX: Math.round(newX),
          layoutShiftY: Math.round(newY),
        }));
      }
    }
  }, [isPanning, draggingBeaconId, dragStartPos, initialOffset, draggingElement, elementDragStartPos, elementInitialPos]);

  const handleMouseUp = useCallback(() => {
    if (isPanning) {
      setIsPanning(false);
    }
    if (draggingBeaconId) {
      setDraggingBeaconId(null);
      setDragStartPos(null);
    }
    if (draggingElement) {
      setDraggingElement(null);
      setElementDragStartPos(null);
    }
  }, [isPanning, draggingBeaconId, draggingElement]);

  useEffect(() => {
    if (draggingBeaconId || draggingElement || isPanning) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [draggingBeaconId, draggingElement, isPanning, handleMouseMove, handleMouseUp]);

  // Initialize Cadastral Plan Configuration with standard Survey & Mapping Division defaults
  const [config, setConfig] = useState<CadastralPlanConfig>(() => {
    let initialBeacons: BeaconEntry[] = [];

    // Detect Control & Closure Stations from dataset if provided
    let initialControl: SurveyControlPoint | null = initialControlPoint || null;
    let initialClosure: SurveyControlPoint | null = initialClosurePoint || null;

    if (propInitialBeacons && propInitialBeacons.length >= 3) {
      initialBeacons = propInitialBeacons;
    } else if (datasetPoints && datasetPoints.length >= 3) {
      const detected = detectControlAndPlotPoints(datasetPoints);
      if (!initialControl && detected.controlPoint) initialControl = detected.controlPoint;
      if (!initialClosure && detected.closurePoint) initialClosure = detected.closurePoint;

      const plotCorners = detected.plotCorners.length >= 3
        ? detected.plotCorners
        : datasetPoints.filter((p) => !isControlStationName(p.name));

      initialBeacons = plotCorners.map((p, idx) => {
        const ghana = p.eastingFt && p.northingFt ? { eastingFt: p.eastingFt, northingFt: p.northingFt } : wgs84ToGhanaGrid(p.lat, p.lon);
        const beaconLabel = p.name && p.name.trim() !== '' ? p.name.trim() : `SGGA B1258/26/${idx + 1}`;
        return {
          id: p.id,
          name: beaconLabel,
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
            name: `SGGA B1258/26/${idx + 1}`,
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

    // v3.2.0: Check for saved work to restore session
    const saved = loadSavedCadastralConfig();

    const targetInitPaper = initialPaperSize || 'A4';
    const targetInitScale = initialScaleRatio || 2500;
    const targetInitInterval = initialGridInterval || saved?.gridInterval || 1000;
    const gridBox = drawnBox || computeGridBoundsForPaperAndScale(initialBeacons, targetInitPaper, targetInitScale, targetInitInterval);

    return {
      title: saved?.title || 'PLAN OF LAND',
      clientNames: saved?.clientNames || 'WILLIAM APPIAGYEI AND HANNAH ASIEDUAA BOATENG',
      legendDescription: saved?.legendDescription || 'Shewn Edged Pink',
      scaleText: `Scale 1 : ${targetInitScale.toLocaleString()}`,
      scaleRatio: targetInitScale,
      paperSize: targetInitPaper,
      orientation: 'portrait',
      locality: saved?.locality || 'NEW NINGO',
      district: saved?.district || 'Ni.P.D.A.',
      region: saved?.region || 'GREATER ACCRA',
      regionalSurveyorCode: saved?.regionalSurveyorCode || 'GAR',
      surveyorName: saved?.surveyorName || 'DANIEL ODOTEI BROWN',
      surveyorType: saved?.surveyorType || 'Licensed Surveyor',
      surveyorLicenseNo: saved?.surveyorLicenseNo || 'No. 334',
      surveyorAddress: saved?.surveyorAddress || 'P.O. BOX CT 9416, CANTONMENTS',
      surveyDate: saved?.surveyDate || '24-04-2026',
      surveyorDateLabel: saved?.surveyorDateLabel || 'Date.',
      surveyorLicenseLabel: saved?.surveyorLicenseLabel || 'LICENSED SURVEYOR NO;',
      surveyorSignLine: saved?.surveyorSignLine || '...................................',
      forDirectorTitle: (saved?.forDirectorTitle && saved.forDirectorTitle !== 'for Director of Surveys' && saved.forDirectorTitle !== 'FOR: DIRECTOR OF SURVEYS') ? saved.forDirectorTitle : 'For Director of Surveys',
      regionalSurveyorTitle: saved?.regionalSurveyorTitle || 'Regional Surveyor,',
      regionalSignLine: saved?.regionalSignLine || '.......................................',
      regionalSurveyorOffice: saved?.regionalSurveyorOffice || 'GREATER ACCRA',
      directorOfSurveysDate: saved?.directorOfSurveysDate || '25-MAY-2026',
      directorOfSurveysName: saved?.directorOfSurveysName || 'KWAME ASAMOAH OWUSU',
      referenceMeridian: saved?.referenceMeridian || 'Meridian 1° West.\nNational Grid.',
      colorEdge: saved?.colorEdge || '#ec4899', // Pink
      fillParcel: saved?.fillParcel ?? false, // v3.2.3: No fill by default; user selectable fill or no fill
      fillColor: saved?.fillColor || '#fdf2f8',
      fillOpacity: saved?.fillOpacity ?? 0.5,
      eastingMin: gridBox.eastingMin,
      eastingMax: gridBox.eastingMax,
      northingMin: gridBox.northingMin,
      northingMax: gridBox.northingMax,
      gridInterval: targetInitInterval,
      beacons: initialBeacons,
      regionalNumber: saved?.regionalNumber || (initialBeacons.length > 0 ? extractRegionalNumber(initialBeacons[0].name) : 'SGGA B1258/26'),
      boundaryLineType: saved?.boundaryLineType || 'normal',
      boundaryLineColor: saved?.boundaryLineColor || '#000000',
      boundaryEdgeColor: saved?.boundaryEdgeColor || '#ef4444',
      showBoundaryEdge: saved?.showBoundaryEdge ?? true,
      boundaryEdgeOffset: saved?.boundaryEdgeOffset ?? 3.5,
      controlPoint: initialControl || saved?.controlPoint || null,
      closurePoint: initialClosure || saved?.closurePoint || null,
      showDiagramOfSurvey: (initialControl !== null) || saved?.showDiagramOfSurvey || false,
      diagramViewMode: initialDiagramViewMode || saved?.diagramViewMode || (initialControl ? 'side-by-side' : 'site-plan'),
      includeControlInPlanData: saved?.includeControlInPlanData ?? true,
      diagramShowRayArrows: saved?.diagramShowRayArrows ?? true,
      diagramShowDoubleArrows: saved?.diagramShowDoubleArrows ?? true,
      diagramScaleMultiplier: saved?.diagramScaleMultiplier || 1.0,
      diagramPlotOffsetX: saved?.diagramPlotOffsetX || 0,
      diagramPlotOffsetY: saved?.diagramPlotOffsetY || 0,
      diagramControlOffsetX: saved?.diagramControlOffsetX || 0,
      diagramControlOffsetY: saved?.diagramControlOffsetY || 0,
      diagramClosureOffsetX: saved?.diagramClosureOffsetX || 0,
      diagramClosureOffsetY: saved?.diagramClosureOffsetY || 0,
      diagramControlLabelOffsetX: saved?.diagramControlLabelOffsetX || 0,
      diagramControlLabelOffsetY: saved?.diagramControlLabelOffsetY || 0,
      diagramClosureLabelOffsetX: saved?.diagramClosureLabelOffsetX || 0,
      diagramClosureLabelOffsetY: saved?.diagramClosureLabelOffsetY || 0,
      diagramCornerLabelOffsets: saved?.diagramCornerLabelOffsets || {},
      tieLines: saved?.tieLines && saved.tieLines.length > 0 ? saved.tieLines : [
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
      customColumns: saved?.customColumns || [],
      customRows: saved?.customRows || [],
      roads: saved?.roads || [],
      footerColumnWidths: (!saved?.footerColumnWidths || (saved.footerColumnWidths[0] === 38 && saved.footerColumnWidths[1] === 36)) ? [56, 18, 26] : saved.footerColumnWidths,
      // Grid lines and coordinate values visible by default (Ghana Survey Standard)
      showGridLines: (saved?.showGridLines === false && (saved as any)?.version === '3.3.0') ? false : true,
      showGridValues: (saved?.showGridValues === false && (saved as any)?.version === '3.3.0') ? false : true,
      // Site Plan Layout Dimensions & Statutory Drafting Text Heights (v3.3.5)
      layoutLengthFt: saved?.layoutLengthFt || 2253, // Length: 2,253 feet
      layoutWidthFt: saved?.layoutWidthFt || 1534,   // Width: 1,534 feet
      gridTextHeight: saved?.gridTextHeight || 20,   // Grid text height: 20
      cornerTextHeight: saved?.cornerTextHeight || 10, // Plot corner labels text height: 10
      tableTextHeight: saved?.tableTextHeight || 10,  // Plan Data Table text height: 10 (default)
      footnoteText: saved?.footnoteText || 'NB: COORDINATES ARE BASED ON NEW CORS', // Statutory CORS footnote (v3.3.5)
    };
  });

  const hasInitializedOpenRef = useRef(false);

  // Re-sync beacons when opened with new points/box (run only once per modal open session)
  useEffect(() => {
    if (!isOpen) {
      hasInitializedOpenRef.current = false;
      return;
    }

    if (!hasInitializedOpenRef.current) {
      hasInitializedOpenRef.current = true;

      // Sync control/closure points if passed in props
      if (initialControlPoint !== undefined) {
        setConfig((prev) => ({
          ...prev,
          controlPoint: initialControlPoint,
          showDiagramOfSurvey: !!initialControlPoint,
          diagramViewMode: initialDiagramViewMode || (initialControlPoint ? 'side-by-side' : prev.diagramViewMode),
        }));
      }
      if (initialClosurePoint !== undefined) {
        setConfig((prev) => ({
          ...prev,
          closurePoint: initialClosurePoint,
        }));
      }
      if (initialDiagramViewMode !== undefined) {
        setConfig((prev) => ({
          ...prev,
          diagramViewMode: initialDiagramViewMode,
        }));
      }

      if (propInitialBeacons && propInitialBeacons.length >= 3) {
        const targetPaper = initialPaperSize || config.paperSize || 'A4';
        const targetScale = initialScaleRatio || config.scaleRatio || 2500;
        const targetInterval = initialGridInterval || config.gridInterval || 1000;
        const autoGrid = drawnBox || computeGridBoundsForPaperAndScale(
          propInitialBeacons,
          targetPaper,
          targetScale,
          targetInterval
        );

        const tieLines = [...(config.tieLines || [])];
        if (tieLines.length > 0) {
          tieLines[0] = {
            ...tieLines[0],
            beaconTo: propInitialBeacons[0].name,
          };
        }

        setConfig((prev) => ({
          ...prev,
          paperSize: targetPaper,
          scaleRatio: targetScale,
          scaleText: `Scale 1 : ${targetScale.toLocaleString()}`,
          gridInterval: targetInterval,
          beacons: propInitialBeacons,
          tieLines: tieLines.length > 0 ? tieLines : prev.tieLines,
          eastingMin: autoGrid.eastingMin,
          eastingMax: autoGrid.eastingMax,
          northingMin: autoGrid.northingMin,
          northingMax: autoGrid.northingMax,
        }));
      } else if (drawnBox) {
        setConfig((prev) => ({
          ...prev,
          eastingMin: drawnBox.eastingMin,
          eastingMax: drawnBox.eastingMax,
          northingMin: drawnBox.northingMin,
          northingMax: drawnBox.northingMax,
        }));
      } else if (datasetPoints && datasetPoints.length >= 3) {
        // Detect control points and strictly isolate plot corner points
        const detected = detectControlAndPlotPoints(datasetPoints);
        const closurePt = detected.closurePoint || datasetPoints.find((p) => p.group === 'Closure Control Point');
        const controlPt = detected.controlPoint || datasetPoints.find((p) => p.group === 'Control Point (Base)' || isControlStationName(p.name));

        // Plot corner points (excluding control point and closure point)
        let cornerPoints = detected.plotCorners.length >= 3
          ? detected.plotCorners
          : datasetPoints.filter(
              (p) => p.group !== 'Control Point (Base)' && p.group !== 'Closure Control Point' && !isControlStationName(p.name)
            );
        if (cornerPoints.length < 3) {
          cornerPoints = datasetPoints.filter((p) => !isControlStationName(p.name));
        }

        const beacons: BeaconEntry[] = cornerPoints.map((p, idx) => {
          const ghana = p.eastingFt && p.northingFt ? { eastingFt: p.eastingFt, northingFt: p.northingFt } : wgs84ToGhanaGrid(p.lat, p.lon);
          const beaconLabel = p.name && p.name.trim() !== '' ? p.name.trim() : `SGGA B1258/26/${idx + 1}`;
          return {
            id: p.id,
            name: beaconLabel,
            lat: p.lat,
            lon: p.lon,
            eastingFt: ghana.eastingFt,
            northingFt: ghana.northingFt,
          };
        });

        // Calculate Tie Line from Control Point (if provided) to First Corner Beacon
        const tieLines = [...(config.tieLines || [])];
        if (controlPt && beacons.length > 0) {
          const ctrlGhana = controlPt.eastingFt && controlPt.northingFt ? { eastingFt: controlPt.eastingFt, northingFt: controlPt.northingFt } : wgs84ToGhanaGrid(controlPt.lat, controlPt.lon);
          const firstB = beacons[0];
          const bearingDist = calculateBearingAndDistance(
            ctrlGhana.eastingFt,
            ctrlGhana.northingFt,
            firstB.eastingFt,
            firstB.northingFt
          );

          tieLines[0] = {
            id: 'tie_1',
            beaconFrom: controlPt.name || 'CP-01',
            northingX: ctrlGhana.northingFt,
            eastingY: ctrlGhana.eastingFt,
            bearingDeg: bearingDist.bearingDeg,
            bearingMin: bearingDist.bearingMin,
            distanceFt: bearingDist.distanceFt,
            beaconTo: firstB.name,
          };
        } else if (!controlPt && beacons.length > 0 && tieLines.length > 0) {
          tieLines[0] = {
            ...tieLines[0],
            beaconTo: beacons[0].name,
          };
        }

        const targetPaper = initialPaperSize || config.paperSize || 'A4';
        const targetScale = initialScaleRatio || config.scaleRatio || 2500;
        const targetInterval = initialGridInterval || config.gridInterval || 1000;
        const autoGrid = computeGridBoundsForPaperAndScale(
          beacons,
          targetPaper,
          targetScale,
          targetInterval
        );
        setConfig((prev) => ({
          ...prev,
          paperSize: targetPaper,
          scaleRatio: targetScale,
          scaleText: `Scale 1 : ${targetScale.toLocaleString()}`,
          gridInterval: targetInterval,
          beacons,
          tieLines: controlPt ? tieLines : tieLines.length > 0 ? tieLines : prev.tieLines,
          eastingMin: autoGrid.eastingMin,
          eastingMax: autoGrid.eastingMax,
          northingMin: autoGrid.northingMin,
          northingMax: autoGrid.northingMax,
        }));
      }
    }
  }, [isOpen, drawnBox, datasetPoints, propInitialBeacons, initialPaperSize, initialScaleRatio, initialGridInterval]);

  const area = calculateParcelArea(config.beacons);
  const roadAreaBreakdown = useMemo(
    () => computeRoadAreaBreakdown(config.beacons, config.roads),
    [config.beacons, config.roads]
  );
  const boundarySchedule = generateBoundarySchedule(config.beacons);

  // Auto-save cadastral plan configuration whenever it changes (v3.2.0)
  useEffect(() => {
    if (config) {
      autoSaveCadastralConfig(config);
    }
  }, [config]);

  // Undo / Redo History Stacks
  const [history, setHistory] = useState<CadastralPlanConfig[]>([]);
  const [future, setFuture] = useState<CadastralPlanConfig[]>([]);

  const paperDim = useMemo(() => getPaperDimensions(config.paperSize), [config.paperSize]);

  useEffect(() => {
    const updateFitScale = () => {
      if (typeof window !== 'undefined') {
        const availableW = previewViewportRef.current ? previewViewportRef.current.clientWidth - 20 : window.innerWidth - 32;
        const targetW = paperDim.previewWidthPx || 794;
        const fit = Math.min(1, Math.max(0.15, (availableW || 380) / targetW));
        setPreviewFitScale(fit);
        if (window.innerWidth < targetW + 40) {
          setPreviewZoom(fit);
        }
      }
    };
    updateFitScale();
    window.addEventListener('resize', updateFitScale);
    return () => window.removeEventListener('resize', updateFitScale);
  }, [paperDim]);

  const handleUpdateConfig = useCallback((updated: Partial<CadastralPlanConfig>, recordHistory = true) => {
    setConfig((prev) => {
      if (recordHistory) {
        setHistory((h) => [...h.slice(-35), prev]);
        setFuture([]);
      }

      let nextConfig = { ...prev, ...updated };

      // If paper size or scale changed and grid is not locked, automatically recalculate grid bounds so it fits the new paper size
      if (
        (updated.paperSize && updated.paperSize !== prev.paperSize) ||
        (updated.scaleRatio && updated.scaleRatio !== prev.scaleRatio)
      ) {
        if (!prev.isGridLocked) {
          const targetPaper = updated.paperSize || prev.paperSize || 'A4';
          const targetScale = updated.scaleRatio || prev.scaleRatio || 2500;
          const targetInterval = updated.gridInterval || prev.gridInterval || 1000;
          const autoGrid = computeGridBoundsForPaperAndScale(
            prev.beacons,
            targetPaper,
            targetScale,
            targetInterval
          );
          nextConfig = {
            ...nextConfig,
            paperSize: targetPaper,
            scaleRatio: targetScale,
            scaleText: `Scale 1 : ${targetScale.toLocaleString()}`,
            gridInterval: targetInterval,
            eastingMin: autoGrid.eastingMin,
            eastingMax: autoGrid.eastingMax,
            northingMin: autoGrid.northingMin,
            northingMax: autoGrid.northingMax,
            layoutShiftX: 0,
            layoutShiftY: 0,
          };
        }
      }

      return nextConfig;
    });
  }, []);

  const handleUndo = useCallback(() => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, h.length - 1));
    setFuture((f) => [config, ...f]);
    setConfig(previous);
  }, [history, config]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, config]);
    setConfig(next);
  }, [future, config]);

  // Global Keyboard Shortcuts for Cadastral Studio: Undo (Ctrl+Z / Cmd+Z), Redo, and Exit for Distance/Area/Coordinates (Escape/Enter)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      // If user is actively typing in an input or textarea, let default text editing handle it unless outside
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      // 1. Distance, Area, Coordinates & Volume Inquiry tool keyboard exit handlers
      if (inquiryMode !== 'none') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setShowInquiryExitPrompt(false);
          setInquiryMode('none');
          setClickedInquiryPoints([]);
          setExportNotice(`Exited ${inquiryMode} tool`);
          setTimeout(() => setExportNotice(null), 2500);
          return;
        }

        if (e.key === 'Enter') {
          e.preventDefault();
          if (showInquiryExitPrompt) {
            // Already showing exit prompt: confirm exit
            setShowInquiryExitPrompt(false);
            setInquiryMode('none');
            setClickedInquiryPoints([]);
            setExportNotice(`Exited ${inquiryMode} tool`);
            setTimeout(() => setExportNotice(null), 2500);
          } else {
            // Open exit option confirmation
            setShowInquiryExitPrompt(true);
          }
          return;
        }
      } else {
        // Standard Windows Esc key to close dialog window
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
          return;
        }
      }

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleUndo, handleRedo, inquiryMode, showInquiryExitPrompt, onClose]);

  // Auto-center Grid Lines calculations with paper format and scale support (v3.1.4)
  const handleAutoCenterGrid = (interval?: number, scaleRatio?: number, paperSize?: CadastralPaperSize) => {
    setConfig((prev) => {
      const targetPaper = paperSize || prev.paperSize || 'A4';
      const targetScale = scaleRatio || prev.scaleRatio || 2500;
      const targetInterval = interval !== undefined ? interval : (prev.gridInterval || 1000);

      const autoGrid = computeGridBoundsForPaperAndScale(
        prev.beacons,
        targetPaper,
        targetScale,
        targetInterval
      );

      return {
        ...prev,
        paperSize: targetPaper,
        scaleRatio: targetScale,
        scaleText: `Scale 1 : ${targetScale.toLocaleString()}`,
        eastingMin: autoGrid.eastingMin,
        eastingMax: autoGrid.eastingMax,
        northingMin: autoGrid.northingMin,
        northingMax: autoGrid.northingMax,
        gridInterval: targetInterval,
        layoutShiftX: 0,
        layoutShiftY: 0,
      };
    });
  };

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

  const handleUpdateTieLineBeacon = (idx: number, field: 'beaconFrom' | 'beaconTo', value: string) => {
    setConfig((prev) => ({
      ...prev,
      tieLines: prev.tieLines?.map((t, tIdx) => (tIdx === idx ? { ...t, [field]: value } : t)),
    }));
  };

  const handleUpdateTieLineCustomValue = (idx: number, colId: string, value: string) => {
    setConfig((prev) => ({
      ...prev,
      tieLines: prev.tieLines?.map((t, tIdx) => {
        if (tIdx === idx) {
          return {
            ...t,
            customValues: { ...(t.customValues || {}), [colId]: value },
          };
        }
        return t;
      }),
    }));
  };

  const handleUpdateScheduleCustomValue = (row: CadastralBoundaryScheduleRow, colId: string, value: string) => {
    row.customValues = { ...(row.customValues || {}), [colId]: value };
  };

  // CSV Import Direct Handler inside Cadastral Plan Generator
  const handleApplyCsvImport = () => {
    try {
      setImportError(null);
      if (!importCsvText.trim()) {
        setImportError('Please enter or upload CSV data.');
        return;
      }

      const parsedDataset = parseCSV(importCsvText, 'Imported Survey Plan Data', {
        connectionMode: 'polygon',
      });

      if (parsedDataset.points.length < 3) {
        setImportError('At least 3 boundary corner points are required to generate a cadastral plan.');
        return;
      }

      // Detect control points and strictly isolate plot corner points
      const detected = detectControlAndPlotPoints(parsedDataset.points);
      const closurePt = detected.closurePoint || parsedDataset.points.find((p) => p.group === 'Closure Control Point');
      const controlPt = detected.controlPoint || parsedDataset.points.find((p) => p.group === 'Control Point (Base)' || isControlStationName(p.name));

      let cornerPoints = detected.plotCorners.length >= 3
        ? detected.plotCorners
        : parsedDataset.points.filter(
            (p) => p.group !== 'Control Point (Base)' && p.group !== 'Closure Control Point' && !isControlStationName(p.name)
          );
      if (cornerPoints.length < 3) {
        cornerPoints = parsedDataset.points.filter((p) => !isControlStationName(p.name));
      }

      const beacons: BeaconEntry[] = cornerPoints.map((p, idx) => {
        const ghana = p.eastingFt && p.northingFt ? { eastingFt: p.eastingFt, northingFt: p.northingFt } : wgs84ToGhanaGrid(p.lat, p.lon);
        return {
          id: p.id,
          name: p.name.includes('/') || p.name.includes('SGGA') ? p.name : `SGGA.C3335/26/${idx + 1}`,
          lat: p.lat,
          lon: p.lon,
          eastingFt: ghana.eastingFt,
          northingFt: ghana.northingFt,
        };
      });

      // Calculate Tie Line from Control Point (if provided) to First Corner Beacon
      const tieLines = [...(config.tieLines || [])];
      if (controlPt && beacons.length > 0) {
        const ctrlGhana = controlPt.eastingFt && controlPt.northingFt ? { eastingFt: controlPt.eastingFt, northingFt: controlPt.northingFt } : wgs84ToGhanaGrid(controlPt.lat, controlPt.lon);
        const firstB = beacons[0];
        const bearingDist = calculateBearingAndDistance(
          ctrlGhana.eastingFt,
          ctrlGhana.northingFt,
          firstB.eastingFt,
          firstB.northingFt
        );

        tieLines[0] = {
          id: 'tie_1',
          beaconFrom: controlPt.name,
          northingX: ctrlGhana.northingFt,
          eastingY: ctrlGhana.eastingFt,
          bearingDeg: bearingDist.bearingDeg,
          bearingMin: bearingDist.bearingMin,
          distanceFt: bearingDist.distanceFt,
          beaconTo: firstB.name,
        };
      }

      const targetInterval = importGridInterval || 1000;
      const autoGrid = computeGridBoundsForPaperAndScale(
        beacons,
        importPaperSize,
        importScaleRatio,
        targetInterval
      );

      const defaultTableRows = beacons.length + (controlPt ? tieLines.length : (config.tieLines?.length || 1));
      const estimatedTableHeight = Math.min(220, Math.max(130, 45 + defaultTableRows * 17));
      const assignedDefaultMarginTop = Math.max(165, estimatedTableHeight + 25);

      handleUpdateConfig({
        paperSize: importPaperSize,
        scaleRatio: importScaleRatio,
        scaleText: `Scale 1 : ${importScaleRatio.toLocaleString()}`,
        gridInterval: targetInterval,
        beacons,
        tieLines: controlPt ? tieLines : config.tieLines,
        controlPoint: controlPt ? {
          id: controlPt.id || `ctrl_${Date.now()}`,
          name: controlPt.name,
          northingFt: controlPt.northingFt ?? 0,
          eastingFt: controlPt.eastingFt ?? 0,
          lat: controlPt.lat ?? 0,
          lon: controlPt.lon ?? 0,
          role: 'control',
        } : config.controlPoint,
        closurePoint: closurePt ? {
          id: closurePt.id || `closure_${Date.now()}`,
          name: closurePt.name,
          northingFt: closurePt.northingFt ?? 0,
          eastingFt: closurePt.eastingFt ?? 0,
          lat: closurePt.lat ?? 0,
          lon: closurePt.lon ?? 0,
          role: 'closure',
        } : config.closurePoint,
        eastingMin: autoGrid.eastingMin,
        eastingMax: autoGrid.eastingMax,
        northingMin: autoGrid.northingMin,
        northingMax: autoGrid.northingMax,
        gridMarginTop: config.gridMarginTop ?? assignedDefaultMarginTop,
        layoutShiftX: 0,
        layoutShiftY: 0,
        tablePosition: undefined,
        tableCustomWidth: undefined,
        tableCustomScale: undefined,
        northArrowPosition: undefined,
      });

      onDatasetParsed?.(parsedDataset);
      setImportSuccess(`Successfully imported ${beacons.length} beacons onto ${importPaperSize} Canvas!`);
      setTimeout(() => {
        setShowCsvImportModal(false);
        setImportSuccess(null);
      }, 700);
    } catch (err: any) {
      setImportError(err.message || 'Failed to parse CSV coordinates.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setImportCsvText(text);
      }
    };
    reader.readAsText(file);
  };

  // INQUIRY TOOL HANDLERS
  const addInquiryLog = (type: InquiryMode, title: string, content: string, details?: string) => {
    const newLog: InquiryLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      timestamp: new Date().toLocaleTimeString(),
      type,
      title,
      content,
      details,
    };
    setInquiryLogs((prev) => [newLog, ...prev]);
  };

  // Map canvas coordinate projection helpers for Inquiry tool clicks
  const { mapBoxWidth, mapBoxHeight, scaleFactor } = useMemo(
    () => getMapBoxDimensionsForPaper(config.paperSize),
    [config.paperSize]
  );
  const layoutShiftX = config.layoutShiftX || 0;
  const layoutShiftY = config.layoutShiftY || 0;
  const defaultTableRows = (config.beacons?.length || 4) + (config.tieLines?.length || 1) + (config.customRows?.length || 0);
  const estimatedTableHeight = Math.min(220, Math.max(130, 45 + defaultTableRows * 17));
  const assignedDefaultMarginTop = Math.max(165, estimatedTableHeight + 25);
  const baseMarginTop = config.gridMarginTop !== undefined ? config.gridMarginTop : assignedDefaultMarginTop;
  const baseMarginBottom = config.gridMarginBottom !== undefined ? config.gridMarginBottom : 40;
  const baseMarginLeft = config.gridMarginLeft !== undefined ? config.gridMarginLeft : 60;
  const baseMarginRight = config.gridMarginRight !== undefined ? config.gridMarginRight : 60;

  const gridMarginLeft = Math.max(10, baseMarginLeft + layoutShiftX);
  const gridMarginRight = Math.max(10, baseMarginRight - layoutShiftX);
  const gridMarginTop = Math.max(15, baseMarginTop + layoutShiftY);
  const gridInfo = useMemo(() => getGridLinesForPaperSize(config), [
    config.paperSize,
    config.eastingMin,
    config.eastingMax,
    config.northingMin,
    config.northingMax,
    config.gridInterval,
  ]);

  // Isotropic square grid layout computation
  const layout = useMemo(() => {
    return computeCadastralCanvasLayout(config, gridInfo, mapBoxWidth, mapBoxHeight);
  }, [config, gridInfo, mapBoxWidth, mapBoxHeight]);

  const {
    gridLeft,
    gridTop,
    gridRight,
    gridBottom,
    gridInnerWidth,
    gridInnerHeight,
    toSvgX,
    toSvgY,
    fromSvgX,
    fromSvgY,
  } = layout;

  const fromSvgCoords = (svgX: number, svgY: number): { eastingFt: number; northingFt: number } => {
    return {
      eastingFt: Math.round(fromSvgX(svgX) * 10) / 10,
      northingFt: Math.round(fromSvgY(svgY) * 10) / 10,
    };
  };

  const handleInquiryPointSelect = (rawPt: InquiryPoint) => {
    if (inquiryMode === 'none') return;

    let screenX = rawPt.screenX;
    let screenY = rawPt.screenY;
    if ((screenX === undefined || screenY === undefined) && printRef.current) {
      const mapSvg = document.getElementById('cadastral-map-svg');
      if (mapSvg) {
        const mapRect = mapSvg.getBoundingClientRect();
        const sheetRect = printRef.current.getBoundingClientRect();
        screenX = (rawPt.svgX * mapRect.width) / mapBoxWidth + (mapRect.left - sheetRect.left);
        screenY = (rawPt.svgY * mapRect.height) / mapBoxHeight + (mapRect.top - sheetRect.top);
      }
    }

    const sheetRect = printRef.current?.getBoundingClientRect();
    const sheetXmm = rawPt.sheetXmm ?? (screenX !== undefined && sheetRect && sheetRect.width > 0 ? (screenX / sheetRect.width) * paperDim.widthMm : 0);
    const sheetYmm = rawPt.sheetYmm ?? (screenY !== undefined && sheetRect && sheetRect.height > 0 ? (screenY / sheetRect.height) * paperDim.heightMm : 0);

    const pt: InquiryPoint = {
      ...rawPt,
      screenX,
      screenY,
      sheetXmm,
      sheetYmm,
    };

    if (inquiryMode === 'coordinate') {
      const matchedBeacon = config.beacons.find(
        (b) => Math.abs(b.eastingFt - pt.eastingFt) < 1 && Math.abs(b.northingFt - pt.northingFt) < 1
      );

      const tableMatch = matchedBeacon
        ? `Matched Table Beacon: ${matchedBeacon.name} (E: ${matchedBeacon.eastingFt.toFixed(2)} ft, N: ${matchedBeacon.northingFt.toFixed(2)} ft)`
        : `Location on Sheet / Layout: Easting = ${pt.eastingFt.toFixed(2)} ft, Northing = ${pt.northingFt.toFixed(2)} ft`;

      const sheetPosStr = pt.sheetXmm !== undefined && pt.sheetYmm !== undefined
        ? `\nSheet Position: X = ${pt.sheetXmm.toFixed(1)} mm, Y = ${pt.sheetYmm.toFixed(1)} mm (${config.paperSize} layout)`
        : '';

      addInquiryLog(
        'coordinate',
        `Coordinates at ${pt.label}`,
        `EASTING (Y): ${pt.eastingFt.toFixed(2)} ft  |  NORTHING (X): ${pt.northingFt.toFixed(2)} ft${sheetPosStr}`,
        tableMatch
      );
      setClickedInquiryPoints([pt]);
      return;
    }

    if (inquiryMode === 'distance') {
      const nextPoints = [...clickedInquiryPoints, pt];
      if (nextPoints.length === 1) {
        setClickedInquiryPoints(nextPoints);
        addInquiryLog(
          'distance',
          `Point 1 Selected: ${pt.label}`,
          `E: ${pt.eastingFt.toFixed(2)} ft, N: ${pt.northingFt.toFixed(2)} ft. Click 2nd point, neatline, or layout edge to measure.`
        );
      } else if (nextPoints.length >= 2) {
        const p1 = nextPoints[0];
        const p2 = nextPoints[1];
        const { distanceFt, bearingFormatted } = calculateBearingAndDistance(
          p1.eastingFt,
          p1.northingFt,
          p2.eastingFt,
          p2.northingFt
        );

        const activeScale = config.scaleRatio || 2500;
        const distM = distanceFt * 0.3048;
        const paperMm = (distM / activeScale) * 1000;
        const paperIn = paperMm / 25.4;

        const dEFt = Math.abs(p2.eastingFt - p1.eastingFt);
        const dNFt = Math.abs(p2.northingFt - p1.northingFt);
        const dEMm = (dEFt * 0.3048 / activeScale) * 1000;
        const dNMm = (dNFt * 0.3048 / activeScale) * 1000;

        const isGridInterval =
          Math.abs(distanceFt - 1000) < 5 ||
          Math.abs(distanceFt - 500) < 5 ||
          Math.abs(distanceFt - 2000) < 5;

        let contextDesc = '';
        if (isGridInterval) {
          contextDesc = `Grid Check Verified: Distance matches standard ${Math.round(distanceFt)} ft Grid Interval!`;
        } else if (p1.label.includes('Sheet') || p2.label.includes('Sheet') || p1.label.includes('Neatline') || p2.label.includes('Neatline') || p1.label.includes('Border') || p2.label.includes('Border')) {
          contextDesc = `Layout Sheet Measurement: Full paper size ${paperMm.toFixed(1)} mm (${paperIn.toFixed(2)} in) on ${config.paperSize} sheet.`;
        } else {
          contextDesc = `Plot / Object Check: Compare with Boundary Schedule table.`;
        }

        addInquiryLog(
          'distance',
          `Distance: ${p1.label} → ${p2.label}`,
          `Ground Distance = ${distanceFt.toFixed(1)} ft (${distM.toFixed(1)} m) | Bearing = ${bearingFormatted}\nLayout / Paper Size = ${paperMm.toFixed(1)} mm (${paperIn.toFixed(2)} in) | ΔWidth = ${dEMm.toFixed(1)} mm, ΔHeight = ${dNMm.toFixed(1)} mm`,
          contextDesc
        );
        setClickedInquiryPoints(nextPoints.slice(0, 2));
      }
      return;
    }

    if (inquiryMode === 'area') {
      const nextPoints = [...clickedInquiryPoints, pt];
      // Check if user clicked back on the first point to close polygon
      if (
        nextPoints.length >= 3 &&
        Math.abs(pt.svgX - nextPoints[0].svgX) < 14 &&
        Math.abs(pt.svgY - nextPoints[0].svgY) < 14
      ) {
        const polyPts = nextPoints.slice(0, -1);
        const polyArea = calculateParcelArea(polyPts);
        const activeScale = config.scaleRatio || 2500;
        const paperAreaMm2 = (polyArea.sqMeters / (activeScale * activeScale)) * 1_000_000;

        addInquiryLog(
          'area',
          `Polygon Area (${polyPts.length} Corners Closed)`,
          `Ground Area = ${polyArea.acres.toFixed(3)} Acres | ${polyArea.hectares.toFixed(3)} Ha | ${polyArea.sqFt.toLocaleString()} Sq. Ft (${polyArea.sqMeters.toLocaleString()} m²)\nLayout Sheet Area = ${Math.round(paperAreaMm2).toLocaleString()} mm² (${(paperAreaMm2 / 100).toFixed(1)} cm²)`,
          `Computed directly from closed polygon perimeter sequence across canvas and layout.`
        );
        setClickedInquiryPoints([]);
        return;
      }

      setClickedInquiryPoints(nextPoints);
      if (nextPoints.length >= 3) {
        const tempArea = calculateParcelArea(nextPoints);
        addInquiryLog(
          'area',
          `Area Polygon: ${nextPoints.length} points`,
          `Current Intermediate Ground Area: ${tempArea.acres.toFixed(3)} Acres (${tempArea.sqFt.toLocaleString()} sq ft). Click first corner to close.`
        );
      } else {
        addInquiryLog(
          'area',
          `Point ${nextPoints.length} Selected: ${pt.label}`,
          `E: ${pt.eastingFt.toFixed(2)} ft, N: ${pt.northingFt.toFixed(2)} ft`
        );
      }
      return;
    }

    if (inquiryMode === 'volume') {
      const nextPoints = [...clickedInquiryPoints, pt];
      setClickedInquiryPoints(nextPoints);
      if (nextPoints.length >= 3) {
        const polyArea = calculateParcelArea(nextPoints);
        const avgElev = 25.0; // Sample elevation if dataset doesn't provide per-point elevation
        const heightDiff = Math.abs(avgElev - datumElevation);
        const volumeCuFt = polyArea.sqFt * heightDiff;
        const volumeCuYd = volumeCuFt / 27; // 1 cu yd = 27 cu ft
        const volumeCuM = volumeCuFt * 0.0283168;

        addInquiryLog(
          'volume',
          `Volume Analysis (${nextPoints.length} Corners, Datum: ${datumElevation} ft)`,
          `Plan Area = ${polyArea.sqFt.toLocaleString()} sq ft | Height Diff = ${heightDiff.toFixed(2)} ft\nVolume = ${Math.round(volumeCuYd).toLocaleString()} Cu. Yards (${Math.round(volumeCuM).toLocaleString()} m³ / ${Math.round(volumeCuFt).toLocaleString()} ft³)`,
          `Earthwork Cut/Fill calculation against specified datum.`
        );
      }
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>, snapTarget?: SnapTarget | null) => {
    if (inquiryMode === 'none') return;

    if (snapTarget) {
      handleInquiryPointSelect({
        id: `snap_${snapTarget.type}_${Date.now()}`,
        label: snapTarget.label,
        eastingFt: snapTarget.eastingFt,
        northingFt: snapTarget.northingFt,
        svgX: snapTarget.svgX,
        svgY: snapTarget.svgY,
      });
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = mapBoxWidth / rect.width;
    const scaleY = mapBoxHeight / rect.height;
    const svgX = (e.clientX - rect.left) * scaleX;
    const svgY = (e.clientY - rect.top) * scaleY;

    const { eastingFt, northingFt } = fromSvgCoords(svgX, svgY);
    handleInquiryPointSelect({
      id: `pt_${Date.now()}`,
      label: `Pt(${Math.round(eastingFt)}, ${Math.round(northingFt)})`,
      eastingFt,
      northingFt,
      svgX,
      svgY,
    });
  };

  const handleBeaconClick = (beacon: BeaconEntry, e: React.MouseEvent) => {
    if (inquiryMode === 'none') return;
    e.stopPropagation();
    handleInquiryPointSelect({
      id: beacon.id,
      label: beacon.name,
      eastingFt: beacon.eastingFt,
      northingFt: beacon.northingFt,
      svgX: toSvgX(beacon.eastingFt),
      svgY: toSvgY(beacon.northingFt),
    });
  };

  // Full-Sheet Inquiry handlers: mouse movements and clicks over the entire layout sheet
  const handleSheetInquiryMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (inquiryMode === 'none' || !printRef.current) return;
    const sheetRect = printRef.current.getBoundingClientRect();
    const screenX = e.clientX - sheetRect.left;
    const screenY = e.clientY - sheetRect.top;

    const mapSvg = document.getElementById('cadastral-map-svg');
    let svgX = screenX;
    let svgY = screenY;
    if (mapSvg) {
      const mapRect = mapSvg.getBoundingClientRect();
      svgX = (e.clientX - mapRect.left) * (mapBoxWidth / mapRect.width);
      svgY = (e.clientY - mapRect.top) * (mapBoxHeight / mapRect.height);
    }

    const { eastingFt, northingFt } = fromSvgCoords(svgX, svgY);
    const sheetXmm = (screenX / sheetRect.width) * paperDim.widthMm;
    const sheetYmm = (screenY / sheetRect.height) * paperDim.heightMm;

    setSheetHoverPos({ screenX, screenY, svgX, svgY, eastingFt, northingFt });

    if (snapSettings.enabled) {
      const tol = snapSettings.tolerance || 18;
      const candidates: {
        screenX: number;
        screenY: number;
        svgX: number;
        svgY: number;
        eastingFt: number;
        northingFt: number;
        label: string;
        dist: number;
        sheetXmm?: number;
        sheetYmm?: number;
      }[] = [];

      // 1. Layout Sheet Outer Corners
      const sheetCorners = [
        { sx: 0, sy: 0, label: 'Layout Sheet Top-Left Corner', xmm: 0, ymm: 0 },
        { sx: sheetRect.width, sy: 0, label: 'Layout Sheet Top-Right Corner', xmm: paperDim.widthMm, ymm: 0 },
        { sx: 0, sy: sheetRect.height, label: 'Layout Sheet Bottom-Left Corner', xmm: 0, ymm: paperDim.heightMm },
        { sx: sheetRect.width, sy: sheetRect.height, label: 'Layout Sheet Bottom-Right Corner', xmm: paperDim.widthMm, ymm: paperDim.heightMm },
      ];
      for (const sc of sheetCorners) {
        const d = Math.hypot(screenX - sc.sx, screenY - sc.sy);
        if (d <= tol) {
          let cSvgX = svgX;
          let cSvgY = svgY;
          if (mapSvg) {
            const mapRect = mapSvg.getBoundingClientRect();
            cSvgX = (sheetRect.left + sc.sx - mapRect.left) * (mapBoxWidth / mapRect.width);
            cSvgY = (sheetRect.top + sc.sy - mapRect.top) * (mapBoxHeight / mapRect.height);
          }
          const ground = fromSvgCoords(cSvgX, cSvgY);
          candidates.push({
            screenX: sc.sx,
            screenY: sc.sy,
            svgX: cSvgX,
            svgY: cSvgY,
            eastingFt: ground.eastingFt,
            northingFt: ground.northingFt,
            label: sc.label,
            dist: d,
            sheetXmm: sc.xmm,
            sheetYmm: sc.ymm,
          });
        }
      }

      // 2. Layout Sheet Borders (Top, Bottom, Left, Right)
      if (Math.abs(screenY) <= tol) {
        candidates.push({
          screenX,
          screenY: 0,
          svgX,
          svgY: mapSvg ? (sheetRect.top - mapSvg.getBoundingClientRect().top) * (mapBoxHeight / mapSvg.getBoundingClientRect().height) : 0,
          eastingFt,
          northingFt: fromSvgCoords(svgX, mapSvg ? (sheetRect.top - mapSvg.getBoundingClientRect().top) * (mapBoxHeight / mapSvg.getBoundingClientRect().height) : 0).northingFt,
          label: 'Layout Sheet Top Border',
          dist: Math.abs(screenY) + 2,
          sheetXmm,
          sheetYmm: 0,
        });
      }
      if (Math.abs(screenY - sheetRect.height) <= tol) {
        candidates.push({
          screenX,
          screenY: sheetRect.height,
          svgX,
          svgY: mapSvg ? (sheetRect.bottom - mapSvg.getBoundingClientRect().top) * (mapBoxHeight / mapSvg.getBoundingClientRect().height) : mapBoxHeight,
          eastingFt,
          northingFt: fromSvgCoords(svgX, mapSvg ? (sheetRect.bottom - mapSvg.getBoundingClientRect().top) * (mapBoxHeight / mapSvg.getBoundingClientRect().height) : mapBoxHeight).northingFt,
          label: 'Layout Sheet Bottom Border',
          dist: Math.abs(screenY - sheetRect.height) + 2,
          sheetXmm,
          sheetYmm: paperDim.heightMm,
        });
      }
      if (Math.abs(screenX) <= tol) {
        candidates.push({
          screenX: 0,
          screenY,
          svgX: mapSvg ? (sheetRect.left - mapSvg.getBoundingClientRect().left) * (mapBoxWidth / mapSvg.getBoundingClientRect().width) : 0,
          svgY,
          eastingFt: fromSvgCoords(mapSvg ? (sheetRect.left - mapSvg.getBoundingClientRect().left) * (mapBoxWidth / mapSvg.getBoundingClientRect().width) : 0, svgY).eastingFt,
          northingFt,
          label: 'Layout Sheet Left Border',
          dist: Math.abs(screenX) + 2,
          sheetXmm: 0,
          sheetYmm,
        });
      }
      if (Math.abs(screenX - sheetRect.width) <= tol) {
        candidates.push({
          screenX: sheetRect.width,
          screenY,
          svgX: mapSvg ? (sheetRect.right - mapSvg.getBoundingClientRect().left) * (mapBoxWidth / mapSvg.getBoundingClientRect().width) : mapBoxWidth,
          svgY,
          eastingFt: fromSvgCoords(mapSvg ? (sheetRect.right - mapSvg.getBoundingClientRect().left) * (mapBoxWidth / mapSvg.getBoundingClientRect().width) : mapBoxWidth, svgY).eastingFt,
          northingFt,
          label: 'Layout Sheet Right Border',
          dist: Math.abs(screenX - sheetRect.width) + 2,
          sheetXmm: paperDim.widthMm,
          sheetYmm,
        });
      }

      // 3. Inner Map Objects (Beacons, Grid, Neatlines, Midpoints)
      const mapSnap = findNearestSnapTarget(svgX, svgY, config, gridInfo, layout, snapSettings);
      if (mapSnap && mapSvg) {
        const mapRect = mapSvg.getBoundingClientRect();
        const mapScreenX = (mapSnap.svgX * mapRect.width) / mapBoxWidth + (mapRect.left - sheetRect.left);
        const mapScreenY = (mapSnap.svgY * mapRect.height) / mapBoxHeight + (mapRect.top - sheetRect.top);
        const d = Math.hypot(screenX - mapScreenX, screenY - mapScreenY);
        if (d <= tol) {
          candidates.push({
            screenX: mapScreenX,
            screenY: mapScreenY,
            svgX: mapSnap.svgX,
            svgY: mapSnap.svgY,
            eastingFt: mapSnap.eastingFt,
            northingFt: mapSnap.northingFt,
            label: mapSnap.label,
            dist: d,
            sheetXmm: (mapScreenX / sheetRect.width) * paperDim.widthMm,
            sheetYmm: (mapScreenY / sheetRect.height) * paperDim.heightMm,
          });
        }
      }

      if (candidates.length > 0) {
        candidates.sort((a, b) => a.dist - b.dist);
        setActiveSheetSnap(candidates[0]);
      } else {
        setActiveSheetSnap(null);
      }
    } else {
      setActiveSheetSnap(null);
    }
  };

  const handleSheetInquiryMouseLeave = () => {
    setActiveSheetSnap(null);
    setSheetHoverPos(null);
  };

  const handleSheetInquiryClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (inquiryMode === 'none' || !printRef.current) return;
    const sheetRect = printRef.current.getBoundingClientRect();
    const screenX = e.clientX - sheetRect.left;
    const screenY = e.clientY - sheetRect.top;

    const sheetXmm = (screenX / sheetRect.width) * paperDim.widthMm;
    const sheetYmm = (screenY / sheetRect.height) * paperDim.heightMm;

    if (activeSheetSnap) {
      handleInquiryPointSelect({
        id: `snap_${Date.now()}`,
        label: activeSheetSnap.label,
        eastingFt: activeSheetSnap.eastingFt,
        northingFt: activeSheetSnap.northingFt,
        svgX: activeSheetSnap.svgX,
        svgY: activeSheetSnap.svgY,
        screenX: activeSheetSnap.screenX,
        screenY: activeSheetSnap.screenY,
        sheetXmm: activeSheetSnap.sheetXmm ?? sheetXmm,
        sheetYmm: activeSheetSnap.sheetYmm ?? sheetYmm,
      });
      return;
    }

    const mapSvg = document.getElementById('cadastral-map-svg');
    let svgX = screenX;
    let svgY = screenY;
    if (mapSvg) {
      const mapRect = mapSvg.getBoundingClientRect();
      svgX = (e.clientX - mapRect.left) * (mapBoxWidth / mapRect.width);
      svgY = (e.clientY - mapRect.top) * (mapBoxHeight / mapRect.height);
    }

    const { eastingFt, northingFt } = fromSvgCoords(svgX, svgY);
    handleInquiryPointSelect({
      id: `pt_${Date.now()}`,
      label: `Sheet Pt(${Math.round(sheetXmm)}mm, ${Math.round(sheetYmm)}mm)`,
      eastingFt,
      northingFt,
      svgX,
      svgY,
      screenX,
      screenY,
      sheetXmm,
      sheetYmm,
    });
  };

  // Export handlers
  const handlePrint = () => {
    const currentPaper = config.paperSize || 'A4';
    const paperInfo = getPaperDimensions(currentPaper);

    // Inject dynamic @page style for browser print dialog matching exact paper size
    const printStyleId = 'cadastral-dynamic-print-style';
    let styleEl = document.getElementById(printStyleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = printStyleId;
      document.head.appendChild(styleEl);
    }
    styleEl.innerHTML = `
      @page {
        size: ${currentPaper} portrait;
        margin: 0;
      }
      @media print {
        html, body {
          width: ${paperInfo.widthMm}mm !important;
          height: ${paperInfo.heightMm}mm !important;
        }
        #cadastral-print-sheet {
          width: ${paperInfo.widthMm}mm !important;
          height: ${paperInfo.heightMm}mm !important;
          min-width: ${paperInfo.widthMm}mm !important;
          min-height: ${paperInfo.heightMm}mm !important;
          max-width: ${paperInfo.widthMm}mm !important;
          max-height: ${paperInfo.heightMm}mm !important;
        }
      }
    `;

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

  const handleExportDXF = () => {
    setCadExportFormat('dxf');
    setShowCadExportModal(true);
  };

  const handleExportDWG = () => {
    setCadExportFormat('dwg');
    setShowCadExportModal(true);
  };

  const handleTriggerBackToCsv = () => {
    const exportPoints: any[] = [];
    if (config.controlPoint) {
      exportPoints.push({
        id: config.controlPoint.id || `ctrl_pt_${Date.now()}_0`,
        northing: config.controlPoint.northingFt.toFixed(2),
        easting: config.controlPoint.eastingFt.toFixed(2),
        label: config.controlPoint.name,
        role: 'control',
      });
    }
    if (config.beacons && config.beacons.length > 0) {
      config.beacons.forEach((b, idx) => {
        exportPoints.push({
          id: b.id || `corner_pt_${Date.now()}_${idx + 1}`,
          northing: b.northingFt.toFixed(2),
          easting: b.eastingFt.toFixed(2),
          label: b.name,
          role: 'corner',
        });
      });
    }
    if (config.closurePoint) {
      exportPoints.push({
        id: config.closurePoint.id || `closure_pt_${Date.now()}_99`,
        northing: config.closurePoint.northingFt.toFixed(2),
        easting: config.closurePoint.eastingFt.toFixed(2),
        label: config.closurePoint.name,
        role: 'closure',
      });
    }

    if (onBackToCsvImport) {
      onBackToCsvImport(exportPoints, config.paperSize, config.scaleRatio);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-paper={config.paperSize || 'A4'}
      className="cadastral-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="cadastral-modal-container bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-6xl max-h-[96vh] flex flex-col shadow-2xl overflow-hidden">
        {/* ========================================================================= */}
        {/* FUSED UNIFIED CADASTRAL HEADER (Fixed at top, never moves or hides on scroll) */}
        {/* ========================================================================= */}
        <header className="no-print flex-shrink-0 bg-slate-950 border-b border-slate-800 select-none shadow-md z-40">
          {/* Header Row 1: Brand, Version & Primary Action Menus */}
          <div className="px-3 sm:px-4 py-2 border-b border-slate-800/80 flex items-center justify-between gap-2.5">
            {/* Left: Brand, Heading, Version Badge & Hints */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center font-bold shadow-sm shadow-amber-500/20 flex-shrink-0">
                <Compass className="w-4 h-4" />
              </div>
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <h2 className="font-serif text-sm sm:text-base font-bold text-slate-100 tracking-tight whitespace-nowrap">
                  Cadastral Plan Generator
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-amber-500/25 text-amber-300 border border-amber-500/40 shadow-sm">
                  v3.3.5
                </span>
                <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  EPSG:2136
                </span>
                <span className="hidden lg:inline-flex px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 items-center gap-1">
                  <Edit3 className="w-2.5 h-2.5" /> Double-Click Text to Edit
                </span>
              </div>
            </div>

            {/* Right: Primary Menu Action Items */}
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {/* Back to CSV Import (Reassign roles in Statutory Site Plan Generator) */}
              <button
                type="button"
                onClick={handleTriggerBackToCsv}
                className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 hover:text-cyan-100 border border-cyan-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
                title="Return to CSV Import & Point Roles to reassign control point, closure point, or edit coordinates without re-uploading"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-400 hidden xs:inline" />
                <span>Back to CSV Import</span>
              </button>

              {/* CSV Import (Opens CSV Import & Point Roles screen directly) */}
              <button
                type="button"
                onClick={handleTriggerBackToCsv}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 hover:text-emerald-100 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
                title="Import survey coordinates from CSV and assign point roles"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">CSV Import</span>
              </button>

              {onOpenUserGuide && (
                <button
                  type="button"
                  onClick={onOpenUserGuide}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Open Interactive User Guide (Cadastral Sheet Tips)"
                >
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Guide</span>
                </button>
              )}

              <button
                type="button"
                onClick={handlePrint}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Print Cadastral Plan"
              >
                <Printer className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Print</span>
              </button>

              <button
                type="button"
                onClick={handleExportDXF}
                className="px-2.5 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 hover:text-cyan-200 border border-cyan-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                title="Save as standard AutoCAD DXF"
              >
                <FileCode className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Save as DXF</span>
              </button>

              <button
                type="button"
                onClick={handleExportDWG}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Export AutoCAD Drawing (DWG)"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden md:inline">DWG</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={isExporting}
                className="px-2.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm disabled:opacity-50"
                title="Export high-resolution PNG image"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'PNG'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-red-600 transition-colors cursor-pointer group shadow-sm ml-1"
                title="Close Cadastral Plan Generator (Esc)"
                aria-label="Close Cadastral Plan Generator"
              >
                <X className="w-4 h-4 transition-transform group-hover:scale-110" />
              </button>
            </div>
          </div>

          {/* Header Row 2: Menu Bar with Navigation Tabs, Canvas Setup & Live View Controls */}
          <div className="px-3 sm:px-4 py-1.5 bg-slate-900/95 flex flex-wrap items-center justify-between gap-2">
            {/* Left Menu Items: Undo/Redo, Paper Size, Navigation Tabs */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Undo / Redo & Grid Lock */}
              <div className="flex items-center bg-slate-950/80 rounded-xl p-0.5 border border-slate-800 gap-0.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title={`Undo last change (${history.length} available) [Ctrl+Z]`}
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={future.length === 0}
                  className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title={`Redo change (${future.length} available) [Ctrl+Y]`}
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>

                <div className="w-[1px] h-3.5 bg-slate-800 mx-0.5" />

                <button
                  type="button"
                  onClick={() => handleUpdateConfig({ isGridLocked: !config.isGridLocked })}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer ${
                    config.isGridLocked
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title={config.isGridLocked ? 'Grid values & frame are LOCKED' : 'Grid values & frame unlocked'}
                >
                  {config.isGridLocked ? <Lock className="w-3 h-3 text-slate-950" /> : <Unlock className="w-3 h-3 text-slate-400" />}
                  <span className="hidden xl:inline">{config.isGridLocked ? 'Locked' : 'Lock'}</span>
                </button>
              </div>

              {/* Canvas Paper Size Selection Menu (A4 to A0) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowPaperMenu(!showPaperMenu)}
                  className="px-2.5 py-1 rounded-xl text-xs font-mono font-bold bg-slate-950/80 hover:bg-slate-800 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                  title="Select Canvas Size (A4 to A0)"
                >
                  <Grid className="w-3.5 h-3.5 text-amber-400" />
                  <span>{config.paperSize || 'A4'} Canvas</span>
                  <span className="text-[10px] text-amber-400/80 font-normal hidden sm:inline">
                    ({PAPER_SIZES.find((p) => p.id === (config.paperSize || 'A4'))?.gridDesc})
                  </span>
                  <ChevronDown className={`w-3 h-3 text-amber-400 transition-transform ${showPaperMenu ? 'rotate-180' : ''}`} />
                </button>

                {showPaperMenu && (
                  <div
                    className="absolute left-0 mt-1.5 w-56 bg-slate-900/95 border border-slate-700/90 rounded-2xl p-1.5 shadow-2xl z-50 backdrop-blur-md animate-in fade-in zoom-in-95 duration-100"
                    onMouseLeave={() => setShowPaperMenu(false)}
                  >
                    <div className="px-2.5 py-1 text-[10px] font-mono uppercase text-slate-400 font-bold border-b border-slate-800">
                      Canvas Paper Size
                    </div>
                    <div className="space-y-0.5 mt-1">
                      {PAPER_SIZES.map((paper) => {
                        const isSelected = (config.paperSize || 'A4') === paper.id;
                        return (
                          <button
                            key={paper.id}
                            type="button"
                            onClick={() => {
                              handleAutoCenterGrid(config.gridInterval, config.scaleRatio, paper.id);
                              setShowPaperMenu(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-xl text-xs flex items-center justify-between font-mono transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-amber-500 text-slate-950 font-bold'
                                : 'text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span>{paper.label}</span>
                              <span className={`text-[10px] ${isSelected ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                                {paper.gridDesc}
                              </span>
                            </div>
                            {isSelected && <Check className="w-3.5 h-3.5 text-slate-950 flex-shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="w-[1px] h-4 bg-slate-800 mx-0.5 hidden sm:block" />

              {/* Navigation View Tabs */}
              <div className="flex rounded-xl bg-slate-950/90 p-0.5 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === 'preview'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Plan Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('details')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === 'details'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Titles & Info</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('table')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === 'table'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Plan Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('grid')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === 'grid'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Grid Setup</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('roads')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === 'roads'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Route className="w-3.5 h-3.5" />
                  <span>Roads</span>
                  {config.roads && config.roads.length > 0 && (
                    <span className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      activeTab === 'roads' ? 'bg-slate-900 text-amber-300' : 'bg-slate-800 text-amber-400'
                    }`}>
                      {config.roads.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('diagram')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === 'diagram'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Diagram of Survey</span>
                  {config.controlPoint && (
                    <span className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                      activeTab === 'diagram' ? 'bg-slate-900 text-amber-300' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    }`}>
                      Active
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === 'settings'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Settings & Survey Points / CSV Editor"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Settings</span>
                </button>
              </div>
            </div>

            {/* Right Menu Items: Live Plan Canvas & View Controls (Integrated when activeTab === 'preview') */}
            {activeTab === 'preview' && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Select / Pan Tool Modes */}
                <div className="flex items-center bg-slate-950/90 p-0.5 rounded-lg border border-slate-800 gap-0.5">
                  <button
                    type="button"
                    onClick={() => setToolMode('select')}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                      toolMode === 'select'
                        ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Select Mode: Select elements, move table, beacon labels"
                  >
                    <MousePointer className="w-3 h-3" />
                    <span className="hidden sm:inline">Select</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setToolMode('pan')}
                    className={`px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                      toolMode === 'pan'
                        ? 'bg-cyan-500 text-slate-950 font-extrabold shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Pan Mode: Click and drag anywhere on plan canvas"
                  >
                    <Hand className="w-3 h-3" />
                    <span className="hidden sm:inline">Pan</span>
                  </button>
                </div>

                {/* Snapping Toggle & Config Popover */}
                <div ref={snapPopoverRef} className="relative">
                  <div className="flex items-center bg-slate-950/90 border border-slate-800 rounded-lg p-0.5 gap-0.5">
                    <button
                      type="button"
                      onClick={() => setSnapSettings((prev) => ({ ...prev, enabled: !prev.enabled }))}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                        snapSettings.enabled
                          ? 'bg-emerald-500 text-slate-950 shadow-sm'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Toggle Smart Magnetic Snapping"
                    >
                      <Magnet className={`w-3 h-3 ${snapSettings.enabled ? 'text-slate-950' : 'text-slate-500'}`} />
                      <span>Snap: {snapSettings.enabled ? 'ON' : 'OFF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSnapPopover(!showSnapPopover)}
                      className={`p-1 rounded cursor-pointer transition-colors ${
                        showSnapPopover ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-amber-300'
                      }`}
                      title="Configure Snapping Targets"
                    >
                      <Settings2 className="w-3 h-3" />
                    </button>
                  </div>

                  {showSnapPopover && (
                    <div className="absolute right-0 mt-1.5 w-60 bg-slate-900/95 border border-slate-700/90 rounded-2xl p-2.5 shadow-2xl z-50 backdrop-blur-md animate-in fade-in zoom-in-95 duration-100">
                      <div className="text-[10px] font-mono uppercase text-slate-400 font-bold border-b border-slate-800 pb-1 mb-1.5 flex items-center justify-between">
                        <span>Magnetic Snapping</span>
                        <span className="text-emerald-400">{snapSettings.enabled ? 'Active' : 'Disabled'}</span>
                      </div>
                      <div className="space-y-1">
                        {[
                          { key: 'endpoint', label: 'Endpoint', desc: 'Beacons & ends' },
                          { key: 'midpoint', label: 'Midpoint', desc: 'Segment centers' },
                          { key: 'center', label: 'Center', desc: 'Circular beacons' },
                          { key: 'intersection', label: 'Intersection', desc: 'Crossing lines' },
                          { key: 'perpendicular', label: 'Perpendicular', desc: 'Right angles' },
                          { key: 'grid', label: 'Grid Ticks', desc: '1,000 ft ticks' },
                          { key: 'nearest', label: 'Nearest', desc: 'Closest point' },
                        ].map((item) => {
                          const isChecked = Boolean(snapSettings[item.key as keyof SnapSettings]);
                          return (
                            <label
                              key={item.key}
                              className="flex items-center justify-between px-2 py-1 rounded-lg hover:bg-slate-800/80 cursor-pointer text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) =>
                                    setSnapSettings((prev) => ({ ...prev, [item.key]: e.target.checked }))
                                  }
                                  className="rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
                                />
                                <span className={isChecked ? 'text-slate-200 font-medium' : 'text-slate-400'}>
                                  {item.label}
                                </span>
                              </div>
                              <span className="text-[9px] text-slate-500">{item.desc}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Drag Layout Frame Button */}
                <button
                  type="button"
                  onMouseDown={config.isGridLocked ? undefined : handleLayoutMouseDown}
                  disabled={config.isGridLocked}
                  className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all select-none flex items-center gap-1 shadow-sm ${
                    config.isGridLocked
                      ? 'bg-slate-900/50 text-slate-500 border-slate-800 cursor-not-allowed opacity-60'
                      : draggingElement === 'layout'
                      ? 'bg-amber-500 text-slate-950 border-amber-300 font-extrabold cursor-grabbing'
                      : 'bg-slate-950 text-amber-300 border-amber-500/40 hover:bg-slate-800 cursor-grab'
                  }`}
                  title={config.isGridLocked ? 'Unlock grid to drag layout frame' : 'Click and drag to freely reposition layout frame'}
                >
                  <Move className={`w-3 h-3 ${draggingElement === 'layout' ? 'animate-bounce text-slate-950' : 'text-amber-400'}`} />
                  <span className="hidden xl:inline">{config.isGridLocked ? 'Frame Locked' : 'Drag Frame'}</span>
                </button>

                {/* Display Toggles: Lines, Values, Parcel Fill */}
                <div className="hidden lg:flex items-center gap-1 bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleUpdateConfig({ showGridLines: !config.showGridLines })}
                    className={`px-1.5 py-0.5 rounded font-semibold transition-all cursor-pointer ${
                      config.showGridLines ? 'text-amber-300 bg-slate-800' : 'text-slate-500 hover:text-slate-300'
                    }`}
                    title="Grid Lines"
                  >
                    Lines: {config.showGridLines ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateConfig({ showGridValues: !config.showGridValues })}
                    className={`px-1.5 py-0.5 rounded font-semibold transition-all cursor-pointer ${
                      config.showGridValues ? 'text-cyan-300 bg-slate-800' : 'text-slate-500 hover:text-slate-300'
                    }`}
                    title="Grid Coordinate Values"
                  >
                    Values: {config.showGridValues ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateConfig({ fillParcel: !config.fillParcel })}
                    className={`px-1.5 py-0.5 rounded font-semibold transition-all cursor-pointer ${
                      config.fillParcel ? 'text-pink-300 bg-slate-800' : 'text-slate-500 hover:text-slate-300'
                    }`}
                    title="Parcel Interior Fill"
                  >
                    Fill: {config.fillParcel ? 'Pink' : 'None'}
                  </button>
                </div>

                {/* View Mode Switcher: Plan Sheet vs Diagram vs Side-by-Side */}
                <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-700 text-xs">
                  <button
                    type="button"
                    onClick={() => handleUpdateConfig({ diagramViewMode: 'site-plan' })}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      (config.diagramViewMode || 'site-plan') === 'site-plan'
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Display Standard Plan of Land"
                  >
                    <FileText className="w-3 h-3" />
                    <span>Plan Only</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateConfig({ diagramViewMode: 'diagram', showDiagramOfSurvey: true })}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      config.diagramViewMode === 'diagram'
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Display Diagram of Survey (Not Drawn to Scale)"
                  >
                    <Compass className="w-3 h-3" />
                    <span>Diagram Only</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateConfig({ diagramViewMode: 'side-by-side', showDiagramOfSurvey: true })}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      config.diagramViewMode === 'side-by-side'
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Display Plan Sheet & Diagram of Survey Side-by-Side"
                  >
                    <Layers className="w-3 h-3" />
                    <span>Side-by-Side</span>
                  </button>
                </div>

                {/* Zoom Controls & Reset */}
                <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 gap-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewZoom((prev) => Math.max(0.15, prev - 0.1))}
                    className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3 h-3" />
                  </button>
                  <span className="text-[10px] font-mono font-bold text-amber-300 px-1 select-none min-w-[34px] text-center">
                    {Math.round(previewZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom((prev) => Math.min(3.0, prev + 0.1))}
                    className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(previewFitScale)}
                    className="px-1.5 py-0.5 text-[10px] bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded font-semibold transition-colors cursor-pointer"
                    title="Fit Complete Plan to Screen"
                  >
                    Fit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(1)}
                    className="px-1.5 py-0.5 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded font-semibold transition-colors cursor-pointer"
                    title="100% Scale"
                  >
                    100%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResetLabelOffsets()}
                    className="p-1 hover:bg-slate-800 text-amber-300 hover:text-amber-200 rounded cursor-pointer"
                    title="Reset layout shift & zoom"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEditHints(!showEditHints)}
                    className="text-[10px] underline text-amber-400 hover:text-amber-300 px-1 cursor-pointer hidden xl:inline"
                    title="Toggle edit highlight boxes"
                  >
                    {showEditHints ? 'Hide' : 'Hints'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Screen-Only Diagram Hint (Never Printed) */}
          {activeTab === 'preview' && (config.diagramViewMode === 'diagram' || config.diagramViewMode === 'side-by-side') && (
            <div className="px-4 py-1 bg-amber-500/10 border-t border-amber-500/20 text-amber-300 text-[11px] font-semibold flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2">
                <Compass className="w-3.5 h-3.5 text-amber-400 animate-pulse shrink-0" />
                <span>Interactive Diagram: Click and drag Control Station, Closure Station, Plot, or Beacon Labels to reposition on sheet</span>
              </div>
              <button
                type="button"
                onClick={handleTriggerBackToCsv}
                className="text-[10px] underline text-cyan-300 hover:text-cyan-200 font-bold flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Reassign point roles in CSV Import</span>
              </button>
            </div>
          )}
        </header>

        {/* Modal Body */}
        <div className="cadastral-modal-body flex-1 overflow-y-auto p-3 sm:p-5 bg-slate-950/50">
          {activeTab !== 'preview' && (
            <CadastralPlanForms
              activeTab={activeTab}
              config={config}
              onUpdateConfig={handleUpdateConfig}
              onAutoCenterGrid={handleAutoCenterGrid}
              onAddTableColumn={handleAddTableColumn}
              onRemoveTableColumn={handleRemoveTableColumn}
              onAddTableRow={handleAddTableRow}
              onRemoveTableRow={handleRemoveTableRow}
              onBackToCsvImport={handleTriggerBackToCsv}
            />
          )}

          {/* Cadastral Sheet Preview & Print Container */}
          <div className={`w-full ${activeTab === 'preview' ? 'block' : 'hidden print:block'}`}>
            <div className="w-full flex-1 flex flex-col items-center justify-start min-w-0 overflow-hidden">

                {/* Scrollable / Zoomable / Pannable Viewport */}
                <div
                  ref={previewViewportRef}
                  onWheel={handlePreviewWheel}
                  onMouseDown={toolMode === 'pan' ? handleStartPan : undefined}
                  className={`w-full flex flex-col items-center justify-start overflow-auto relative touch-pan-x touch-pan-y py-2 ${
                    toolMode === 'pan' ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
                  }`}
                >
                  {/* Scalable Container with Pan Translation */}
                  <div
                    style={{
                      transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${previewZoom})`,
                      transformOrigin: 'top center',
                      width: `${paperDim.previewWidthPx}px`,
                      height: `${paperDim.previewHeightPx}px`,
                      marginBottom:
                        previewZoom < 1
                          ? `${-(paperDim.previewHeightPx * (1 - previewZoom))}px`
                          : '16px',
                    }}
                    className="transition-transform duration-75 print:transform-none print:m-0 flex-shrink-0"
                  >
                    {config.diagramViewMode === 'diagram' ? (
                      <div
                        ref={printRef}
                        id="cadastral-print-sheet"
                        data-paper={config.paperSize || 'A4'}
                        style={{
                          width: `${paperDim.previewWidthPx}px`,
                          height: `${paperDim.previewHeightPx}px`,
                        }}
                        className="shadow-2xl relative select-none border border-neutral-300 box-border print:m-0"
                      >
                        <CadastralDiagramOfSurvey
                          config={config}
                          widthPx={paperDim.previewWidthPx}
                          heightPx={paperDim.previewHeightPx}
                          onUpdateConfig={handleUpdateConfig}
                          showEditHints={showEditHints}
                          isStandalone={true}
                        />
                      </div>
                    ) : (
                      <div className={config.diagramViewMode === 'side-by-side' ? 'flex flex-col xl:flex-row items-center gap-6 print:block' : ''}>
                        {/* Printable Standard Cadastral Plan Sheet Container */}
                        <div
                          ref={printRef}
                          id="cadastral-print-sheet"
                          data-paper={config.paperSize || 'A4'}
                          style={{
                            width: `${paperDim.previewWidthPx}px`,
                            height: `${paperDim.previewHeightPx}px`,
                            padding: `${Math.round(24 * scaleFactor)}px`,
                          }}
                          className="bg-white text-black font-serif shadow-2xl relative select-none border border-neutral-300 box-border flex flex-col justify-between"
                        >
                      {/* 1. Master Outer Border with Crisp 2.5px Neatline & Clean Intersecting Margins */}
                      <div
                        style={{
                          borderWidth: `${Math.max(2, Math.round(2.5 * scaleFactor))}px`,
                        }}
                        className="border-black w-full h-full flex flex-col justify-between box-border relative"
                      >
                        {/* Header: Title, Client, Scale, Area, Locality/District/Region */}
                        <CadastralPlanHeader
                          config={config}
                          onUpdateConfig={handleUpdateConfig}
                          showEditHints={showEditHints}
                          customAreaText={customAreaText}
                          onUpdateAreaText={setCustomAreaText}
                          calculatedAreaText={
                            roadAreaBreakdown.innerRoadAcres > 0
                              ? `Net Area = ${roadAreaBreakdown.netAcres.toFixed(2)} Acres Or ${roadAreaBreakdown.netHectares.toFixed(2)} Hectares (Gross: ${roadAreaBreakdown.grossAcres.toFixed(2)} Ac | Road: ${roadAreaBreakdown.innerRoadAcres.toFixed(2)} Ac)`
                              : `Area = ${area.acres.toFixed(2)} Acres Or ${area.hectares.toFixed(2)} Hectares`
                          }
                        />

                        {/* Main Cadastral Map Canvas & 4-Line Grid Intersections */}
                        <div className="relative flex-1 flex flex-col items-center justify-center overflow-visible">
                          <div className="relative overflow-visible" style={{ width: `${mapBoxWidth}px`, height: `${mapBoxHeight}px` }}>
                            <CadastralMapCanvas
                              config={config}
                              showEditHints={showEditHints}
                              onUpdateConfig={handleUpdateConfig}
                              onRenameBeacon={handleRenameBeacon}
                              editingBeaconId={editingBeaconId}
                              setEditingBeaconId={setEditingBeaconId}
                              draggingBeaconId={draggingBeaconId}
                              onLabelMouseDown={handleLabelMouseDown}
                              onNorthArrowMouseDown={handleNorthArrowMouseDown}
                              onLayoutMouseDown={handleLayoutMouseDown}
                              isDraggingLayout={draggingElement === 'layout'}
                              inquiryMode={inquiryMode}
                              clickedInquiryPoints={clickedInquiryPoints}
                              onCanvasClick={handleCanvasClick}
                              onBeaconClick={handleBeaconClick}
                              snapSettings={snapSettings}
                              onUpdateSnapSettings={(updated) => setSnapSettings((prev) => ({ ...prev, ...updated }))}
                            />

                            {/* Plan Data Table Overlay */}
                            <CadastralPlanDataTable
                              config={config}
                              boundarySchedule={boundarySchedule}
                              showEditHints={showEditHints}
                              layoutMetrics={layout}
                              onRenameBeacon={handleRenameBeacon}
                              onAddTableColumn={handleAddTableColumn}
                              onAddTableRow={handleAddTableRow}
                              onUpdateCustomRowCell={handleUpdateCustomRowCell}
                              onUpdateTieLineBeacon={handleUpdateTieLineBeacon}
                              onUpdateTieLineCustomValue={handleUpdateTieLineCustomValue}
                              onUpdateScheduleCustomValue={handleUpdateScheduleCustomValue}
                              onTableMouseDown={handleTableMouseDown}
                              onUpdateConfig={handleUpdateConfig}
                            />
                          </div>
                        </div>

                        {/* Official Cadastral Footer Block */}
                        <CadastralPlanFooter
                          config={config}
                          onUpdateConfig={handleUpdateConfig}
                          showEditHints={showEditHints}
                        />
                      </div>

                      {/* Interactive Full-Sheet Inquiry Overlay (v3.2.5: enables measuring any object, layout border, table, north arrow, roads, or canvas points) */}
                      {inquiryMode !== 'none' && (
                        <svg
                          className="absolute inset-0 w-full h-full z-40 cursor-crosshair no-print pointer-events-auto select-none"
                          onMouseMove={handleSheetInquiryMouseMove}
                          onMouseLeave={handleSheetInquiryMouseLeave}
                          onClick={handleSheetInquiryClick}
                        >
                          <defs>
                            <filter id="inquiryGlow" x="-50%" y="-50%" width="200%" height="200%">
                              <feDropShadow dx="0" dy="1" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.6" />
                            </filter>
                          </defs>

                          {/* 1. Polygon preview for Area and Volume calculation modes */}
                          {(inquiryMode === 'area' || inquiryMode === 'volume') && clickedInquiryPoints.length >= 2 && (
                            <polygon
                              points={[
                                ...clickedInquiryPoints.map((p) => `${p.screenX ?? 0},${p.screenY ?? 0}`),
                                ...(sheetHoverPos ? [`${sheetHoverPos.screenX},${sheetHoverPos.screenY}`] : []),
                              ].join(' ')}
                              fill={inquiryMode === 'area' ? 'rgba(16, 185, 129, 0.18)' : 'rgba(168, 85, 247, 0.18)'}
                              stroke={inquiryMode === 'area' ? '#10b981' : '#a855f7'}
                              strokeWidth="2.5"
                              strokeDasharray="6,4"
                            />
                          )}

                          {/* 2. Rubber-band line for Distance mode (1 point selected, hovering to second point) */}
                          {inquiryMode === 'distance' && clickedInquiryPoints.length === 1 && sheetHoverPos && (
                            <g>
                              <line
                                x1={clickedInquiryPoints[0].screenX ?? 0}
                                y1={clickedInquiryPoints[0].screenY ?? 0}
                                x2={activeSheetSnap ? activeSheetSnap.screenX : sheetHoverPos.screenX}
                                y2={activeSheetSnap ? activeSheetSnap.screenY : sheetHoverPos.screenY}
                                stroke="#f59e0b"
                                strokeWidth="2.5"
                                strokeDasharray="6,4"
                                filter="url(#inquiryGlow)"
                              />
                              {(() => {
                                const p1 = clickedInquiryPoints[0];
                                const curE = activeSheetSnap ? activeSheetSnap.eastingFt : sheetHoverPos.eastingFt;
                                const curN = activeSheetSnap ? activeSheetSnap.northingFt : sheetHoverPos.northingFt;
                                const { distanceFt, bearingFormatted } = calculateBearingAndDistance(
                                  p1.eastingFt,
                                  p1.northingFt,
                                  curE,
                                  curN
                                );
                                const activeScale = config.scaleRatio || 2500;
                                const distM = distanceFt * 0.3048;
                                const paperMm = (distM / activeScale) * 1000;
                                const mx = ((p1.screenX ?? 0) + (activeSheetSnap ? activeSheetSnap.screenX : sheetHoverPos.screenX)) / 2;
                                const my = ((p1.screenY ?? 0) + (activeSheetSnap ? activeSheetSnap.screenY : sheetHoverPos.screenY)) / 2;

                                return (
                                  <g transform={`translate(${mx}, ${my - 14})`}>
                                    <rect
                                      x="-85"
                                      y="-13"
                                      width="170"
                                      height="24"
                                      rx="6"
                                      fill="#0f172a"
                                      stroke="#f59e0b"
                                      strokeWidth="1.5"
                                      opacity="0.95"
                                    />
                                    <text
                                      x="0"
                                      y="3"
                                      textAnchor="middle"
                                      fill="#fbbf24"
                                      fontSize="10"
                                      fontWeight="bold"
                                      fontFamily="ui-monospace, monospace"
                                    >
                                      {distanceFt.toFixed(1)} ft ({paperMm.toFixed(1)} mm)
                                    </text>
                                  </g>
                                );
                              })()}
                            </g>
                          )}

                          {/* 3. Completed Distance measurement line (2 points) */}
                          {inquiryMode === 'distance' && clickedInquiryPoints.length >= 2 && (
                            <g>
                              <line
                                x1={clickedInquiryPoints[0].screenX ?? 0}
                                y1={clickedInquiryPoints[0].screenY ?? 0}
                                x2={clickedInquiryPoints[1].screenX ?? 0}
                                y2={clickedInquiryPoints[1].screenY ?? 0}
                                stroke="#f59e0b"
                                strokeWidth="3"
                                filter="url(#inquiryGlow)"
                              />
                              {(() => {
                                const p1 = clickedInquiryPoints[0];
                                const p2 = clickedInquiryPoints[1];
                                const { distanceFt, bearingFormatted } = calculateBearingAndDistance(
                                  p1.eastingFt,
                                  p1.northingFt,
                                  p2.eastingFt,
                                  p2.northingFt
                                );
                                const activeScale = config.scaleRatio || 2500;
                                const distM = distanceFt * 0.3048;
                                const paperMm = (distM / activeScale) * 1000;
                                const mx = ((p1.screenX ?? 0) + (p2.screenX ?? 0)) / 2;
                                const my = ((p1.screenY ?? 0) + (p2.screenY ?? 0)) / 2;

                                return (
                                  <g transform={`translate(${mx}, ${my - 16})`}>
                                    <rect
                                      x="-105"
                                      y="-14"
                                      width="210"
                                      height="26"
                                      rx="6"
                                      fill="#0f172a"
                                      stroke="#10b981"
                                      strokeWidth="1.5"
                                      opacity="0.95"
                                    />
                                    <text
                                      x="0"
                                      y="3"
                                      textAnchor="middle"
                                      fill="#34d399"
                                      fontSize="10"
                                      fontWeight="bold"
                                      fontFamily="ui-monospace, monospace"
                                    >
                                      {distanceFt.toFixed(1)} ft | {paperMm.toFixed(1)} mm | {bearingFormatted}
                                    </text>
                                  </g>
                                );
                              })()}
                            </g>
                          )}

                          {/* 4. Clicked Inquiry Points Markers with numbering */}
                          {clickedInquiryPoints.map((pt, idx) => {
                            const px = pt.screenX ?? 0;
                            const py = pt.screenY ?? 0;
                            return (
                              <g key={pt.id || idx} transform={`translate(${px}, ${py})`}>
                                <circle r="7.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="2.5" filter="url(#inquiryGlow)" />
                                <circle r="2.5" fill="#0f172a" />
                                <text
                                  x="0"
                                  y="-11"
                                  textAnchor="middle"
                                  fill="#0f172a"
                                  stroke="#ffffff"
                                  strokeWidth="3.5"
                                  paintOrder="stroke"
                                  fontSize="10"
                                  fontWeight="bold"
                                  fontFamily="ui-monospace, monospace"
                                >
                                  {idx + 1}. {pt.label}
                                </text>
                              </g>
                            );
                          })}

                          {/* 5. Live Magnetic Snap Reticle and Tooltip for ANY object on the canvas */}
                          {activeSheetSnap && (
                            <g transform={`translate(${activeSheetSnap.screenX}, ${activeSheetSnap.screenY})`} className="pointer-events-none">
                              <polygon
                                points="0,-9 9,0 0,9 -9,0"
                                fill="none"
                                stroke="#06b6d4"
                                strokeWidth="2.5"
                                filter="url(#inquiryGlow)"
                              />
                              <circle r="3.5" fill="#06b6d4" />
                              <g transform="translate(14, -14)">
                                <rect
                                  x="0"
                                  y="-13"
                                  width={Math.max(120, activeSheetSnap.label.length * 6.8 + 20)}
                                  height="22"
                                  rx="5"
                                  fill="#0f172a"
                                  stroke="#06b6d4"
                                  strokeWidth="1.2"
                                  opacity="0.95"
                                />
                                <text
                                  x="9"
                                  y="2.5"
                                  fill="#67e8f9"
                                  fontSize="10"
                                  fontWeight="bold"
                                  fontFamily="ui-monospace, monospace"
                                >
                                  {activeSheetSnap.label}
                                </text>
                              </g>
                            </g>
                          )}
                        </svg>
                      )}

                      {/* Inquiry Keyboard Prompt & Exit HUD */}
                      {inquiryMode !== 'none' && (
                        <div className="absolute top-3 right-3 z-50 flex items-center gap-2 bg-slate-900/95 backdrop-blur-md border border-amber-500/50 px-3 py-1.5 rounded-xl shadow-xl text-xs select-none no-print">
                          <span className="font-mono text-amber-300 font-bold capitalize">{inquiryMode} Mode</span>
                          <span className="text-slate-600">|</span>
                          <span className="text-slate-300 text-[11px]">
                            Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-amber-400 font-bold">Esc</kbd> to exit or <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-amber-400 font-bold">Enter</kbd> for options
                          </span>
                          <button
                            onClick={() => {
                              setInquiryMode('none');
                              setClickedInquiryPoints([]);
                              setShowInquiryExitPrompt(false);
                            }}
                            className="ml-1 p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white cursor-pointer"
                            title="Exit Tool [Esc]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Exit Options Confirmation Banner */}
                      {showInquiryExitPrompt && inquiryMode !== 'none' && (
                        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-slate-900/98 backdrop-blur-lg border border-amber-500 rounded-2xl p-4 shadow-2xl flex flex-col sm:flex-row items-center gap-3 animate-in fade-in zoom-in-95 text-xs text-slate-100 min-w-[320px] max-w-[95%] no-print">
                          <div className="flex items-center gap-2.5">
                            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                              <Ruler className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold text-sm text-white">
                                Exit {inquiryMode === 'distance' ? 'Distance Measure' : inquiryMode === 'area' ? 'Area Calculation' : inquiryMode === 'coordinate' ? 'Coordinate Generator' : 'Volume Analysis'}?
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Press Enter or click Exit to finish, or Esc to keep measuring.
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 sm:ml-auto">
                            <button
                              onClick={() => setShowInquiryExitPrompt(false)}
                              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                            >
                              Resume (Esc)
                            </button>
                            <button
                              onClick={() => {
                                setInquiryMode('none');
                                setClickedInquiryPoints([]);
                                setShowInquiryExitPrompt(false);
                              }}
                              className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shadow-md cursor-pointer flex items-center gap-1.5"
                            >
                              <span>Exit Tool</span>
                              <kbd className="px-1 py-0.2 rounded bg-amber-600 font-mono text-[9px] text-white">Enter</kbd>
                            </button>
                          </div>
                        </div>
                      )}
                        </div>
                        {config.diagramViewMode === 'side-by-side' && (
                          <div
                            style={{
                              width: `${paperDim.previewWidthPx}px`,
                              height: `${paperDim.previewHeightPx}px`,
                            }}
                            className="shadow-2xl relative select-none border border-neutral-300 box-border print:break-before-page"
                          >
                            <CadastralDiagramOfSurvey
                              config={config}
                              widthPx={paperDim.previewWidthPx}
                              heightPx={paperDim.previewHeightPx}
                              onUpdateConfig={handleUpdateConfig}
                              showEditHints={showEditHints}
                              isStandalone={true}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* INQUIRY & INSPECTION TERMINAL AT BOTTOM */}
            <CadastralInquiryTerminal
              inquiryMode={inquiryMode}
              onSetInquiryMode={setInquiryMode}
              clickedPoints={clickedInquiryPoints}
              onClearPoints={() => setClickedInquiryPoints([])}
              logs={inquiryLogs}
              onClearLogs={() => setInquiryLogs([])}
              isMinimized={isTerminalMinimized}
              onToggleMinimize={() => setIsTerminalMinimized(!isTerminalMinimized)}
              defaultDatumElevation={datumElevation}
              onUpdateDatumElevation={setDatumElevation}
            />
          </div>

        {/* Modal Bottom Footer Actions */}
        <div className="no-print px-6 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
            {exportNotice && (
              <span className="text-amber-400 font-semibold animate-pulse">{exportNotice}</span>
            )}
            {!exportNotice && (
              <span>Standard 4-line Grid: Easting {config.eastingMin}–{config.eastingMax} | Northing {config.northingMin}–{config.northingMax}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-2 border border-slate-700 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-amber-400" /> Print / Save as PDF
            </button>
            <button
              onClick={handleExportDXF}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer"
              title="Save standard AutoCAD DXF with boundary, beacons, bearings, grid ticks, title block and table"
            >
              <FileCode className="w-4 h-4 text-slate-950" /> Save as DXF
            </button>
            <button
              onClick={handleExportDWG}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs flex items-center gap-2 border border-cyan-500/40 transition-all cursor-pointer"
              title="AutoCAD Drawing (DWG Interoperability) Export"
            >
              <Layers className="w-4 h-4 text-cyan-400" /> Save as DWG
            </button>
            <button
              onClick={handleDownloadPng}
              disabled={isExporting}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> Export PNG
            </button>
          </div>
        </div>
      </div>

      {/* Direct CSV Import Modal Dialog */}
      {showCsvImportModal && (
        <div className="fixed inset-0 z-[1000002] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setShowCsvImportModal(false)}
          />
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl z-10 flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">Import Survey CSV to Plan</h3>
                  <p className="text-xs text-slate-400">
                    Paste or upload CSV survey coordinates. Automatically calculates boundary schedule, tie lines, and grid.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCsvImportModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {importError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {importSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>{importSuccess}</span>
                </div>
              )}

              {/* CSV Upload & Textarea */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300">Survey CSV / Coordinate Text</label>
                  <div className="flex items-center gap-2">
                    <label className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-semibold rounded-lg border border-slate-700 cursor-pointer flex items-center gap-1 transition-colors">
                      <Upload className="w-3 h-3 text-emerald-400" />
                      <span>Choose CSV File</span>
                      <input
                        type="file"
                        accept=".csv,.txt,.tsv"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setImportCsvText(SAMPLE_GHANA_GRID_CSV)}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-semibold rounded-lg border border-slate-700 cursor-pointer transition-colors"
                    >
                      Load Sample
                    </button>
                  </div>
                </div>
                <textarea
                  rows={7}
                  value={importCsvText}
                  onChange={(e) => setImportCsvText(e.target.value)}
                  placeholder="name,easting,northing,description..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 font-mono text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Target Paper Size & Scale Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {/* Paper Size Selector */}
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 space-y-2">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-amber-400" /> Target Paper Format
                  </label>
                  <div className="grid grid-cols-5 gap-1">
                    {PAPER_SIZES.map((p) => {
                      const isSel = importPaperSize === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setImportPaperSize(p.id)}
                          className={`py-1.5 px-1 rounded-xl text-center border text-xs font-bold transition-all cursor-pointer ${
                            isSel
                              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
                          }`}
                        >
                          <div>{p.id}</div>
                          <div className={`text-[8px] font-normal ${isSel ? 'text-slate-900' : 'text-slate-400'}`}>
                            {p.id === 'A4' ? '1×1' : p.id === 'A3' ? '2×2' : p.id === 'A2' ? '3×3' : p.id === 'A1' ? '5×5' : '7×7'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Scale Ratio Selector */}
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 space-y-2">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-emerald-400" /> Cadastral Scale Ratio
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { label: '1:1,250', val: 1250 },
                      { label: '1:2,500', val: 2500 },
                      { label: '1:5,000', val: 5000 },
                      { label: '1:10,000', val: 10000 },
                    ].map((sc) => {
                      const isSel = importScaleRatio === sc.val;
                      return (
                        <button
                          key={sc.val}
                          type="button"
                          onClick={() => setImportScaleRatio(sc.val)}
                          className={`py-1.5 px-1 rounded-xl text-center border text-[11px] font-bold font-mono transition-all cursor-pointer ${
                            isSel
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
                          }`}
                        >
                          {sc.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Grid Interval Selector for CSV Import */}
                <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Grid className="w-3.5 h-3.5 text-amber-400" /> Grid Interval (ft)
                    </label>
                    <span className="text-[10px] font-mono text-amber-400">
                      Default: 1,000 ft
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { label: '500 ft', val: 500 },
                      { label: '1,000 ft', val: 1000 },
                      { label: '1,500 ft', val: 1500 },
                      { label: '2,000 ft', val: 2000 },
                    ].map((gi) => {
                      const isSel = importGridInterval === gi.val;
                      return (
                        <button
                          key={gi.val}
                          type="button"
                          onClick={() => setImportGridInterval(gi.val)}
                          className={`py-1.5 px-1 rounded-xl text-center border text-[11px] font-bold font-mono transition-all cursor-pointer ${
                            isSel
                              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
                          }`}
                        >
                          {gi.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[10px] text-slate-400">Custom Interval:</span>
                    <input
                      type="number"
                      min="10"
                      max="50000"
                      step="50"
                      value={importGridInterval}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!isNaN(v) && v > 0) setImportGridInterval(v);
                      }}
                      className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-amber-300 font-mono font-bold focus:outline-none focus:border-amber-400"
                      placeholder="1000"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">ft</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="border-t border-slate-800 pt-4 mt-4 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCsvImportModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyCsvImport}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-extrabold shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Import & Fit to {importPaperSize} Plan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AutoCAD DXF / DWG Selective Export Modal (v3.2.4) */}
      <CadExportModal
        isOpen={showCadExportModal}
        onClose={() => setShowCadExportModal(false)}
        config={config}
        areaStats={area}
        boundarySchedule={boundarySchedule}
        initialFormat={cadExportFormat}
        onExportSuccess={(msg) => {
          setExportNotice(msg);
          setTimeout(() => setExportNotice(null), 4000);
        }}
      />
    </div>
  );
};
