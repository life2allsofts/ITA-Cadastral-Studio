import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { toPng } from 'html-to-image';
import { MapPoint, MapLine, MapDataset } from '../types';
import { CadExportModal } from './cadastral/CadExportModal';
import { autoSaveCadastralConfig, loadSavedCadastralConfig } from '../utils/autoSaveManager';
import {
  CadastralPlanConfig,
  CadastralPaperSize,
  BeaconEntry,
  calculateParcelArea,
  computeGridBoundsForPaperAndScale,
  computeRoadAreaBreakdown,
  generateBoundarySchedule,
  CadastralBoundaryScheduleRow,
  calculateBearingAndDistance,
  getGridLinesForPaperSize,
  getLayoutDimensionsForGrid,
  computeCadastralCanvasLayout,
  getPaperDimensions,
  getMapBoxDimensionsForPaper,
  DEFAULT_LAYOUT_LENGTH_FT,
  DEFAULT_LAYOUT_WIDTH_FT,
  DEFAULT_SNAP_SETTINGS,
  DEFAULT_REFERENCE_MERIDIAN,
  SnapSettings,
  SurveyControlPoint,
  detectControlAndPlotPoints,
  isControlStationName,
  buildControlTieLine,
} from '../utils/cadastralPlan';
import { wgs84ToGhanaGrid, ghanaGridToWGS84 } from '../utils/ghanaGrid';
import { parseCSV } from '../utils/parsers';
import { CadastralPlanHeader } from './cadastral/CadastralPlanHeader';
import { CadastralPlanFooter } from './cadastral/CadastralPlanFooter';
import { CadastralPlanDataTable } from './cadastral/CadastralPlanDataTable';
import { CadastralMapCanvas } from './cadastral/CadastralMapCanvas';
import { CadastralPlanForms } from './cadastral/CadastralPlanForms';
import { CadastralDiagramOfSurvey } from './cadastral/CadastralDiagramOfSurvey';
import { CadastralToolMode } from './cadastral/CadastralCommandBar';
import { CadastralInquiryTerminal } from './cadastral/CadastralInquiryTerminal';
import { CadastralModalHeader } from './cadastral/CadastralModalHeader';
import { CadastralModalFooter } from './cadastral/CadastralModalFooter';
import { CadastralCsvImportModal } from './cadastral/CadastralCsvImportModal';
import { CadastralSheetInquiryOverlay } from './cadastral/CadastralSheetInquiryOverlay';
import { useCadastralDragAndDrop } from './cadastral/useCadastralDragAndDrop';
import { useCadastralInquiry } from './cadastral/useCadastralInquiry';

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
  onShowOnGisMap?: (dataset: MapDataset) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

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
  onShowOnGisMap,
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const mapAreaContainerRef = useRef<HTMLDivElement>(null);
  const [sheetFrameBounds, setSheetFrameBounds] = useState<{ widthPx: number; heightPx: number } | undefined>(
    undefined
  );
  const [activeTab, setActiveTab] = useState<'preview' | 'details' | 'grid' | 'table' | 'roads' | 'diagram' | 'settings'>(
    initialTab || 'preview'
  );

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [editingBeaconId, setEditingBeaconId] = useState<string | null>(null);
  const [customAreaText, setCustomAreaText] = useState<string | null>(null);
  const [showEditHints] = useState(true);

  // CSV Import Direct Header Dialog State
  const [showCsvImportModal, setShowCsvImportModal] = useState(false);
  const [csvImportError, setCsvImportError] = useState<string | null>(null);
  const [csvImportSuccess, setCsvImportSuccess] = useState<string | null>(null);

  // Zoom and tool mode
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [previewFitScale, setPreviewFitScale] = useState<number>(1);
  const [toolMode, setToolMode] = useState<CadastralToolMode>('select');
  const [snapSettings, setSnapSettings] = useState<SnapSettings>(DEFAULT_SNAP_SETTINGS);

  // AutoCAD DXF / DWG Export State
  const [showCadExportModal, setShowCadExportModal] = useState(false);
  const [cadExportFormat, setCadExportFormat] = useState<'dxf' | 'dwg'>('dxf');

  // Initialize Cadastral Plan Configuration with standard Survey & Mapping Division defaults
  const [config, setConfig] = useState<CadastralPlanConfig>(() => {
    let initialBeacons: BeaconEntry[] = [];
    let initialControl: SurveyControlPoint | null = initialControlPoint || null;
    let initialClosure: SurveyControlPoint | null = initialClosurePoint || null;

    if (propInitialBeacons && propInitialBeacons.length >= 3) {
      initialBeacons = propInitialBeacons;
    } else if (datasetPoints && datasetPoints.length >= 3) {
      const detected = detectControlAndPlotPoints(datasetPoints);
      if (!initialControl && detected.controlPoint) initialControl = detected.controlPoint;
      if (!initialClosure && detected.closurePoint) initialClosure = detected.closurePoint;

      const plotCorners =
        detected.plotCorners.length >= 3
          ? detected.plotCorners
          : datasetPoints.filter((p) => !isControlStationName(p.name));

      initialBeacons = plotCorners.map((p, idx) => {
        const ghana =
          p.eastingFt && p.northingFt
            ? { eastingFt: p.eastingFt, northingFt: p.northingFt }
            : wgs84ToGhanaGrid(p.lat, p.lon);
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

    const saved = loadSavedCadastralConfig();
    const targetInitPaper = initialPaperSize || 'A4';
    const targetInitScale = initialScaleRatio || 2500;
    const targetInitInterval = initialGridInterval || saved?.gridInterval || 1000;
    const targetInitOrientation = saved?.orientation || 'portrait';
    const gridBox =
      drawnBox ||
      computeGridBoundsForPaperAndScale(initialBeacons, targetInitPaper, targetInitScale, targetInitInterval);
    const initCellsX = Math.max(1, Math.round((gridBox.eastingMax - gridBox.eastingMin) / targetInitInterval));
    const initCellsY = Math.max(1, Math.round((gridBox.northingMax - gridBox.northingMin) / targetInitInterval));
    const initLayoutDims = getLayoutDimensionsForGrid(
      targetInitPaper,
      initCellsX,
      initCellsY,
      targetInitOrientation
    );
    const useSavedLayoutDims =
      saved &&
      saved.paperSize === targetInitPaper &&
      saved.layoutLengthFt &&
      saved.layoutLengthFt > 0 &&
      saved.layoutWidthFt &&
      saved.layoutWidthFt > 0 &&
      !(
        targetInitPaper !== 'A4' &&
        saved.layoutLengthFt === DEFAULT_LAYOUT_LENGTH_FT &&
        saved.layoutWidthFt === DEFAULT_LAYOUT_WIDTH_FT
      );

    let initialTieLines: CadastralPlanConfig['tieLines'] = [];
    if (initialControl && initialBeacons.length > 0) {
      initialTieLines = [buildControlTieLine(initialControl, initialBeacons[0])];
    }

    return {
      title: saved?.title || 'PLAN OF LAND',
      clientNames: saved?.clientNames || 'WILLIAM APPIAGYEI AND HANNAH ASIEDUAA BOATENG',
      legendDescription: saved?.legendDescription || 'Shewn Edged Pink',
      scaleText: `Scale 1 : ${targetInitScale.toLocaleString()}`,
      scaleRatio: targetInitScale,
      paperSize: targetInitPaper,
      orientation: targetInitOrientation,
      layoutLengthFt: useSavedLayoutDims ? saved!.layoutLengthFt : initLayoutDims.layoutLengthFt,
      layoutWidthFt: useSavedLayoutDims ? saved!.layoutWidthFt : initLayoutDims.layoutWidthFt,
      locality: saved?.locality || 'BORTIANOR',
      district: saved?.district || 'GA SOUTH MUNICIPAL',
      region: saved?.region || 'GREATER ACCRA REGION',
      regionalSurveyorCode: saved?.regionalSurveyorCode || 'GAR',
      surveyorName: saved?.surveyorName || 'KWAME ASANTE',
      surveyorType: saved?.surveyorType || 'Licensed Surveyor',
      surveyorLicenseNo: saved?.surveyorLicenseNo || 'No. 334',
      surveyorAddress: saved?.surveyorAddress || 'P.O. BOX CT 9416, CANTONMENTS',
      surveyDate: saved?.surveyDate || new Date().toISOString().split('T')[0],
      regionalSurveyorOffice: saved?.regionalSurveyorOffice || 'GREATER ACCRA',
      directorOfSurveysDate: saved?.directorOfSurveysDate || '08-05-2026',
      directorOfSurveysName: saved?.directorOfSurveysName || 'KWAME ASAMOAH OWUSU',
      referenceMeridian: saved?.referenceMeridian || DEFAULT_REFERENCE_MERIDIAN,
      colorEdge: saved?.colorEdge || '#ec4899',
      gridInterval: targetInitInterval,
      eastingMin: gridBox.eastingMin,
      eastingMax: gridBox.eastingMax,
      northingMin: gridBox.northingMin,
      northingMax: gridBox.northingMax,
      beacons: initialBeacons,
      tieLines: initialTieLines,
      controlPoint: initialControl,
      includeControlInPlanData: initialControl ? true : saved?.includeControlInPlanData,
      closurePoint: initialClosure,
      showDiagramOfSurvey: !!initialControl,
      diagramViewMode: initialDiagramViewMode || 'site-plan',
      diagramPaperSize: 'A4',
      diagramScaleText: 'NOT TO SCALE',
      diagramLocality: saved?.locality || 'BORTIANOR',
      diagramDistrict: saved?.district || 'GA SOUTH MUNICIPAL',
      diagramRegion: saved?.region || 'GREATER ACCRA REGION',
      showGridLines: saved?.showGridLines !== undefined ? saved.showGridLines : true,
      showGridValues: saved?.showGridValues !== undefined ? saved.showGridValues : true,
      gridLineStyle: saved?.gridLineStyle || 'border_trimmed',
      truncated500FtMode: saved?.truncated500FtMode || 'auto',
      fillParcel: saved?.fillParcel !== undefined ? saved.fillParcel : false,
      isGridLocked: saved?.isGridLocked !== undefined ? saved.isGridLocked : false,
    };
  });

  const hasInitializedOpenRef = useRef(false);

  // Re-sync beacons when opened with new points/box
  useEffect(() => {
    if (!isOpen) {
      hasInitializedOpenRef.current = false;
      return;
    }

    if (!hasInitializedOpenRef.current) {
      hasInitializedOpenRef.current = true;

      setConfig((prev) => {
        let nextBeacons = prev.beacons;
        let detectedControl: SurveyControlPoint | null = null;
        let detectedClosure: SurveyControlPoint | null = null;

        if (propInitialBeacons && propInitialBeacons.length >= 3) {
          nextBeacons = propInitialBeacons;
        } else if (datasetPoints && datasetPoints.length >= 3) {
          const detected = detectControlAndPlotPoints(datasetPoints);
          detectedControl = detected.controlPoint;
          detectedClosure = detected.closurePoint;
          const plotCorners =
            detected.plotCorners.length >= 3
              ? detected.plotCorners
              : datasetPoints.filter((p) => !isControlStationName(p.name));

          if (plotCorners.length >= 3) {
            nextBeacons = plotCorners.map((p, idx) => {
              const ghana =
                p.eastingFt && p.northingFt
                  ? { eastingFt: p.eastingFt, northingFt: p.northingFt }
                  : wgs84ToGhanaGrid(p.lat, p.lon);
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
          }
        }

        const hasNewPropBeacons = !!(propInitialBeacons && propInitialBeacons.length >= 3);
        const hasDatasetPoints = !!(datasetPoints && datasetPoints.length >= 3);

        const nextControl =
          initialControlPoint
            ? initialControlPoint
            : initialControlPoint === null && hasNewPropBeacons
            ? null
            : detectedControl !== null
            ? detectedControl
            : hasDatasetPoints && !hasNewPropBeacons
            ? null
            : prev.controlPoint ?? null;

        const nextClosure =
          initialClosurePoint
            ? initialClosurePoint
            : initialClosurePoint === null && hasNewPropBeacons
            ? null
            : detectedClosure !== null
            ? detectedClosure
            : hasDatasetPoints && !hasNewPropBeacons
            ? null
            : prev.closurePoint ?? null;

        const nextTieLines =
          nextControl && nextBeacons.length > 0
            ? [
                buildControlTieLine(nextControl, nextBeacons[0], prev.tieLines?.[0]?.customValues),
                ...(prev.tieLines?.slice(1) || []),
              ]
            : nextControl === null
            ? []
            : prev.tieLines || [];

        const hasNewGeometry =
          (propInitialBeacons && propInitialBeacons.length >= 3) ||
          (datasetPoints && datasetPoints.length >= 3);

        if (hasNewGeometry) {
          const targetPaper = initialPaperSize || prev.paperSize || 'A4';
          const targetScale = initialScaleRatio || prev.scaleRatio || 2500;
          const targetInterval = initialGridInterval || prev.gridInterval || 1000;
          const autoGrid =
            drawnBox ||
            computeGridBoundsForPaperAndScale(nextBeacons, targetPaper, targetScale, targetInterval);
          const cellsX = Math.max(1, Math.round((autoGrid.eastingMax - autoGrid.eastingMin) / targetInterval));
          const cellsY = Math.max(1, Math.round((autoGrid.northingMax - autoGrid.northingMin) / targetInterval));
          const autoLayout = getLayoutDimensionsForGrid(targetPaper, cellsX, cellsY, prev.orientation || 'portrait');

          return {
            ...prev,
            paperSize: targetPaper,
            scaleRatio: targetScale,
            scaleText: `Scale 1 : ${targetScale.toLocaleString()}`,
            gridInterval: targetInterval,
            beacons: nextBeacons,
            controlPoint: nextControl,
            closurePoint: nextClosure,
            tieLines: nextTieLines,
            includeControlInPlanData: nextControl ? true : prev.includeControlInPlanData,
            showDiagramOfSurvey: nextControl ? true : prev.showDiagramOfSurvey,
            diagramViewMode: initialDiagramViewMode || prev.diagramViewMode || 'site-plan',
            eastingMin: autoGrid.eastingMin,
            eastingMax: autoGrid.eastingMax,
            northingMin: autoGrid.northingMin,
            northingMax: autoGrid.northingMax,
            layoutLengthFt: autoLayout.layoutLengthFt,
            layoutWidthFt: autoLayout.layoutWidthFt,
          };
        }

        if (drawnBox) {
          const interval = prev.gridInterval || 1000;
          const cellsX = Math.max(1, Math.round((drawnBox.eastingMax - drawnBox.eastingMin) / interval));
          const cellsY = Math.max(1, Math.round((drawnBox.northingMax - drawnBox.northingMin) / interval));
          const autoLayout = getLayoutDimensionsForGrid(
            prev.paperSize || 'A4',
            cellsX,
            cellsY,
            prev.orientation || 'portrait'
          );
          return {
            ...prev,
            controlPoint: nextControl,
            closurePoint: nextClosure,
            tieLines: nextTieLines,
            includeControlInPlanData: nextControl ? true : prev.includeControlInPlanData,
            showDiagramOfSurvey: nextControl ? true : prev.showDiagramOfSurvey,
            diagramViewMode: initialDiagramViewMode || prev.diagramViewMode || 'site-plan',
            eastingMin: drawnBox.eastingMin,
            eastingMax: drawnBox.eastingMax,
            northingMin: drawnBox.northingMin,
            northingMax: drawnBox.northingMax,
            layoutLengthFt: autoLayout.layoutLengthFt,
            layoutWidthFt: autoLayout.layoutWidthFt,
          };
        }

        return {
          ...prev,
          controlPoint: nextControl,
          closurePoint: nextClosure,
          tieLines: nextTieLines,
          includeControlInPlanData: nextControl ? true : prev.includeControlInPlanData,
          showDiagramOfSurvey: nextControl ? true : prev.showDiagramOfSurvey,
          diagramViewMode: initialDiagramViewMode || prev.diagramViewMode || 'site-plan',
        };
      });
    }
  }, [isOpen, drawnBox, datasetPoints, propInitialBeacons, initialPaperSize, initialScaleRatio, initialGridInterval, initialControlPoint, initialClosurePoint, initialDiagramViewMode]);

  const area = calculateParcelArea(config.beacons);
  const roadAreaBreakdown = useMemo(
    () => computeRoadAreaBreakdown(config.beacons, config.roads),
    [config.beacons, config.roads]
  );
  const boundarySchedule = generateBoundarySchedule(config.beacons);

  // Auto-save configuration
  useEffect(() => {
    if (config) {
      autoSaveCadastralConfig(config);
    }
  }, [config]);

  // Undo / Redo History Stacks
  const [history, setHistory] = useState<CadastralPlanConfig[]>([]);
  const [future, setFuture] = useState<CadastralPlanConfig[]>([]);

  const paperDim = useMemo(() => getPaperDimensions(config.paperSize), [config.paperSize]);
  const { mapBoxWidth, mapBoxHeight, scaleFactor } = useMemo(
    () => getMapBoxDimensionsForPaper(config.paperSize),
    [config.paperSize]
  );

  const gridInfo = useMemo(() => getGridLinesForPaperSize(config), [config]);

  const layout = useMemo(
    () => computeCadastralCanvasLayout(config, gridInfo, mapBoxWidth, mapBoxHeight),
    [config, gridInfo, mapBoxWidth, mapBoxHeight]
  );

  // Hook 1: Drag and Drop & Canvas Panning
  const {
    previewViewportRef,
    handlePreviewWheel,
    draggingBeaconId,
    draggingElement,
    panOffset,
    isPanning,
    handleStartPan,
    handleResetLabelOffsets,
    handleLabelMouseDown,
    handleTableMouseDown,
    handleNorthArrowMouseDown,
    handleLayoutMouseDown,
  } = useCadastralDragAndDrop({
    config,
    setConfig,
    layout,
    gridInfo,
    scaleFactor,
    previewZoom,
    setPreviewZoom,
  });

  // Hook 2: Sheet Inquiry & Measurements
  const {
    inquiryMode,
    setInquiryMode,
    clickedInquiryPoints,
    setClickedInquiryPoints,
    inquiryLogs,
    setInquiryLogs,
    isTerminalMinimized,
    setIsTerminalMinimized,
    activeSheetSnap,
    sheetHoverPos,
    showInquiryExitPrompt,
    setShowInquiryExitPrompt,
    datumElevation,
    setDatumElevation,
    handleCanvasClick,
    handleBeaconClick,
    handleSheetInquiryMouseMove,
    handleSheetInquiryMouseLeave,
    handleSheetInquiryClick,
    handleExitInquiryTool,
  } = useCadastralInquiry({
    config,
    printRef,
    paperDim,
    mapBoxWidth,
    mapBoxHeight,
    layout,
    gridInfo,
    snapSettings,
    setExportNotice,
  });

  // Measure actual inner map-area container so Border-to-Border grid lines terminate cleanly on Header bottom, Footer top, and inner sheet borders
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const measure = () => {
      const el = mapAreaContainerRef.current;
      if (!el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setSheetFrameBounds((prev) =>
          prev && prev.widthPx === w && prev.heightPx === h ? prev : { widthPx: w, heightPx: h }
        );
      }
    };
    measure();
    const el = mapAreaContainerRef.current;
    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      observer.observe(el);
    }
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isOpen, config.paperSize, config.orientation, activeTab, config.footnoteText, config.title]);

  // Auto-fit scale listener
  useEffect(() => {
    const updateFitScale = () => {
      if (typeof window !== 'undefined') {
        const availableW = previewViewportRef.current
          ? previewViewportRef.current.clientWidth - 20
          : window.innerWidth - 32;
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
  }, [paperDim, previewViewportRef]);

  const handleUpdateConfig = useCallback((updated: Partial<CadastralPlanConfig>, recordHistory = true) => {
    setConfig((prev) => {
      if (recordHistory) {
        setHistory((h) => [...h.slice(-35), prev]);
        setFuture([]);
      }

      let nextConfig = { ...prev, ...updated };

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
          const autoLayout = getLayoutDimensionsForGrid(
            targetPaper,
            autoGrid.cellsX,
            autoGrid.cellsY,
            nextConfig.orientation || 'portrait'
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
            layoutLengthFt: updated.layoutLengthFt ?? autoLayout.layoutLengthFt,
            layoutWidthFt: updated.layoutWidthFt ?? autoLayout.layoutWidthFt,
            layoutShiftX: 0,
            layoutShiftY: 0,
          };
        }
      } else if (
        !prev.isGridLocked &&
        updated.layoutLengthFt === undefined &&
        updated.layoutWidthFt === undefined &&
        (updated.eastingMin !== undefined ||
          updated.eastingMax !== undefined ||
          updated.northingMin !== undefined ||
          updated.northingMax !== undefined ||
          updated.gridInterval !== undefined ||
          updated.orientation !== undefined)
      ) {
        const nextGridInfo = getGridLinesForPaperSize(nextConfig);
        const autoLayout = getLayoutDimensionsForGrid(
          nextConfig.paperSize || 'A4',
          nextGridInfo.totalCellsX,
          nextGridInfo.totalCellsY,
          nextConfig.orientation || 'portrait'
        );
        nextConfig = {
          ...nextConfig,
          layoutLengthFt: autoLayout.layoutLengthFt,
          layoutWidthFt: autoLayout.layoutWidthFt,
        };
      }

      // Automatically keep Row 1 of Plan Data Table synced to Control Point -> First Corner
      if (
        updated.tieLines === undefined &&
        (updated.controlPoint !== undefined || updated.beacons !== undefined)
      ) {
        if (nextConfig.controlPoint === null) {
          nextConfig = { ...nextConfig, tieLines: [] };
        } else if (nextConfig.controlPoint && nextConfig.beacons && nextConfig.beacons.length > 0) {
          nextConfig = {
            ...nextConfig,
            tieLines: [
              buildControlTieLine(nextConfig.controlPoint, nextConfig.beacons[0], prev.tieLines?.[0]?.customValues),
              ...(prev.tieLines?.slice(1) || []),
            ],
            includeControlInPlanData:
              updated.includeControlInPlanData !== undefined
                ? updated.includeControlInPlanData
                : updated.controlPoint
                ? true
                : nextConfig.includeControlInPlanData,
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

  // Global Keyboard Shortcuts
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (inquiryMode !== 'none') {
        if (e.key === 'Escape') {
          e.preventDefault();
          handleExitInquiryTool();
          return;
        }

        if (e.key === 'Enter') {
          e.preventDefault();
          if (showInquiryExitPrompt) {
            handleExitInquiryTool();
          } else {
            setShowInquiryExitPrompt(true);
          }
          return;
        }
      } else {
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
  }, [isOpen, inquiryMode, showInquiryExitPrompt, onClose, handleUndo, handleRedo, handleExitInquiryTool, setShowInquiryExitPrompt]);

  // Auto center grid
  const handleAutoCenterGrid = (
    interval?: number,
    scaleRatio?: number,
    paperSize?: CadastralPaperSize
  ) => {
    const targetInterval = interval || config.gridInterval || 1000;
    const targetScale = scaleRatio || config.scaleRatio || 2500;
    const targetPaper = paperSize || config.paperSize || 'A4';

    const newBounds = computeGridBoundsForPaperAndScale(
      config.beacons,
      targetPaper,
      targetScale,
      targetInterval
    );
    const autoLayout = getLayoutDimensionsForGrid(
      targetPaper,
      newBounds.cellsX,
      newBounds.cellsY,
      config.orientation || 'portrait'
    );

    handleUpdateConfig({
      gridInterval: targetInterval,
      scaleRatio: targetScale,
      scaleText: `Scale 1 : ${targetScale.toLocaleString()}`,
      paperSize: targetPaper,
      eastingMin: newBounds.eastingMin,
      eastingMax: newBounds.eastingMax,
      northingMin: newBounds.northingMin,
      northingMax: newBounds.northingMax,
      layoutLengthFt: autoLayout.layoutLengthFt,
      layoutWidthFt: autoLayout.layoutWidthFt,
      layoutShiftX: 0,
      layoutShiftY: 0,
    });
  };

  const handleRenameBeacon = (beaconId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const oldBeacon = config.beacons.find((b) => b.id === beaconId);
    const oldName = oldBeacon?.name;

    const updatedBeacons = config.beacons.map((b) => (b.id === beaconId ? { ...b, name: trimmed } : b));
    const updatedTieLines = (config.tieLines || []).map((tl) => {
      let from = tl.beaconFrom;
      let to = tl.beaconTo;
      if (from === oldName) from = trimmed;
      if (to === oldName) to = trimmed;
      return { ...tl, beaconFrom: from, beaconTo: to };
    });

    handleUpdateConfig({
      beacons: updatedBeacons,
      tieLines: updatedTieLines,
    });
  };

  // Table manipulation helpers
  const handleAddTableColumn = () => {
    const newColId = `col_${Date.now()}`;
    const newCol: any = {
      id: newColId,
      header: 'NEW COL',
      align: 'center',
      width: 70,
    };
    handleUpdateConfig({
      customColumns: [...(config.customColumns || []), newCol],
    });
  };

  const handleRemoveTableColumn = (colId: string) => {
    handleUpdateConfig({
      customColumns: (config.customColumns || []).filter((c) => c.id !== colId),
    });
  };

  const handleAddTableRow = () => {
    const newRowId = `row_${Date.now()}`;
    const newRow: any = {
      id: newRowId,
      lineLabel: '-',
      bearing: `00° 00'`,
      distance: `0.0`,
      beacon: 'P_NEW',
      isCustom: true,
      customValues: {},
    };
    handleUpdateConfig({
      customRows: [...(config.customRows || []), newRow],
    });
  };

  const handleRemoveTableRow = (rowId: string) => {
    handleUpdateConfig({
      customRows: (config.customRows || []).filter((r) => r.id !== rowId),
    });
  };

  const handleUpdateCustomRowCell = (rowId: string, field: string, value: string) => {
    const rows = (config.customRows || []).map((r) => {
      if (r.id === rowId) {
        if (field.startsWith('custom_')) {
          const colKey = field.replace('custom_', '');
          return { ...r, customValues: { ...(r.customValues || {}), [colKey]: value } };
        }
        return { ...r, [field]: value };
      }
      return r;
    });
    handleUpdateConfig({ customRows: rows });
  };

  const handleUpdateTieLineBeacon = (idx: number, field: 'beaconFrom' | 'beaconTo', value: string) => {
    const lines = [...(config.tieLines || [])];
    if (lines[idx]) {
      lines[idx] = { ...lines[idx], [field]: value };
      handleUpdateConfig({ tieLines: lines });
    }
  };

  const handleUpdateTieLineCustomValue = (idx: number, colId: string, value: string) => {
    const lines = [...(config.tieLines || [])];
    if (lines[idx]) {
      lines[idx] = {
        ...lines[idx],
        customValues: { ...(lines[idx].customValues || {}), [colId]: value },
      };
      handleUpdateConfig({ tieLines: lines });
    }
  };

  const handleUpdateScheduleCustomValue = (row: CadastralBoundaryScheduleRow, colId: string, value: string) => {
    row.customValues = { ...(row.customValues || {}), [colId]: value };
  };

  // Direct CSV import handler
  const handleApplyCsvImport = (
    csvText: string,
    importPaperSize: CadastralPaperSize,
    importScaleRatio: number,
    importGridInterval: number,
    selectedControlIndex?: number | null
  ) => {
    try {
      setCsvImportError(null);
      const parsedDataset = parseCSV(csvText, 'Imported Survey Plan Data', {
        connectionMode: 'polygon',
        ...(selectedControlIndex !== undefined ? { controlPointIndex: selectedControlIndex } : {}),
      });

      if (parsedDataset.points.length < 3) {
        setCsvImportError('At least 3 boundary corner points are required to generate a cadastral plan.');
        return;
      }

      const detected = detectControlAndPlotPoints(parsedDataset.points);
      const closurePt = detected.closurePoint || parsedDataset.points.find((p) => p.group === 'Closure Control Point');

      let controlPt =
        selectedControlIndex === null
          ? null
          : typeof selectedControlIndex === 'number' && parsedDataset.points[selectedControlIndex]
          ? parsedDataset.points[selectedControlIndex]
          : detected.controlPoint ||
            parsedDataset.points.find((p) => p.group === 'Control Point (Base)' || isControlStationName(p.name));

      let cornerPoints =
        selectedControlIndex === null
          ? parsedDataset.points.filter((p) => p.group !== 'Closure Control Point')
          : typeof selectedControlIndex === 'number'
          ? parsedDataset.points.filter(
              (p, idx) => idx !== selectedControlIndex && p.group !== 'Closure Control Point'
            )
          : detected.plotCorners.length >= 3
          ? detected.plotCorners
          : parsedDataset.points.filter(
              (p) =>
                p.group !== 'Control Point (Base)' &&
                p.group !== 'Closure Control Point' &&
                !isControlStationName(p.name)
            );
      if (cornerPoints.length < 3) {
        cornerPoints = parsedDataset.points.filter((p, idx) =>
          typeof selectedControlIndex === 'number' ? idx !== selectedControlIndex : !isControlStationName(p.name)
        );
      }

      const beacons: BeaconEntry[] = cornerPoints.map((p, idx) => {
        const ghana =
          p.eastingFt && p.northingFt
            ? { eastingFt: p.eastingFt, northingFt: p.northingFt }
            : wgs84ToGhanaGrid(p.lat, p.lon);
        return {
          id: p.id,
          name: p.name.includes('/') || p.name.includes('SGGA') ? p.name : `SGGA.C3335/26/${idx + 1}`,
          lat: p.lat,
          lon: p.lon,
          eastingFt: ghana.eastingFt,
          northingFt: ghana.northingFt,
        };
      });

      const resolvedControl: SurveyControlPoint | null = controlPt
        ? (() => {
            const ctrlGhana =
              controlPt.eastingFt && controlPt.northingFt
                ? { eastingFt: controlPt.eastingFt, northingFt: controlPt.northingFt }
                : wgs84ToGhanaGrid(controlPt.lat ?? 0, controlPt.lon ?? 0);
            return {
              id: controlPt.id || `ctrl_${Date.now()}`,
              name: controlPt.name,
              northingFt: ctrlGhana.northingFt,
              eastingFt: ctrlGhana.eastingFt,
              lat: controlPt.lat ?? 0,
              lon: controlPt.lon ?? 0,
              role: 'control',
            };
          })()
        : selectedControlIndex === null
        ? null
        : config.controlPoint ?? null;

      const tieLines =
        resolvedControl && beacons.length > 0
          ? [buildControlTieLine(resolvedControl, beacons[0])]
          : selectedControlIndex === null
          ? []
          : config.tieLines || [];

      const autoGrid = computeGridBoundsForPaperAndScale(
        beacons,
        importPaperSize,
        importScaleRatio,
        importGridInterval
      );

      handleUpdateConfig({
        paperSize: importPaperSize,
        scaleRatio: importScaleRatio,
        scaleText: `Scale 1 : ${importScaleRatio.toLocaleString()}`,
        gridInterval: importGridInterval,
        beacons,
        tieLines,
        controlPoint: resolvedControl,
        includeControlInPlanData: resolvedControl ? true : false,
        showDiagramOfSurvey: resolvedControl ? true : config.showDiagramOfSurvey,
        closurePoint: closurePt
          ? {
              id: closurePt.id || `closure_${Date.now()}`,
              name: closurePt.name,
              northingFt: closurePt.northingFt ?? 0,
              eastingFt: closurePt.eastingFt ?? 0,
              lat: closurePt.lat ?? 0,
              lon: closurePt.lon ?? 0,
              role: 'closure',
            }
          : config.closurePoint,
        eastingMin: autoGrid.eastingMin,
        eastingMax: autoGrid.eastingMax,
        northingMin: autoGrid.northingMin,
        northingMax: autoGrid.northingMax,
        ...getLayoutDimensionsForGrid(importPaperSize, autoGrid.cellsX, autoGrid.cellsY, config.orientation || 'portrait'),
        layoutShiftX: 0,
        layoutShiftY: 0,
        tablePosition: undefined,
        tableCustomWidth: undefined,
        tableCustomScale: undefined,
        northArrowPosition: undefined,
      });

      onDatasetParsed?.(parsedDataset);
      setCsvImportSuccess(`Successfully imported ${beacons.length} beacons onto ${importPaperSize} Canvas!`);
      setTimeout(() => {
        setShowCsvImportModal(false);
        setCsvImportSuccess(null);
      }, 700);
    } catch (err: any) {
      setCsvImportError(err.message || 'Failed to parse CSV coordinates.');
    }
  };

  // Printing & exporting
  const applyPrintStyles = useCallback(() => {
    const currentPaper = config.paperSize || 'A4';
    const paperInfo = getPaperDimensions(currentPaper);
    const isSideBySide = config.diagramViewMode === 'side-by-side';

    const printStyleId = 'cadastral-dynamic-print-style';
    let styleEl = document.getElementById(printStyleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = printStyleId;
      document.head.appendChild(styleEl);
    }
    styleEl.innerHTML = `
      @page {
        size: ${paperInfo.widthMm}mm ${paperInfo.heightMm}mm;
        margin: 0 !important;
      }
      @media print {
        *, *::before, *::after {
          box-sizing: border-box !important;
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
        }
        *::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
          background: transparent !important;
        }
        html, body {
          width: ${paperInfo.widthMm}mm !important;
          height: ${isSideBySide ? 'auto' : `${paperInfo.heightMm}mm`} !important;
          max-height: ${isSideBySide ? 'none' : `${paperInfo.heightMm}mm`} !important;
          overflow: ${isSideBySide ? 'visible' : 'hidden'} !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          scrollbar-width: none !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #root,
        #root > div,
        .cadastral-modal-backdrop,
        .cadastral-modal-container,
        .cadastral-modal-body,
        .cadastral-modal-body > div,
        #cadastral-preview-viewport,
        #cadastral-scalable-canvas-container,
        .cadastral-scalable-container {
          position: static !important;
          top: auto !important;
          left: auto !important;
          margin: 0 !important;
          margin-top: 0 !important;
          margin-bottom: 0 !important;
          margin-left: 0 !important;
          margin-right: 0 !important;
          padding: 0 !important;
          padding-top: 0 !important;
          padding-bottom: 0 !important;
          padding-left: 0 !important;
          padding-right: 0 !important;
          border: none !important;
          box-shadow: none !important;
          transform: none !important;
          width: ${paperInfo.widthMm}mm !important;
          max-width: ${paperInfo.widthMm}mm !important;
          height: auto !important;
          min-height: 0 !important;
          max-height: none !important;
          overflow: visible !important;
          display: block !important;
        }
        #cadastral-print-sheet {
          width: ${paperInfo.widthMm}mm !important;
          height: ${paperInfo.heightMm}mm !important;
          min-width: ${paperInfo.widthMm}mm !important;
          min-height: ${paperInfo.heightMm}mm !important;
          max-width: ${paperInfo.widthMm}mm !important;
          max-height: ${paperInfo.heightMm}mm !important;
          margin: 0 auto !important;
          padding: 8mm !important;
          box-sizing: border-box !important;
          overflow: hidden !important;
          background: #ffffff !important;
          border: none !important;
          box-shadow: none !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          page-break-after: ${isSideBySide ? 'always' : 'avoid'} !important;
          break-after: ${isSideBySide ? 'page' : 'avoid'} !important;
        }
        #cadastral-diagram-print-sheet {
          width: ${paperInfo.widthMm}mm !important;
          height: ${paperInfo.heightMm}mm !important;
          min-width: ${paperInfo.widthMm}mm !important;
          min-height: ${paperInfo.heightMm}mm !important;
          max-width: ${paperInfo.widthMm}mm !important;
          max-height: ${paperInfo.heightMm}mm !important;
          margin: 0 auto !important;
          padding: 8mm !important;
          box-sizing: border-box !important;
          overflow: hidden !important;
          background: #ffffff !important;
          border: none !important;
          box-shadow: none !important;
          page-break-before: always !important;
          break-before: page !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          page-break-after: avoid !important;
          break-after: avoid !important;
        }
        #cadastral-print-sheet .cadastral-diagram-sheet,
        #cadastral-diagram-print-sheet .cadastral-diagram-sheet,
        .cadastral-diagram-sheet {
          width: 100% !important;
          height: 100% !important;
          padding: 0 !important;
          margin: 0 !important;
          overflow: hidden !important;
          box-sizing: border-box !important;
          border: none !important;
          box-shadow: none !important;
        }
      }
    `;
  }, [config.paperSize, config.diagramViewMode]);

  useEffect(() => {
    if (isOpen) {
      applyPrintStyles();
    }
  }, [isOpen, applyPrintStyles]);

  const handlePrint = () => {
    applyPrintStyles();
    window.print();
  };

  const handleDownloadPng = async () => {
    if (!printRef.current) return;
    try {
      setIsExporting(true);
      setExportNotice('Rendering high-resolution Cadastral Sheet PNG...');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const dataUrl = await toPng(printRef.current, {
        quality: 0.98,
        pixelRatio: 3,
        filter: (node) => !(node instanceof Element && node.classList?.contains('no-print')),
      });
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

  const handleShowOnGisMap = () => {
    if (!onShowOnGisMap) return;
    const now = Date.now();
    const points: MapPoint[] = [];
    const cornerCoords: [number, number][] = [];
    let controlCoord: [number, number] | null = null;

    if (config.controlPoint) {
      const ctrlWgs = ghanaGridToWGS84(config.controlPoint.eastingFt, config.controlPoint.northingFt);
      controlCoord = [ctrlWgs.lat, ctrlWgs.lon];
      points.push({
        id: config.controlPoint.id || `gis_ctrl_${now}`,
        name: config.controlPoint.name,
        lat: ctrlWgs.lat,
        lon: ctrlWgs.lon,
        eastingFt: config.controlPoint.eastingFt,
        northingFt: config.controlPoint.northingFt,
        group: 'Control Point (Base)',
        color: '#ef4444',
        markerStyle: 'triangle',
        details: {
          'Northing (X)': `${config.controlPoint.northingFt.toFixed(2)} ft`,
          'Easting (Y)': `${config.controlPoint.eastingFt.toFixed(2)} ft`,
          Role: 'Control Station',
        },
      });
    }

    (config.beacons || []).forEach((b, idx) => {
      const wgs = ghanaGridToWGS84(b.eastingFt, b.northingFt);
      cornerCoords.push([wgs.lat, wgs.lon]);
      points.push({
        id: b.id || `gis_beacon_${now}_${idx + 1}`,
        name: b.name || `Pt #${idx + 1}`,
        lat: wgs.lat,
        lon: wgs.lon,
        eastingFt: b.eastingFt,
        northingFt: b.northingFt,
        group: 'Plot Corner',
        color: '#ec4899',
        markerStyle: 'circle',
        details: {
          'Northing (X)': `${b.northingFt.toFixed(2)} ft`,
          'Easting (Y)': `${b.eastingFt.toFixed(2)} ft`,
          Role: 'Boundary Corner',
        },
      });
    });

    if (config.closurePoint) {
      const clsWgs = ghanaGridToWGS84(config.closurePoint.eastingFt, config.closurePoint.northingFt);
      points.push({
        id: config.closurePoint.id || `gis_closure_${now}`,
        name: config.closurePoint.name,
        lat: clsWgs.lat,
        lon: clsWgs.lon,
        eastingFt: config.closurePoint.eastingFt,
        northingFt: config.closurePoint.northingFt,
        group: 'Closure Control Point',
        color: '#8b5cf6',
        markerStyle: 'square',
        details: {
          'Northing (X)': `${config.closurePoint.northingFt.toFixed(2)} ft`,
          'Easting (Y)': `${config.closurePoint.eastingFt.toFixed(2)} ft`,
          Role: 'Closure Check Station',
        },
      });
    }

    const lines: MapLine[] = [];
    const planLabel = config.locality || config.title || 'Cadastral Parcel';
    if (cornerCoords.length >= 3) {
      lines.push({
        id: `parcel_boundary_gis_${now}`,
        name: `${planLabel} - Parcel Boundary`,
        coordinates: [...cornerCoords, cornerCoords[0]],
        strokeColor: config.colorEdge || '#ec4899',
        strokeWidth: 3,
        fillColor: `${config.colorEdge || '#ec4899'}22`,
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

    if (config.controlPoint && controlCoord && cornerCoords.length > 0) {
      lines.push({
        id: `tie_line_gis_${now}`,
        name: `Tie Line: ${config.controlPoint.name}`,
        coordinates: [controlCoord, cornerCoords[0]],
        strokeColor: '#ef4444',
        strokeWidth: 2,
        dashed: true,
      });
    }

    onShowOnGisMap({
      id: `cadastral_to_gis_${now}`,
      title: config.title || planLabel,
      description: `Plotted ${points.length} stations (${cornerCoords.length} plot corners) from Site Plan Sheet`,
      sourceFormat: 'csv',
      points,
      lines,
      metadata: {
        figureTitle: config.title || planLabel,
        crsUsed: 'Ghana National Grid (EPSG:2136)',
      },
      createdAt: new Date().toISOString(),
    });
  };

  if (!isOpen) return null;

  return (
    <div
      data-paper={config.paperSize || 'A4'}
      data-side-by-side={config.diagramViewMode === 'side-by-side' ? 'true' : 'false'}
      className="cadastral-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="cadastral-modal-container bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-6xl max-h-[96vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modularized Unified Cadastral Header (Fixed at top) */}
        <CadastralModalHeader
          config={config}
          onUpdateConfig={handleUpdateConfig}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          historyLength={history.length}
          futureLength={future.length}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onAutoCenterGrid={handleAutoCenterGrid}
          toolMode={toolMode}
          setToolMode={setToolMode}
          snapSettings={snapSettings}
          setSnapSettings={setSnapSettings}
          draggingElement={draggingElement}
          onLayoutMouseDown={handleLayoutMouseDown}
          previewZoom={previewZoom}
          setPreviewZoom={setPreviewZoom}
          previewFitScale={previewFitScale}
          onResetLabelOffsets={handleResetLabelOffsets}
          onTriggerBackToCsv={handleTriggerBackToCsv}
          onShowOnGisMap={onShowOnGisMap ? handleShowOnGisMap : undefined}
          onOpenCsvImportModal={() => setShowCsvImportModal(true)}
          onOpenUserGuide={onOpenUserGuide}
          onPrint={handlePrint}
          onExportDXF={handleExportDXF}
          onExportDWG={handleExportDWG}
          onDownloadPng={handleDownloadPng}
          isExporting={isExporting}
          onClose={onClose}
        />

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
                id="cadastral-preview-viewport"
                onWheel={handlePreviewWheel}
                onMouseDown={toolMode === 'pan' ? handleStartPan : undefined}
                className={`w-full flex flex-col items-center justify-start overflow-auto relative touch-pan-x touch-pan-y py-2 print:overflow-visible print:p-0 print:m-0 print:h-auto print:w-auto ${
                  toolMode === 'pan' ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
                }`}
              >
                {/* Scalable Container with Pan Translation */}
                <div
                  id="cadastral-scalable-canvas-container"
                  style={{
                    transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${previewZoom})`,
                    transformOrigin: 'top center',
                    width: `${paperDim.previewWidthPx}px`,
                    height: `${paperDim.previewHeightPx}px`,
                    marginBottom:
                      previewZoom < 1 ? `${-(paperDim.previewHeightPx * (1 - previewZoom))}px` : '16px',
                  }}
                  className="cadastral-scalable-container transition-transform duration-75 print:transform-none print:m-0 print:p-0 print:w-auto print:h-auto print:overflow-visible flex-shrink-0"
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
                      className="shadow-2xl relative select-none border border-neutral-300 box-border print:m-0 print:p-0 print:border-none print:shadow-none print:overflow-hidden bg-white flex flex-col justify-between"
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
                    <div
                      className={
                        config.diagramViewMode === 'side-by-side'
                          ? 'flex flex-col xl:flex-row items-center gap-6 print:block print:m-0 print:p-0'
                          : 'print:m-0 print:p-0'
                      }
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
                        {/* Master Outer Border with Neatline */}
                        <div
                          style={{
                            borderWidth: `${Math.max(2, Math.round(2.5 * scaleFactor))}px`,
                          }}
                          className="border-black w-full h-full flex flex-col justify-between box-border relative"
                        >
                          {/* Header: Title, Client, Scale, Area, Locality */}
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

                          {/* Main Cadastral Map Canvas & Grid */}
                          <div
                            ref={mapAreaContainerRef}
                            className="relative flex-1 flex flex-col items-center justify-center overflow-visible"
                          >
                            <div
                              className="relative overflow-visible"
                              style={{ width: `${mapBoxWidth}px`, height: `${mapBoxHeight}px` }}
                            >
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
                                sheetFrameBounds={sheetFrameBounds}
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
                                previewZoom={previewZoom}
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

                        {/* Interactive Full-Sheet Inquiry Overlay */}
                        <CadastralSheetInquiryOverlay
                          inquiryMode={inquiryMode}
                          clickedInquiryPoints={clickedInquiryPoints}
                          sheetHoverPos={sheetHoverPos}
                          activeSheetSnap={activeSheetSnap}
                          scaleRatio={config.scaleRatio || 2500}
                          showInquiryExitPrompt={showInquiryExitPrompt}
                          onMouseMove={handleSheetInquiryMouseMove}
                          onMouseLeave={handleSheetInquiryMouseLeave}
                          onClick={handleSheetInquiryClick}
                          onExitTool={handleExitInquiryTool}
                          onResumeTool={() => setShowInquiryExitPrompt(false)}
                        />
                      </div>

                      {config.diagramViewMode === 'side-by-side' && (
                        <div
                          id="cadastral-diagram-print-sheet"
                          data-paper={config.paperSize || 'A4'}
                          style={{
                            width: `${paperDim.previewWidthPx}px`,
                            height: `${paperDim.previewHeightPx}px`,
                          }}
                          className="shadow-2xl relative select-none border border-neutral-300 box-border print:break-before-page print:m-0 print:p-0 print:border-none print:shadow-none print:overflow-hidden bg-white flex flex-col justify-between"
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
        </div>

        {/* Modularized INQUIRY & INSPECTION TERMINAL */}
        {activeTab === 'preview' && (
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
        )}

        {/* Modularized Modal Bottom Status Footer */}
        <CadastralModalFooter config={config} exportNotice={exportNotice} />
      </div>

      {/* Modularized Direct CSV Import Modal Dialog */}
      <CadastralCsvImportModal
        isOpen={showCsvImportModal}
        onClose={() => {
          setShowCsvImportModal(false);
          setCsvImportError(null);
        }}
        onApplyImport={handleApplyCsvImport}
        initialPaperSize={config.paperSize || 'A4'}
        initialScaleRatio={config.scaleRatio || 2500}
        initialGridInterval={config.gridInterval || 1000}
        errorMessage={csvImportError}
        successMessage={csvImportSuccess}
      />

      {/* AutoCAD DXF / DWG Selective Export Modal */}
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
