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
} from '../utils/cadastralPlan';
import { wgs84ToGhanaGrid, ghanaGridToWGS84 } from '../utils/ghanaGrid';
import { parseCSV, inspectRawCsvRows } from '../utils/parsers';
import { SAMPLE_GHANA_GRID_CSV } from '../data/sampleDatasets';
import { CadastralPlanHeader } from './cadastral/CadastralPlanHeader';
import { CadastralPlanFooter } from './cadastral/CadastralPlanFooter';
import { CadastralPlanDataTable } from './cadastral/CadastralPlanDataTable';
import { CadastralMapCanvas } from './cadastral/CadastralMapCanvas';
import { CadastralPlanForms } from './cadastral/CadastralPlanForms';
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
  initialTab?: 'preview' | 'details' | 'grid' | 'table' | 'roads';
  onDatasetParsed?: (dataset: MapDataset) => void;
  onOpenUserGuide?: () => void;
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
  onDatasetParsed,
  onOpenUserGuide,
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'preview' | 'details' | 'grid' | 'table' | 'roads'>(initialTab || 'preview');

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
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const initialPanRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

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
    // Default table pos is roughly centered top: x: (520-470)/2 = 25, y: 6
    const curPos = config.tablePosition || { x: 25, y: 6 };
    setElementInitialPos(curPos);
  };

  // Dragging handler for North Arrow
  const handleNorthArrowMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraggingElement('northArrow');
    setElementDragStartPos({ x: e.clientX, y: e.clientY });
    // Default north arrow pos: x: 16, y: 135
    const curPos = config.northArrowPosition || { x: 16, y: 135 };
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

    if (propInitialBeacons && propInitialBeacons.length >= 3) {
      initialBeacons = propInitialBeacons;
    } else if (datasetPoints && datasetPoints.length >= 3) {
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
      // Grid lines and coordinate values visible by default (Ghana Survey Standard)
      showGridLines: (saved?.showGridLines === false && (saved as any)?.version === '3.3.0') ? false : true,
      showGridValues: (saved?.showGridValues === false && (saved as any)?.version === '3.3.0') ? false : true,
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
        // Exclude points designated as closure control point from plot corner beacons & table
        const closurePt = datasetPoints.find((p) => p.group === 'Closure Control Point');
        const controlPt = datasetPoints.find((p) => p.group === 'Control Point (Base)');

        // Plot corner points (excluding control point and closure point)
        let cornerPoints = datasetPoints.filter(
          (p) => p.group !== 'Control Point (Base)' && p.group !== 'Closure Control Point'
        );
        if (cornerPoints.length < 3) {
          // Fallback: take all except closure
          cornerPoints = datasetPoints.filter((p) => p.group !== 'Closure Control Point');
        }

        const beacons: BeaconEntry[] = cornerPoints.map((p, idx) => {
          const ghana = p.eastingFt && p.northingFt ? { eastingFt: p.eastingFt, northingFt: p.northingFt } : wgs84ToGhanaGrid(p.lat, p.lon);
          return {
            id: p.id,
            name: (p.name && (p.name.includes('/') || p.name.includes('SGGA'))) ? p.name : `SGGA.C3335/26/${idx + 1}`,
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

  // Global Keyboard Shortcuts for Cadastral Studio: Undo (Ctrl+Z / Cmd+Z) and Redo (Ctrl+Y / Ctrl+Shift+Z / Cmd+Shift+Z)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      // If user is actively typing in an input or textarea, let default text editing handle it unless outside
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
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
  }, [isOpen, handleUndo, handleRedo]);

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

      // Exclude points designated as closure control point from plot corner beacons & table
      const closurePt = parsedDataset.points.find((p) => p.group === 'Closure Control Point');
      const controlPt = parsedDataset.points.find((p) => p.group === 'Control Point (Base)');

      let cornerPoints = parsedDataset.points.filter(
        (p) => p.group !== 'Control Point (Base)' && p.group !== 'Closure Control Point'
      );
      if (cornerPoints.length < 3) {
        cornerPoints = parsedDataset.points.filter((p) => p.group !== 'Closure Control Point');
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

      handleUpdateConfig({
        paperSize: importPaperSize,
        scaleRatio: importScaleRatio,
        scaleText: `Scale 1 : ${importScaleRatio.toLocaleString()}`,
        gridInterval: targetInterval,
        beacons,
        tieLines: controlPt ? tieLines : config.tieLines,
        eastingMin: autoGrid.eastingMin,
        eastingMax: autoGrid.eastingMax,
        northingMin: autoGrid.northingMin,
        northingMax: autoGrid.northingMax,
        layoutShiftX: 0,
        layoutShiftY: 0,
        tablePosition: undefined,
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
  const baseMarginTop = config.gridMarginTop !== undefined ? config.gridMarginTop : 100;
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

  const handleInquiryPointSelect = (pt: InquiryPoint) => {
    if (inquiryMode === 'none') return;

    if (inquiryMode === 'coordinate') {
      // Single click coordinate inspect & compare with Plan Data table
      const matchedBeacon = config.beacons.find(
        (b) => Math.abs(b.eastingFt - pt.eastingFt) < 1 && Math.abs(b.northingFt - pt.northingFt) < 1
      );

      const tableMatch = matchedBeacon
        ? `Matched Table Beacon: ${matchedBeacon.name} (E: ${matchedBeacon.eastingFt.toFixed(2)} ft, N: ${matchedBeacon.northingFt.toFixed(2)} ft)`
        : `Free-clicked Location (Near Grid Interval: ${(config.eastingMax - config.eastingMin).toLocaleString()} ft)`;

      addInquiryLog(
        'coordinate',
        `Coordinates at ${pt.label}`,
        `EASTING (Y): ${pt.eastingFt.toFixed(2)} ft  |  NORTHING (X): ${pt.northingFt.toFixed(2)} ft`,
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
          `E: ${pt.eastingFt.toFixed(2)} ft, N: ${pt.northingFt.toFixed(2)} ft. Click 2nd point/grid line to measure.`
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

        const isGridInterval =
          Math.abs(distanceFt - 1000) < 5 ||
          Math.abs(distanceFt - 500) < 5 ||
          Math.abs(distanceFt - 2000) < 5;

        addInquiryLog(
          'distance',
          `Distance: ${p1.label} → ${p2.label}`,
          `Distance = ${distanceFt.toFixed(1)} ft (${(distanceFt * 0.3048).toFixed(1)} m) | Bearing = ${bearingFormatted}`,
          isGridInterval
            ? ` Grid Check Verified: Distance matches standard ${Math.round(distanceFt)} ft Grid Interval!`
            : `Plot corner check: Compare with Boundary Schedule table.`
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
        Math.abs(pt.svgX - nextPoints[0].svgX) < 12 &&
        Math.abs(pt.svgY - nextPoints[0].svgY) < 12
      ) {
        const polyPts = nextPoints.slice(0, -1);
        const polyArea = calculateParcelArea(polyPts);
        addInquiryLog(
          'area',
          `Polygon Area (${polyPts.length} Corners Closed)`,
          `Area = ${polyArea.acres.toFixed(3)} Acres | ${polyArea.hectares.toFixed(3)} Hectares | ${polyArea.sqFt.toLocaleString()} Sq. Ft (${polyArea.sqMeters.toLocaleString()} m²)`,
          `Computed directly from closed polygon perimeter sequence.`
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
          `Current Intermediate Area: ${tempArea.acres.toFixed(3)} Acres (${tempArea.sqFt.toLocaleString()} sq ft). Click first corner to close.`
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

  if (!isOpen) return null;

  return (
    <div
      data-paper={config.paperSize || 'A4'}
      className="cadastral-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="cadastral-modal-container bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-6xl max-h-[96vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Cute Compact Top Navigation Bar (Hidden during print) */}
        <div className="no-print px-3 sm:px-4 py-2 bg-slate-950/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 flex-shrink-0">
          {/* Left: Cute Brand & Heading */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center font-bold shadow-sm shadow-amber-500/20 flex-shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-sm sm:text-base font-bold text-slate-100 tracking-tight">
                  Cadastral Plan Generator
                </h2>
                <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  EPSG:2136
                </span>
                <span className="hidden md:inline-flex px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 items-center gap-1">
                  <Edit3 className="w-2.5 h-2.5" /> Double-Click Text to Edit
                </span>
              </div>
            </div>
          </div>

          {/* Center: Canvas Size Dropdown Menu + Cute Tab Navigation */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Undo / Redo & Lock Buttons */}
            <div className="flex items-center bg-slate-900/90 rounded-xl p-0.5 border border-slate-800 gap-0.5">
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                title={`Undo last change (${history.length} available) [Ctrl+Z]`}
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={future.length === 0}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                title={`Redo change (${future.length} available) [Ctrl+Y]`}
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>

              <div className="w-[1px] h-4 bg-slate-800 mx-0.5" />

              <button
                type="button"
                onClick={() => handleUpdateConfig({ isGridLocked: !config.isGridLocked })}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer ${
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
                className="px-2.5 py-1 rounded-xl text-xs font-mono font-bold bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                title="Select Canvas Size (A4 to A0) — Larger paper formats generate more grid lines"
              >
                <Grid className="w-3.5 h-3.5 text-amber-400" />
                <span>{config.paperSize || 'A4'} Canvas</span>
                <span className="text-[10px] text-amber-400/80 font-normal">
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
                  <div className="p-2 mt-1 bg-slate-950/70 rounded-xl text-[10px] text-slate-400 leading-tight border border-slate-800/80">
                    The larger the paper size, the more grid lines will fill the layout.
                  </div>
                </div>
              )}
            </div>

            {/* Cute Navigation View Tabs */}
            <div className="flex rounded-xl bg-slate-900/90 p-0.5 border border-slate-800">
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
            </div>
          </div>

          {/* Right: Quick Action Tools (Import CSV, Print, Export, Close) */}
          <div className="flex items-center gap-1.5">
            {/* Quick CSV Import Trigger */}
            <button
              type="button"
              onClick={() => {
                setImportPaperSize(config.paperSize || 'A4');
                setImportScaleRatio(config.scaleRatio || 2500);
                setShowCsvImportModal(true);
              }}
              className="px-2.5 py-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 hover:text-emerald-200 border border-emerald-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              title="Import survey coordinates directly from CSV without leaving Cadastral Plan"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Import CSV</span>
            </button>

            {onOpenUserGuide && (
              <button
                type="button"
                onClick={onOpenUserGuide}
                className="px-2.5 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 hover:text-amber-200 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                title="Open Interactive User Guide (Cadastral Sheet Tips)"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Guide</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Print Cadastral Plan (dynamically fitted to paper size)"
            >
              <Printer className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <button
              type="button"
              onClick={handleExportDXF}
              className="px-2.5 py-1 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 hover:text-cyan-200 border border-cyan-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              title="Save as standard AutoCAD DXF (EPSG:2136 Ghana Grid survey layers)"
            >
              <FileCode className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Save as DXF</span>
            </button>

            <button
              type="button"
              onClick={handleExportDWG}
              className="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Export AutoCAD Drawing file (DWG / CAD interoperability)"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">DWG</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExporting}
              className="px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm disabled:opacity-50"
              title="Export high-resolution PNG image"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'PNG'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer ml-1"
              title="Close Generator"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="cadastral-modal-body flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/50">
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
            />
          )}

          {/* Cadastral Sheet Preview & Print Container */}
          <div className={`w-full ${activeTab === 'preview' ? 'block' : 'hidden print:block'}`}>
            <div
              className={`w-full flex ${
                commandBarPosition === 'left'
                  ? 'flex-row'
                  : commandBarPosition === 'right'
                  ? 'flex-row-reverse'
                  : 'flex-col'
              } items-stretch`}
            >
              {/* Movable Command Bar (Docked at Top, Left, or Right by Default) */}
              {commandBarPosition !== 'bottom' && (
                <CadastralCommandBar
                  position={commandBarPosition}
                  isLocked={isCommandBarLocked}
                  onToggleLock={() => setIsCommandBarLocked((prev) => !prev)}
                  onChangePosition={(pos) => setCommandBarPosition(pos)}
                  toolMode={toolMode}
                  onSelectToolMode={(mode) => setToolMode(mode)}
                  snapSettings={snapSettings}
                  onUpdateSnapSettings={(updated) => setSnapSettings((prev) => ({ ...prev, ...updated }))}
                  isGridLocked={config.isGridLocked || false}
                  onToggleGridLock={() => handleUpdateConfig({ isGridLocked: !config.isGridLocked })}
                  isDraggingLayout={draggingElement === 'layout'}
                  onStartDragLayout={handleLayoutMouseDown}
                  layoutShiftX={config.layoutShiftX || 0}
                  layoutShiftY={config.layoutShiftY || 0}
                  onUpdateLayoutShift={(x, y) => handleUpdateConfig({ layoutShiftX: x, layoutShiftY: y })}
                  onResetLayoutShift={() => handleUpdateConfig({ layoutShiftX: 0, layoutShiftY: 0 })}
                />
              )}

              {/* Main Preview Workspace */}
              <div className="flex-1 flex flex-col items-center justify-start min-w-0 w-full overflow-hidden">
                {/* Compact Zoom & Quick View Bar (Streamlined, No Clutter Banner) */}
                <div className="no-print mb-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2 w-full max-w-[794px] shadow-sm">
                  {/* Grid Lines & Values Visibility Toggles */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleUpdateConfig({ showGridLines: !config.showGridLines })}
                      className={`px-2 py-1 text-[11px] rounded-lg flex items-center gap-1 font-semibold transition-all cursor-pointer border ${
                        config.showGridLines
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                          : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
                      }`}
                      title={config.showGridLines ? 'Grid Lines: Visible (Click to turn off)' : 'Grid Lines: Hidden (Click to turn on)'}
                    >
                      {config.showGridLines ? <Eye className="w-3 h-3 text-amber-400" /> : <EyeOff className="w-3 h-3 text-slate-500" />}
                      <span>Grid Lines: {config.showGridLines ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUpdateConfig({ showGridValues: !config.showGridValues })}
                      className={`px-2 py-1 text-[11px] rounded-lg flex items-center gap-1 font-semibold transition-all cursor-pointer border ${
                        config.showGridValues
                          ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/30'
                          : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
                      }`}
                      title={config.showGridValues ? 'Grid Values: Visible (Click to turn off)' : 'Grid Values: Hidden (Click to turn on)'}
                    >
                      {config.showGridValues ? <Eye className="w-3 h-3 text-cyan-400" /> : <EyeOff className="w-3 h-3 text-slate-500" />}
                      <span>Values: {config.showGridValues ? 'ON' : 'OFF'}</span>
                    </button>

                    {/* Parcel Fill Option (v3.2.3: default No Fill, user selectable) */}
                    <button
                      type="button"
                      onClick={() => handleUpdateConfig({ fillParcel: !config.fillParcel })}
                      className={`px-2 py-1 text-[11px] rounded-lg flex items-center gap-1 font-semibold transition-all cursor-pointer border ${
                        config.fillParcel
                          ? 'bg-pink-500/20 text-pink-300 border-pink-500/40 hover:bg-pink-500/30'
                          : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
                      }`}
                      title={config.fillParcel ? 'Parcel Interior: Filled with Pink Tint (Click for No Fill)' : 'Parcel Interior: No Fill / Transparent (Default, Click to Fill)'}
                    >
                      <Paintbrush className="w-3 h-3 text-pink-400" />
                      <span>Parcel Fill: {config.fillParcel ? 'Fill (Pink)' : 'No Fill'}</span>
                    </button>
                  </div>

                  {/* Zoom Controls & Reset */}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-slate-950 border border-slate-700 rounded-lg p-0.5 gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewZoom((prev) => Math.max(0.15, prev - 0.1))}
                        className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer"
                        title="Zoom Out"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[10px] font-mono font-bold text-amber-300 px-1 select-none min-w-[38px] text-center">
                        {Math.round(previewZoom * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewZoom((prev) => Math.min(3.0, prev + 0.1))}
                        className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded cursor-pointer"
                        title="Zoom In"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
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
                        title="100% 1:1 Scale"
                      >
                        100%
                      </button>
                    </div>

                    <button
                      onClick={() => handleResetLabelOffsets()}
                      className="text-[11px] px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 flex items-center gap-1 cursor-pointer transition-colors"
                      title="Reset layout shift, pan, and table position to defaults"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                    <button
                      onClick={() => setShowEditHints(!showEditHints)}
                      className="text-[11px] underline text-amber-400 hover:text-amber-300 cursor-pointer hidden sm:inline"
                    >
                      {showEditHints ? 'Hide Highlights' : 'Highlights'}
                    </button>
                  </div>
                </div>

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
                            onRenameBeacon={handleRenameBeacon}
                            onAddTableColumn={handleAddTableColumn}
                            onAddTableRow={handleAddTableRow}
                            onUpdateCustomRowCell={handleUpdateCustomRowCell}
                            onUpdateTieLineBeacon={handleUpdateTieLineBeacon}
                            onUpdateTieLineCustomValue={handleUpdateTieLineCustomValue}
                            onUpdateScheduleCustomValue={handleUpdateScheduleCustomValue}
                            onTableMouseDown={handleTableMouseDown}
                          />
                        </div>

                        {/* Official Cadastral Footer Block */}
                        <CadastralPlanFooter
                          config={config}
                          onUpdateConfig={handleUpdateConfig}
                          showEditHints={showEditHints}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Movable Command Bar (Docked at Bottom if chosen by user) */}
              {commandBarPosition === 'bottom' && (
                <CadastralCommandBar
                  position={commandBarPosition}
                  isLocked={isCommandBarLocked}
                  onToggleLock={() => setIsCommandBarLocked((prev) => !prev)}
                  onChangePosition={(pos) => setCommandBarPosition(pos)}
                  toolMode={toolMode}
                  onSelectToolMode={(mode) => setToolMode(mode)}
                  snapSettings={snapSettings}
                  onUpdateSnapSettings={(updated) => setSnapSettings((prev) => ({ ...prev, ...updated }))}
                  isGridLocked={config.isGridLocked || false}
                  onToggleGridLock={() => handleUpdateConfig({ isGridLocked: !config.isGridLocked })}
                  isDraggingLayout={draggingElement === 'layout'}
                  onStartDragLayout={handleLayoutMouseDown}
                  layoutShiftX={config.layoutShiftX || 0}
                  layoutShiftY={config.layoutShiftY || 0}
                  onUpdateLayoutShift={(x, y) => handleUpdateConfig({ layoutShiftX: x, layoutShiftY: y })}
                  onResetLayoutShift={() => handleUpdateConfig({ layoutShiftX: 0, layoutShiftY: 0 })}
                />
              )}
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
