import React, { useRef, useState, useEffect, useMemo } from 'react';
import {
  CadProject,
  CadBeacon,
  CadLine,
  CadParcel,
  CadAnnotation,
  CadLayoutSheet,
  CadToolType,
  SnapMode,
  BeaconSymbology,
} from '../../types/cadSurveyTypes';
import { calculateBearingAndDistance, calculateParcelArea } from '../../utils/cadastralPlan';
import { findSnapCandidate, SnapSettings, SnapTarget } from '../../utils/cadSnapEngine';
import { ContextMenuState } from './CadContextMenu';
import {
  Move,
  Copy,
  RotateCw,
  RotateCcw,
  Scissors,
  Maximize2,
  Minimize2,
  Spline,
  GitMerge,
  Ruler,
  Plus,
  CircleDot,
  CornerUpRight,
  Check,
  X,
  Keyboard,
  Info,
  Type,
  Trash2,
  Edit3,
} from 'lucide-react';

interface CadCanvasProps {
  project: CadProject;
  activeTool: CadToolType;
  onSetTool?: (tool: CadToolType) => void;
  snapMode: SnapMode;
  selectedElementId: string | null;
  selectedElementType: 'beacon' | 'line' | 'parcel' | 'annotation' | 'sheet' | null;
  onSelectElement: (type: 'beacon' | 'line' | 'parcel' | 'annotation' | 'sheet' | null, id: string | null) => void;
  onAddBeacon: (eastingFt: number, northingFt: number) => void;
  onUpdateBeaconPos: (id: string, eastingFt: number, northingFt: number) => void;
  onAddLineFromTo: (fromId: string, toId: string) => void;
  onMeasureClick: (eastingFt: number, northingFt: number) => void;
  cursorPos: { eastingFt: number; northingFt: number } | null;
  setCursorPos: (pos: { eastingFt: number; northingFt: number } | null) => void;
  zoom: number;
  panOffset: { x: number; y: number };
  setPanOffset: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  showGrid: boolean;
  gridIntervalFt: number;
  showDimensions: boolean;
  showBeaconLabels: boolean;
  activeSheet: CadLayoutSheet | null;
  onOpenContextMenu: (state: ContextMenuState) => void;
  // CAD Editing Actions
  onMoveElements: (deltaE: number, deltaN: number, beaconIds?: string[], lineIds?: string[], parcelIds?: string[], annotationIds?: string[]) => void;
  onCopyElements: (deltaE: number, deltaN: number, beaconIds?: string[], lineIds?: string[], parcelIds?: string[], annotationIds?: string[]) => void;
  onRotateElements: (baseE: number, baseN: number, angleDeg: number, beaconIds?: string[], lineIds?: string[], parcelIds?: string[], annotationIds?: string[]) => void;
  onUpdateAnnotationPos?: (id: string, eastingFt: number, northingFt: number) => void;
  onUpdateAnnotation?: (ann: CadAnnotation) => void;
  onDeleteAnnotation?: (id: string) => void;
  onEditAnnotation?: (id: string) => void;
  onCommitDrag?: () => void;
  onTrimLine: (subjectId: string, boundaryId: string, clickE: number, clickN: number) => void;
  onExtendLine: (subjectId: string, boundaryId: string) => void;
  onOffsetLine: (lineId: string, distanceFt: number, side: 'left' | 'right') => void;
  onSplitLine: (lineId: string, splitE: number, splitN: number) => void;
  onJoinLines: (line1Id: string, line2Id: string) => void;
  onUpdateLayoutCorners: (corners: { eastingMin: number; eastingMax: number; northingMin: number; northingMax: number }) => void;
  onLogTerminal?: (type: 'info' | 'cogo' | 'cmd' | 'error' | 'success' | 'warn', message: string, data?: any) => void;
  onFitExtents?: () => void;
  onImportCSV?: () => void;
  onImportDXF?: () => void;
  onLoadSampleData?: () => void;
  showSheetFrame?: boolean;
}

export const CadCanvas: React.FC<CadCanvasProps> = ({
  project,
  activeTool,
  onSetTool,
  snapMode,
  selectedElementId,
  selectedElementType,
  onSelectElement,
  onAddBeacon,
  onUpdateBeaconPos,
  onAddLineFromTo,
  onMeasureClick,
  cursorPos,
  setCursorPos,
  zoom,
  panOffset,
  setPanOffset,
  setZoom,
  showGrid,
  gridIntervalFt,
  showDimensions,
  showBeaconLabels,
  activeSheet,
  onOpenContextMenu,
  onMoveElements,
  onCopyElements,
  onRotateElements,
  onUpdateAnnotationPos,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onEditAnnotation,
  onCommitDrag,
  onTrimLine,
  onExtendLine,
  onOffsetLine,
  onSplitLine,
  onJoinLines,
  onUpdateLayoutCorners,
  onLogTerminal,
  onFitExtents,
  onImportCSV,
  onImportDXF,
  onLoadSampleData,
  showSheetFrame = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Tool-specific interaction states
  const [toolStep, setToolStep] = useState<number>(1); // 1: Select, 2: Basepoint, 3: Target/Displacement
  const [toolSelectedBeacons, setToolSelectedBeacons] = useState<string[]>([]);
  const [toolSelectedLines, setToolSelectedLines] = useState<string[]>([]);
  const [toolSelectedParcels, setToolSelectedParcels] = useState<string[]>([]);
  const [toolSelectedAnnotations, setToolSelectedAnnotations] = useState<string[]>([]);
  const [basePoint, setBasePoint] = useState<{ easting: number; northing: number } | null>(null);

  // Line / Trim / Extend / Measure specific states
  const [firstSelectedLineId, setFirstSelectedLineId] = useState<string | null>(null);
  const [activeStartBeaconId, setActiveStartBeaconId] = useState<string | null>(null);
  const [measureStartPoint, setMeasureStartPoint] = useState<{ easting: number; northing: number } | null>(null);
  const [fourCornerPoints, setFourCornerPoints] = useState<{ easting: number; northing: number }[]>([]);
  const [draggingBeaconId, setDraggingBeaconId] = useState<string | null>(null);
  const [draggingAnnotationId, setDraggingAnnotationId] = useState<string | null>(null);

  // Snapping state
  const [activeSnap, setActiveSnap] = useState<SnapTarget | null>(null);

  // Synchronize initial selections and log tool instructions when activeTool changes
  useEffect(() => {
    // Reset internal tool steps
    setToolStep(1);
    setBasePoint(null);
    setFirstSelectedLineId(null);
    setActiveStartBeaconId(null);
    setMeasureStartPoint(null);
    setFourCornerPoints([]);

    // Pre-populate tool selection if an element was already selected
    const initialB: string[] = [];
    const initialL: string[] = [];
    const initialP: string[] = [];

    if (selectedElementId) {
      if (selectedElementType === 'beacon') initialB.push(selectedElementId);
      if (selectedElementType === 'line') initialL.push(selectedElementId);
      if (selectedElementType === 'parcel') initialP.push(selectedElementId);
    }

    setToolSelectedBeacons(initialB);
    setToolSelectedLines(initialL);
    setToolSelectedParcels(initialP);

    // Provide terminal guidance
    if (!onLogTerminal) return;

    switch (activeTool) {
      case 'move':
        onLogTerminal(
          'cmd',
          `MOVE > Step 1: Click objects (beacons/lines/parcels) to select. Press [ENTER] or click 'Confirm Selection' when done.`
        );
        break;
      case 'copy':
        onLogTerminal(
          'cmd',
          `COPY > Step 1: Click objects to duplicate. Press [ENTER] or click 'Confirm Selection' when done.`
        );
        break;
      case 'rotate':
        onLogTerminal(
          'cmd',
          `ROTATE > Step 1: Click objects to rotate. Press [ENTER] or click 'Confirm Selection' when done.`
        );
        break;
      case 'trim':
        onLogTerminal(
          'cmd',
          `TRIM > Step 1: Click cutting-edge boundary line.`
        );
        break;
      case 'extend':
        onLogTerminal(
          'cmd',
          `EXTEND > Step 1: Click boundary line to extend towards.`
        );
        break;
      case 'offset':
        onLogTerminal(
          'cmd',
          `OFFSET > Click any boundary line to create a 50 ft parallel offset line.`
        );
        break;
      case 'split':
        onLogTerminal(
          'cmd',
          `SPLIT > Click anywhere along a line segment to insert a new beacon and divide it into two lines.`
        );
        break;
      case 'join':
        onLogTerminal(
          'cmd',
          `JOIN > Step 1: Click first line segment.`
        );
        break;
      case 'measure':
        onLogTerminal(
          'cmd',
          `MEASURE > Step 1: Click origin point (or snap to beacon) to measure inverse bearing & distance.`
        );
        break;
      case 'line':
        onLogTerminal(
          'cmd',
          `LINE > Step 1: Click start beacon/point.`
        );
        break;
      case 'beacon':
        onLogTerminal(
          'cmd',
          `BEACON > Click anywhere on canvas or grid intersection to place a new survey beacon.`
        );
        break;
      case 'four_corner':
        onLogTerminal(
          'cmd',
          `4-CORNER > Click 4 corner points on canvas to define the layout sheet neatline boundary.`
        );
        break;
      case 'select':
      default:
        onLogTerminal(
          'info',
          `SELECT > Click elements to inspect properties, drag beacons to adjust, or right-click for quick actions.`
        );
        break;
    }
  }, [activeTool]);

  // Convert screen coordinates to world coordinates (Ghana Grid in Feet)
  const screenToWorld = (screenX: number, screenY: number): { easting: number; northing: number } => {
    if (!containerRef.current) return { easting: 0, northing: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const worldCenterE = activeSheet?.centerEasting !== undefined ? activeSheet.centerEasting : 0;
    const worldCenterN = activeSheet?.centerNorthing !== undefined ? activeSheet.centerNorthing : 0;

    const relX = (screenX - rect.left - centerX - panOffset.x) / zoom;
    const relY = (screenY - rect.top - centerY - panOffset.y) / zoom;

    const easting = worldCenterE + relX;
    const northing = worldCenterN - relY;

    return {
      easting: Math.round(easting * 100) / 100,
      northing: Math.round(northing * 100) / 100,
    };
  };

  // Convert Ghana Grid Coordinates (Easting, Northing) to Screen Pixels
  const worldToScreen = (easting: number, northing: number): { x: number; y: number } => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const worldCenterE = activeSheet?.centerEasting !== undefined ? activeSheet.centerEasting : 0;
    const worldCenterN = activeSheet?.centerNorthing !== undefined ? activeSheet.centerNorthing : 0;

    const relX = (easting - worldCenterE) * zoom;
    const relY = -(northing - worldCenterN) * zoom;

    return {
      x: centerX + panOffset.x + relX,
      y: centerY + panOffset.y + relY,
    };
  };

  // Wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
    setZoom((prev) => Math.min(Math.max(prev * zoomFactor, 0.05), 20));
  };

  // Mobile 2-finger pinch zoom and touch panning
  const touchStartDistRef = useRef<number | null>(null);
  const touchStartZoomRef = useRef<number>(zoom);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        touchStartDistRef.current = dist;
        touchStartZoomRef.current = zoom;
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
          const nextZoom = Math.min(Math.max(touchStartZoomRef.current * factor, 0.05), 20);
          setZoom(nextZoom);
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
  }, [zoom]);

  // Mouse Move: Coordinate Tracking & Snapping
  const handleMouseMove = (e: React.MouseEvent) => {
    const rawPos = screenToWorld(e.clientX, e.clientY);

    // Run snap engine
    if (snapMode !== 'none') {
      const snapConfig: SnapSettings = {
        grid: snapMode === 'grid' || snapMode === 'all',
        gridIntervalFt: gridIntervalFt || 1000,
        endpoint: snapMode === 'endpoint' || snapMode === 'all',
        midpoint: snapMode === 'midpoint' || snapMode === 'all',
        intersection: snapMode === 'intersection' || snapMode === 'all',
        perpendicular: snapMode === 'all',
        polarAngle: snapMode === 'polar_angle' || snapMode === 'all',
        polarAngleStepDeg: 45,
        snapRadiusPx: 16,
      };

      const anchor = basePoint
        ? { eastingFt: basePoint.easting, northingFt: basePoint.northing }
        : activeStartBeaconId
        ? (() => {
            const b = project.beacons.find((item) => item.id === activeStartBeaconId);
            return b ? { eastingFt: b.eastingFt, northingFt: b.northingFt } : undefined;
          })()
        : measureStartPoint
        ? { eastingFt: measureStartPoint.easting, northingFt: measureStartPoint.northing }
        : undefined;

      const snap = findSnapCandidate(rawPos.easting, rawPos.northing, project.beacons, project.lines, zoom, snapConfig, anchor);
      setActiveSnap(snap);

      if (snap) {
        setCursorPos({ eastingFt: snap.eastingFt, northingFt: snap.northingFt });
      } else {
        setCursorPos({ eastingFt: rawPos.easting, northingFt: rawPos.northing });
      }
    } else {
      setActiveSnap(null);
      setCursorPos({ eastingFt: rawPos.easting, northingFt: rawPos.northing });
    }

    if (isPanning) {
      setPanOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
      return;
    }

    if (draggingBeaconId) {
      const targetE = activeSnap ? activeSnap.eastingFt : rawPos.easting;
      const targetN = activeSnap ? activeSnap.northingFt : rawPos.northing;
      onUpdateBeaconPos(draggingBeaconId, targetE, targetN);
    }

    if (draggingAnnotationId && onUpdateAnnotationPos) {
      const targetE = activeSnap ? activeSnap.eastingFt : rawPos.easting;
      const targetN = activeSnap ? activeSnap.northingFt : rawPos.northing;
      onUpdateAnnotationPos(draggingAnnotationId, targetE, targetN);
    }
  };

  // Helper to advance selection in Move / Copy / Rotate
  const handleConfirmSelection = () => {
    let effectiveB = [...toolSelectedBeacons];
    let effectiveL = [...toolSelectedLines];
    let effectiveP = [...toolSelectedParcels];
    let effectiveA = [...toolSelectedAnnotations];

    // If user confirmed with 0 items selected, auto-select all beacons, lines & annotations or active selection
    if (effectiveB.length === 0 && effectiveL.length === 0 && effectiveP.length === 0 && effectiveA.length === 0) {
      if (selectedElementId) {
        if (selectedElementType === 'beacon') effectiveB.push(selectedElementId);
        if (selectedElementType === 'line') effectiveL.push(selectedElementId);
        if (selectedElementType === 'parcel') effectiveP.push(selectedElementId);
        if (selectedElementType === 'annotation') effectiveA.push(selectedElementId);
      } else {
        effectiveB = project.beacons.map((b) => b.id);
        effectiveL = project.lines.map((l) => l.id);
        effectiveP = project.parcels.map((p) => p.id);
        effectiveA = (project.annotations || []).map((a) => a.id);
      }
      setToolSelectedBeacons(effectiveB);
      setToolSelectedLines(effectiveL);
      setToolSelectedParcels(effectiveP);
      setToolSelectedAnnotations(effectiveA);
    }

    const totalCount = effectiveB.length + effectiveL.length + effectiveP.length + effectiveA.length;
    setToolStep(2);

    if (onLogTerminal) {
      onLogTerminal(
        'cmd',
        `${activeTool.toUpperCase()} > Step 2: ${totalCount} objects selected. Specify BASE POINT (click on beacon or canvas point).`
      );
    }
  };

  // Helper to Select All items on canvas for active tool
  const handleSelectAllForTool = () => {
    const allB = project.beacons.map((b) => b.id);
    const allL = project.lines.map((l) => l.id);
    const allP = project.parcels.map((p) => p.id);
    const allA = (project.annotations || []).map((a) => a.id);
    setToolSelectedBeacons(allB);
    setToolSelectedLines(allL);
    setToolSelectedParcels(allP);
    setToolSelectedAnnotations(allA);
    if (onLogTerminal) {
      onLogTerminal('info', `Selected all ${allB.length} beacons, ${allL.length} lines, and ${allA.length} text annotations.`);
    }
  };

  // Helper to cancel tool and return to select
  const handleCancelTool = () => {
    setToolStep(1);
    setBasePoint(null);
    setFirstSelectedLineId(null);
    setActiveStartBeaconId(null);
    setMeasureStartPoint(null);
    setFourCornerPoints([]);
    setToolSelectedBeacons([]);
    setToolSelectedLines([]);
    setToolSelectedParcels([]);
    setToolSelectedAnnotations([]);
    if (onSetTool) onSetTool('select');
    if (onLogTerminal) onLogTerminal('info', 'Command cancelled.');
  };

  // Global Keyboard Shortcuts (Enter, Space, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in text inputs or textareas
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        handleCancelTool();
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (activeTool === 'measure') {
          e.preventDefault();
          handleCancelTool();
        } else if ((activeTool === 'move' || activeTool === 'copy' || activeTool === 'rotate') && toolStep === 1) {
          e.preventDefault();
          handleConfirmSelection();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTool, toolStep, toolSelectedBeacons, toolSelectedLines, toolSelectedParcels, selectedElementId, selectedElementType, project]);

  // Mouse Down handler
  const handleMouseDown = (e: React.MouseEvent) => {
    // Middle click or Alt-click -> pan
    if (e.button === 1 || activeTool === 'pan' || (e.button === 0 && e.altKey)) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      return;
    }

    if (e.button === 0) {
      const rawPos = screenToWorld(e.clientX, e.clientY);
      const effectivePos = activeSnap ? { easting: activeSnap.eastingFt, northing: activeSnap.northingFt } : rawPos;

      // 1. BEACON TOOL
      if (activeTool === 'beacon') {
        onAddBeacon(effectivePos.easting, effectivePos.northing);
        if (onLogTerminal) {
          onLogTerminal('success', `Beacon placed at Easting: ${effectivePos.easting.toFixed(2)}, Northing: ${effectivePos.northing.toFixed(2)}`);
        }
        return;
      }

      // 2. MEASURE TOOL (2-click inverse)
      if (activeTool === 'measure') {
        if (!measureStartPoint) {
          setMeasureStartPoint(effectivePos);
          if (onLogTerminal) {
            onLogTerminal('cmd', `MEASURE > First point set (${effectivePos.easting.toFixed(2)}, ${effectivePos.northing.toFixed(2)}). Click destination point.`);
          }
        } else {
          const { distanceFt, bearingFormatted } = calculateBearingAndDistance(
            measureStartPoint.easting,
            measureStartPoint.northing,
            effectivePos.easting,
            effectivePos.northing
          );
          const dE = effectivePos.easting - measureStartPoint.easting;
          const dN = effectivePos.northing - measureStartPoint.northing;
          const distM = distanceFt * 0.3048;

          if (onLogTerminal) {
            onLogTerminal(
              'cogo',
              `INVERSE RESULT: Distance = ${distanceFt.toFixed(2)} ft (${distM.toFixed(3)} m) | Bearing = ${bearingFormatted} | ΔE = ${dE.toFixed(2)} ft, ΔN = ${dN.toFixed(2)} ft`
            );
          }
          onMeasureClick(effectivePos.easting, effectivePos.northing);
          setMeasureStartPoint(null);
        }
        return;
      }

      // 3. MOVE TOOL
      if (activeTool === 'move') {
        if (toolStep === 1) {
          // If user clicked canvas in step 1, advance to basepoint with all objects or current selection
          handleConfirmSelection();
        } else if (toolStep === 2) {
          // Set base point
          setBasePoint(effectivePos);
          setToolStep(3);
          if (onLogTerminal) {
            onLogTerminal(
              'cmd',
              `MOVE > Step 3: Base point set at (${effectivePos.easting.toFixed(0)}, ${effectivePos.northing.toFixed(0)}). Move mouse to target position and CLICK to place.`
            );
          }
        } else if (toolStep === 3 && basePoint) {
          // Execute Move
          const deltaE = effectivePos.easting - basePoint.easting;
          const deltaN = effectivePos.northing - basePoint.northing;
          onMoveElements(deltaE, deltaN, toolSelectedBeacons, toolSelectedLines, toolSelectedParcels, toolSelectedAnnotations);
          setBasePoint(null);
          setToolStep(1);
          if (onSetTool) onSetTool('select');
        }
        return;
      }

      // 4. COPY TOOL
      if (activeTool === 'copy') {
        if (toolStep === 1) {
          handleConfirmSelection();
        } else if (toolStep === 2) {
          setBasePoint(effectivePos);
          setToolStep(3);
          if (onLogTerminal) {
            onLogTerminal(
              'cmd',
              `COPY > Step 3: Base point set. Move mouse to target position and CLICK to place duplicate.`
            );
          }
        } else if (toolStep === 3 && basePoint) {
          const deltaE = effectivePos.easting - basePoint.easting;
          const deltaN = effectivePos.northing - basePoint.northing;
          onCopyElements(deltaE, deltaN, toolSelectedBeacons, toolSelectedLines, toolSelectedParcels, toolSelectedAnnotations);
          setBasePoint(null);
          setToolStep(1);
          if (onSetTool) onSetTool('select');
        }
        return;
      }

      // 5. ROTATE TOOL
      if (activeTool === 'rotate') {
        if (toolStep === 1) {
          handleConfirmSelection();
        } else if (toolStep === 2) {
          setBasePoint(effectivePos);
          setToolStep(3);
          if (onLogTerminal) {
            onLogTerminal(
              'cmd',
              `ROTATE > Step 3: Center set at (${effectivePos.easting.toFixed(0)}, ${effectivePos.northing.toFixed(0)}). Move cursor to set angle and CLICK to execute rotation.`
            );
          }
        } else if (toolStep === 3 && basePoint) {
          const dx = effectivePos.easting - basePoint.easting;
          const dy = effectivePos.northing - basePoint.northing;
          let angleDeg = (Math.atan2(dx, dy) * 180) / Math.PI;
          if (angleDeg < 0) angleDeg += 360;
          onRotateElements(basePoint.easting, basePoint.northing, angleDeg, toolSelectedBeacons, toolSelectedLines, toolSelectedParcels, toolSelectedAnnotations);
          setBasePoint(null);
          setToolStep(1);
          if (onSetTool) onSetTool('select');
        }
        return;
      }

      // 6. FOUR CORNER LAYOUT POSITIONING TOOL
      if (activeTool === 'four_corner') {
        const nextPts = [...fourCornerPoints, effectivePos];
        if (nextPts.length >= 4) {
          const eMin = Math.min(...nextPts.map((p) => p.easting));
          const eMax = Math.max(...nextPts.map((p) => p.easting));
          const nMin = Math.min(...nextPts.map((p) => p.northing));
          const nMax = Math.max(...nextPts.map((p) => p.northing));
          onUpdateLayoutCorners({ eastingMin: eMin, eastingMax: eMax, northingMin: nMin, northingMax: nMax });
          setFourCornerPoints([]);
          if (onSetTool) onSetTool('select');
        } else {
          setFourCornerPoints(nextPts);
          if (onLogTerminal) {
            onLogTerminal('info', `4-Corner: Point ${nextPts.length}/4 set at (${effectivePos.easting.toFixed(0)}, ${effectivePos.northing.toFixed(0)})`);
          }
        }
        return;
      }

      // 7. SELECT TOOL: Click canvas background -> deselect
      if (activeTool === 'select') {
        onSelectElement(null, null);
      }
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    if (draggingBeaconId || draggingAnnotationId) {
      if (onCommitDrag) onCommitDrag();
    }
    setDraggingBeaconId(null);
    setDraggingAnnotationId(null);
  };

  // Right-click Context Menu
  const handleContextMenu = (
    e: React.MouseEvent,
    targetType: 'beacon' | 'line' | 'parcel' | 'annotation' | 'canvas',
    targetId?: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const rawPos = screenToWorld(e.clientX, e.clientY);
    onOpenContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      worldEasting: rawPos.easting,
      worldNorthing: rawPos.northing,
      targetType,
      targetId,
    });
  };

  // Toggle selection helper for multi-step tools
  const toggleToolSelection = (type: 'beacon' | 'line' | 'parcel' | 'annotation', id: string) => {
    if (type === 'beacon') {
      setToolSelectedBeacons((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    } else if (type === 'line') {
      setToolSelectedLines((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    } else if (type === 'parcel') {
      setToolSelectedParcels((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    } else if (type === 'annotation') {
      setToolSelectedAnnotations((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    }
  };

  // Render Beacon Symbology
  const renderBeaconSymbol = (beacon: CadBeacon, isSelected: boolean) => {
    const { x, y } = worldToScreen(beacon.eastingFt, beacon.northingFt);
    const size = 13;

    const isToolSelected = toolSelectedBeacons.includes(beacon.id);

    let symbolElement = null;
    switch (beacon.beaconType) {
      case 'control_station':
        symbolElement = (
          <polygon
            points={`${x},${y - size} ${x - size},${y + size * 0.8} ${x + size},${y + size * 0.8}`}
            fill="#eab308"
            stroke="#000000"
            strokeWidth="1.8"
          />
        );
        break;
      case 'tbm':
        symbolElement = (
          <g>
            <circle cx={x} cy={y} r={size * 0.8} fill="#38bdf8" stroke="#000000" strokeWidth="1.8" />
            <line x1={x - size} y1={y} x2={x + size} y2={y} stroke="#000000" strokeWidth="1.8" />
            <line x1={x} y1={y - size} x2={x} y2={y + size} stroke="#000000" strokeWidth="1.8" />
          </g>
        );
        break;
      case 'iron_pin':
        symbolElement = (
          <polygon
            points={`${x},${y - size * 0.8} ${x + size * 0.8},${y} ${x},${y + size * 0.8} ${x - size * 0.8},${y}`}
            fill="#a855f7"
            stroke="#000000"
            strokeWidth="1.8"
          />
        );
        break;
      case 'boundary_tree':
        symbolElement = (
          <circle cx={x} cy={y} r={size * 0.8} fill="#22c55e" stroke="#000000" strokeWidth="1.8" />
        );
        break;
      case 'concrete_pillar':
      default:
        symbolElement = (
          <g>
            <circle cx={x} cy={y} r={size * 0.7} fill="#ffffff" stroke="#000000" strokeWidth="2" />
            <circle cx={x} cy={y} r={2.5} fill="#000000" />
          </g>
        );
        break;
    }

    return (
      <g
        key={beacon.id}
        className="cursor-pointer transition-transform group"
        onClick={(e) => {
          e.stopPropagation();
          if (activeTool === 'line') {
            if (!activeStartBeaconId) {
              setActiveStartBeaconId(beacon.id);
              if (onLogTerminal) onLogTerminal('cmd', `LINE > Start set at ${beacon.name}. Click endpoint beacon or point.`);
            } else if (activeStartBeaconId !== beacon.id) {
              onAddLineFromTo(activeStartBeaconId, beacon.id);
              setActiveStartBeaconId(null);
            }
          } else if ((activeTool === 'move' || activeTool === 'copy' || activeTool === 'rotate') && toolStep === 1) {
            toggleToolSelection('beacon', beacon.id);
          } else if ((activeTool === 'move' || activeTool === 'copy' || activeTool === 'rotate') && toolStep === 2) {
            setBasePoint({ easting: beacon.eastingFt, northing: beacon.northingFt });
            setToolStep(3);
            if (onLogTerminal) {
              onLogTerminal('cmd', `${activeTool.toUpperCase()} > Base point snapped to ${beacon.name}. Click destination to place.`);
            }
          } else if ((activeTool === 'move' || activeTool === 'copy' || activeTool === 'rotate') && toolStep === 3 && basePoint) {
            const deltaE = beacon.eastingFt - basePoint.easting;
            const deltaN = beacon.northingFt - basePoint.northing;
            if (activeTool === 'move') {
              onMoveElements(deltaE, deltaN, toolSelectedBeacons, toolSelectedLines, toolSelectedParcels, toolSelectedAnnotations);
            } else if (activeTool === 'copy') {
              onCopyElements(deltaE, deltaN, toolSelectedBeacons, toolSelectedLines, toolSelectedParcels, toolSelectedAnnotations);
            } else if (activeTool === 'rotate') {
              const dx = beacon.eastingFt - basePoint.easting;
              const dy = beacon.northingFt - basePoint.northing;
              let angleDeg = (Math.atan2(dx, dy) * 180) / Math.PI;
              if (angleDeg < 0) angleDeg += 360;
              onRotateElements(basePoint.easting, basePoint.northing, angleDeg, toolSelectedBeacons, toolSelectedLines, toolSelectedParcels, toolSelectedAnnotations);
            }
            setBasePoint(null);
            setToolStep(1);
            if (onSetTool) onSetTool('select');
          } else {
            onSelectElement('beacon', beacon.id);
          }
        }}
        onMouseDown={(e) => {
          if (activeTool === 'select' && e.button === 0) {
            e.stopPropagation();
            setDraggingBeaconId(beacon.id);
            onSelectElement('beacon', beacon.id);
          }
        }}
        onContextMenu={(e) => handleContextMenu(e, 'beacon', beacon.id)}
      >
        {/* Selection / Active Halo */}
        {(isSelected || isToolSelected || activeStartBeaconId === beacon.id) && (
          <circle
            cx={x}
            cy={y}
            r={size + 6}
            fill="none"
            stroke={activeStartBeaconId === beacon.id ? '#22c55e' : isToolSelected ? '#38bdf8' : '#f59e0b'}
            strokeWidth="2.5"
            strokeDasharray="4 2"
            className="animate-pulse"
          />
        )}

        {symbolElement}

        {/* Beacon Name Label */}
        {showBeaconLabels && (
          <g transform={`translate(${x + 10 + (beacon.offsetX || 0)}, ${y - 8 + (beacon.offsetY || 0)})`}>
            <rect
              x="-3"
              y="-11"
              width={beacon.name.length * 6.8 + 6}
              height="15"
              fill="rgba(15, 23, 42, 0.88)"
              rx="4"
              className="group-hover:fill-slate-900"
            />
            <text
              x="0"
              y="0"
              fill="#f8fafc"
              fontSize="10"
              fontWeight="bold"
              fontFamily="monospace"
              className="select-none pointer-events-none"
            >
              {beacon.name}
            </text>
          </g>
        )}
      </g>
    );
  };

  // Render Background Grid
  const renderGridLines = () => {
    if (!showGrid || !containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();

    const topLeft = screenToWorld(0, 0);
    const botRight = screenToWorld(rect.width, rect.height);

    const minE = Math.min(topLeft.easting, botRight.easting);
    const maxE = Math.max(topLeft.easting, botRight.easting);
    const minN = Math.min(topLeft.northing, botRight.northing);
    const maxN = Math.max(topLeft.northing, botRight.northing);

    const interval = gridIntervalFt || 1000;
    const startE = Math.floor(minE / interval) * interval;
    const endE = Math.ceil(maxE / interval) * interval;
    const startN = Math.floor(minN / interval) * interval;
    const endN = Math.ceil(maxN / interval) * interval;

    const gridLines = [];

    // Vertical Easting lines
    for (let e = startE; e <= endE; e += interval) {
      const pTop = worldToScreen(e, maxN);
      const pBot = worldToScreen(e, minN);
      gridLines.push(
        <g key={`e_${e}`}>
          <line
            x1={pTop.x}
            y1={pTop.y}
            x2={pBot.x}
            y2={pBot.y}
            stroke={e % (interval * 5) === 0 ? 'rgba(148, 163, 184, 0.28)' : 'rgba(148, 163, 184, 0.12)'}
            strokeWidth={e % (interval * 5) === 0 ? '1.5' : '1'}
          />
          <text
            x={pTop.x + 4}
            y={20}
            fill="rgba(148, 163, 184, 0.55)"
            fontSize="9"
            fontFamily="monospace"
            className="select-none"
          >
            {e.toLocaleString()} ft E
          </text>
        </g>
      );
    }

    // Horizontal Northing lines
    for (let n = startN; n <= endN; n += interval) {
      const pLeft = worldToScreen(minE, n);
      const pRight = worldToScreen(maxE, n);
      gridLines.push(
        <g key={`n_${n}`}>
          <line
            x1={pLeft.x}
            y1={pLeft.y}
            x2={pRight.x}
            y2={pRight.y}
            stroke={n % (interval * 5) === 0 ? 'rgba(148, 163, 184, 0.28)' : 'rgba(148, 163, 184, 0.12)'}
            strokeWidth={n % (interval * 5) === 0 ? '1.5' : '1'}
          />
          <text
            x={10}
            y={pLeft.y - 4}
            fill="rgba(148, 163, 184, 0.55)"
            fontSize="9"
            fontFamily="monospace"
            className="select-none"
          >
            {n.toLocaleString()} ft N
          </text>
        </g>
      );
    }

    return <g className="grid-layer pointer-events-none">{gridLines}</g>;
  };

  // Render Visual Snap Indicators (OSNAP Glyphs)
  const renderSnapIndicator = () => {
    if (!activeSnap) return null;
    const { x, y } = worldToScreen(activeSnap.eastingFt, activeSnap.northingFt);

    let glyph = null;
    switch (activeSnap.type) {
      case 'endpoint':
        glyph = (
          <rect
            x={x - 6}
            y={y - 6}
            width="12"
            height="12"
            fill="none"
            stroke="#22c55e"
            strokeWidth="2"
          />
        );
        break;
      case 'midpoint':
        glyph = (
          <polygon
            points={`${x},${y - 7} ${x - 6},${y + 5} ${x + 6},${y + 5}`}
            fill="none"
            stroke="#06b6d4"
            strokeWidth="2"
          />
        );
        break;
      case 'intersection':
        glyph = (
          <g>
            <line x1={x - 6} y1={y - 6} x2={x + 6} y2={y + 6} stroke="#f59e0b" strokeWidth="2" />
            <line x1={x - 6} y1={y + 6} x2={x + 6} y2={y - 6} stroke="#f59e0b" strokeWidth="2" />
          </g>
        );
        break;
      case 'polar_angle':
        glyph = (
          <g>
            {activeSnap.guideLine && (
              (() => {
                const p1 = worldToScreen(activeSnap.guideLine.startE, activeSnap.guideLine.startN);
                const p2 = worldToScreen(activeSnap.guideLine.endE, activeSnap.guideLine.endN);
                return (
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#ec4899"
                    strokeWidth="1.5"
                    strokeDasharray="6 3"
                  />
                );
              })()
            )}
            <circle cx={x} cy={y} r="5" fill="none" stroke="#ec4899" strokeWidth="2" />
          </g>
        );
        break;
      case 'grid':
      default:
        glyph = <circle cx={x} cy={y} r="5" fill="none" stroke="#a855f7" strokeWidth="1.8" />;
        break;
    }

    return (
      <g className="snap-indicator pointer-events-none">
        {glyph}
        <g transform={`translate(${x + 10}, ${y + 12})`}>
          <rect
            x="-2"
            y="-10"
            width={activeSnap.label.length * 6.5 + 6}
            height="14"
            fill="rgba(15, 23, 42, 0.95)"
            rx="3"
            stroke="#475569"
            strokeWidth="1"
          />
          <text x="2" y="1" fill="#f8fafc" fontSize="9" fontWeight="bold" fontFamily="monospace">
            {activeSnap.label}
          </text>
        </g>
      </g>
    );
  };

  // Render Paper Layout Sheet Frame
  const renderLayoutSheetFrame = () => {
    if (!activeSheet) return null;
    const centerE = activeSheet.centerEasting;
    const centerN = activeSheet.centerNorthing;

    const scaleFactorFtPerMm = (activeSheet.scaleRatio / 1000) * 3.28084;
    const groundWidthFt = activeSheet.widthMm * scaleFactorFtPerMm;
    const groundHeightFt = activeSheet.heightMm * scaleFactorFtPerMm;

    const minE = centerE - groundWidthFt / 2;
    const maxE = centerE + groundWidthFt / 2;
    const minN = centerN - groundHeightFt / 2;
    const maxN = centerN + groundHeightFt / 2;

    const pTL = worldToScreen(minE, maxN);
    const pBR = worldToScreen(maxE, minN);
    const widthPx = Math.abs(pBR.x - pTL.x);
    const heightPx = Math.abs(pBR.y - pTL.y);

    return (
      <g className="layout-sheet-frame pointer-events-none">
        <rect
          x={pTL.x}
          y={pTL.y}
          width={widthPx}
          height={heightPx}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2"
          strokeDasharray="8 4"
        />
        <text
          x={pTL.x + 8}
          y={pTL.y + 18}
          fill="#f59e0b"
          fontSize="11"
          fontWeight="bold"
          fontFamily="monospace"
        >
          {activeSheet.name} ({activeSheet.paperSize}) - {activeSheet.scaleText}
        </text>
      </g>
    );
  };

  // Render Interactive Ghost / Rubberband Previews during Move, Copy, Rotate, Measure, Line
  const renderRubberbandAndGhosts = () => {
    if (!cursorPos) return null;
    const curScreen = worldToScreen(cursorPos.eastingFt, cursorPos.northingFt);

    // 1. MEASURE PREVIEW
    if (activeTool === 'measure' && measureStartPoint) {
      const p1 = worldToScreen(measureStartPoint.easting, measureStartPoint.northing);
      const { distanceFt, bearingFormatted } = calculateBearingAndDistance(
        measureStartPoint.easting,
        measureStartPoint.northing,
        cursorPos.eastingFt,
        cursorPos.northingFt
      );
      return (
        <g className="pointer-events-none">
          <line
            x1={p1.x}
            y1={p1.y}
            x2={curScreen.x}
            y2={curScreen.y}
            stroke="#38bdf8"
            strokeWidth="2"
            strokeDasharray="6 3"
          />
          <circle cx={p1.x} cy={p1.y} r="4" fill="#38bdf8" />
          <g transform={`translate(${(p1.x + curScreen.x) / 2}, ${(p1.y + curScreen.y) / 2 - 12})`}>
            <rect x="-45" y="-9" width="90" height="18" fill="rgba(15, 23, 42, 0.95)" rx="4" stroke="#38bdf8" strokeWidth="1" />
            <text x="0" y="3" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="bold" fontFamily="monospace">
              {bearingFormatted} | {distanceFt.toFixed(1)}'
            </text>
          </g>
        </g>
      );
    }

    // 2. LINE DRAW PREVIEW
    if (activeTool === 'line' && activeStartBeaconId) {
      const startB = project.beacons.find((b) => b.id === activeStartBeaconId);
      if (startB) {
        const p1 = worldToScreen(startB.eastingFt, startB.northingFt);
        const { distanceFt, bearingFormatted } = calculateBearingAndDistance(
          startB.eastingFt,
          startB.northingFt,
          cursorPos.eastingFt,
          cursorPos.northingFt
        );
        return (
          <g className="pointer-events-none">
            <line
              x1={p1.x}
              y1={p1.y}
              x2={curScreen.x}
              y2={curScreen.y}
              stroke="#22c55e"
              strokeWidth="2"
              strokeDasharray="5 3"
            />
            <g transform={`translate(${(p1.x + curScreen.x) / 2}, ${(p1.y + curScreen.y) / 2 - 12})`}>
              <rect x="-45" y="-9" width="90" height="18" fill="rgba(15, 23, 42, 0.95)" rx="4" stroke="#22c55e" strokeWidth="1" />
              <text x="0" y="3" textAnchor="middle" fill="#22c55e" fontSize="10" fontWeight="bold" fontFamily="monospace">
                {bearingFormatted} | {distanceFt.toFixed(1)}'
              </text>
            </g>
          </g>
        );
      }
    }

    // 3. MOVE & COPY GHOST PREVIEW (Step 3)
    if ((activeTool === 'move' || activeTool === 'copy') && toolStep === 3 && basePoint) {
      const pBase = worldToScreen(basePoint.easting, basePoint.northing);
      const deltaE = cursorPos.eastingFt - basePoint.easting;
      const deltaN = cursorPos.northingFt - basePoint.northing;
      const { distanceFt, bearingFormatted } = calculateBearingAndDistance(
        basePoint.easting,
        basePoint.northing,
        cursorPos.eastingFt,
        cursorPos.northingFt
      );

      const movingBeaconIds = new Set(
        toolSelectedBeacons.length > 0 ? toolSelectedBeacons : project.beacons.map((b) => b.id)
      );

      return (
        <g className="pointer-events-none opacity-85">
          {/* Displacement Vector */}
          <line
            x1={pBase.x}
            y1={pBase.y}
            x2={curScreen.x}
            y2={curScreen.y}
            stroke="#f59e0b"
            strokeWidth="2"
            strokeDasharray="6 3"
          />
          <circle cx={pBase.x} cy={pBase.y} r="5" fill="#f59e0b" />

          {/* Ghost Lines */}
          {project.lines.map((l) => {
            const isSelected = toolSelectedLines.includes(l.id) || toolSelectedLines.length === 0;
            if (!isSelected) return null;
            const gp1 = worldToScreen(l.startEasting + deltaE, l.startNorthing + deltaN);
            const gp2 = worldToScreen(l.endEasting + deltaE, l.endNorthing + deltaN);
            return (
              <line
                key={`ghost_l_${l.id}`}
                x1={gp1.x}
                y1={gp1.y}
                x2={gp2.x}
                y2={gp2.y}
                stroke={activeTool === 'move' ? '#f59e0b' : '#38bdf8'}
                strokeWidth="2"
                strokeDasharray="4 2"
              />
            );
          })}

          {/* Ghost Beacons */}
          {project.beacons.map((b) => {
            if (!movingBeaconIds.has(b.id)) return null;
            const gp = worldToScreen(b.eastingFt + deltaE, b.northingFt + deltaN);
            return (
              <g key={`ghost_b_${b.id}`}>
                <circle cx={gp.x} cy={gp.y} r="6" fill="none" stroke={activeTool === 'move' ? '#f59e0b' : '#38bdf8'} strokeWidth="2" strokeDasharray="3 2" />
                <text x={gp.x + 8} y={gp.y - 4} fill={activeTool === 'move' ? '#f59e0b' : '#38bdf8'} fontSize="9" fontWeight="bold" fontFamily="monospace">
                  {b.name}
                </text>
              </g>
            );
          })}

          {/* Live Dynamic Tooltip at cursor */}
          <g transform={`translate(${curScreen.x + 14}, ${curScreen.y + 14})`}>
            <rect x="-2" y="-12" width="135" height="34" fill="rgba(15, 23, 42, 0.96)" rx="4" stroke="#f59e0b" strokeWidth="1" />
            <text x="4" y="0" fill="#f8fafc" fontSize="9" fontWeight="bold" fontFamily="monospace">
              ΔE: {deltaE.toFixed(1)}' | ΔN: {deltaN.toFixed(1)}'
            </text>
            <text x="4" y="14" fill="#f59e0b" fontSize="9" fontWeight="bold" fontFamily="monospace">
              Dist: {distanceFt.toFixed(1)}' | {bearingFormatted}
            </text>
          </g>
        </g>
      );
    }

    // 4. ROTATE GHOST PREVIEW (Step 3)
    if (activeTool === 'rotate' && toolStep === 3 && basePoint) {
      const pBase = worldToScreen(basePoint.easting, basePoint.northing);
      const dx = cursorPos.eastingFt - basePoint.easting;
      const dy = cursorPos.northingFt - basePoint.northing;
      let angleDeg = (Math.atan2(dx, dy) * 180) / Math.PI;
      if (angleDeg < 0) angleDeg += 360;

      const rad = (angleDeg * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);

      const rotatePt = (e: number, n: number) => {
        const dX = e - basePoint.easting;
        const dY = n - basePoint.northing;
        return {
          easting: basePoint.easting + (dX * cosA - dY * sinA),
          northing: basePoint.northing + (dX * sinA + dY * cosA),
        };
      };

      const rotatingBeaconIds = new Set(
        toolSelectedBeacons.length > 0 ? toolSelectedBeacons : project.beacons.map((b) => b.id)
      );

      return (
        <g className="pointer-events-none opacity-85">
          {/* Base rotation center */}
          <circle cx={pBase.x} cy={pBase.y} r="7" fill="none" stroke="#ec4899" strokeWidth="2.5" />
          <circle cx={pBase.x} cy={pBase.y} r="2" fill="#ec4899" />
          <line x1={pBase.x} y1={pBase.y} x2={curScreen.x} y2={curScreen.y} stroke="#ec4899" strokeWidth="1.5" strokeDasharray="4 2" />

          {/* Ghost Rotated Lines */}
          {project.lines.map((l) => {
            const isSelected = toolSelectedLines.includes(l.id) || toolSelectedLines.length === 0;
            if (!isSelected) return null;
            const r1 = rotatePt(l.startEasting, l.startNorthing);
            const r2 = rotatePt(l.endEasting, l.endNorthing);
            const gp1 = worldToScreen(r1.easting, r1.northing);
            const gp2 = worldToScreen(r2.easting, r2.northing);
            return (
              <line
                key={`ghost_rot_l_${l.id}`}
                x1={gp1.x}
                y1={gp1.y}
                x2={gp2.x}
                y2={gp2.y}
                stroke="#ec4899"
                strokeWidth="2"
                strokeDasharray="4 2"
              />
            );
          })}

          {/* Ghost Rotated Beacons */}
          {project.beacons.map((b) => {
            if (!rotatingBeaconIds.has(b.id)) return null;
            const r = rotatePt(b.eastingFt, b.northingFt);
            const gp = worldToScreen(r.easting, r.northing);
            return (
              <g key={`ghost_rot_b_${b.id}`}>
                <circle cx={gp.x} cy={gp.y} r="5" fill="none" stroke="#ec4899" strokeWidth="2" strokeDasharray="3 2" />
              </g>
            );
          })}

          {/* Live Rotation angle badge at cursor */}
          <g transform={`translate(${curScreen.x + 14}, ${curScreen.y + 14})`}>
            <rect x="-2" y="-12" width="115" height="20" fill="rgba(15, 23, 42, 0.96)" rx="4" stroke="#ec4899" strokeWidth="1" />
            <text x="4" y="2" fill="#ec4899" fontSize="10" fontWeight="bold" fontFamily="monospace">
              Angle: {angleDeg.toFixed(2)}°
            </text>
          </g>
        </g>
      );
    }

    return null;
  };

  // Helper for Command Prompt Banner state text
  const totalSelectedInTool = toolSelectedBeacons.length + toolSelectedLines.length + toolSelectedParcels.length;

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full bg-slate-950 overflow-hidden select-none cursor-${
        activeTool === 'pan'
          ? isPanning
            ? 'grabbing'
            : 'grab'
          : activeTool === 'beacon' || activeTool === 'four_corner'
          ? 'crosshair'
          : activeTool === 'move' || activeTool === 'copy'
          ? 'move'
          : 'default'
      }`}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onContextMenu={(e) => handleContextMenu(e, 'canvas')}
    >
      {/* Top Floating Command Prompt Banner */}
      {activeTool !== 'select' && activeTool !== 'pan' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 bg-slate-900/95 backdrop-blur-md border border-amber-500/40 px-3.5 py-2 rounded-2xl shadow-2xl text-xs text-slate-100 animate-in fade-in slide-in-from-top-2 duration-150 max-w-[95vw]">
          <div className="flex items-center gap-1.5 bg-amber-500/20 text-amber-300 font-extrabold px-2.5 py-1 rounded-xl text-[11px] uppercase tracking-wider border border-amber-500/30 shrink-0">
            {activeTool === 'move' && <Move className="w-3.5 h-3.5" />}
            {activeTool === 'copy' && <Copy className="w-3.5 h-3.5" />}
            {activeTool === 'rotate' && <RotateCw className="w-3.5 h-3.5" />}
            {activeTool === 'trim' && <Scissors className="w-3.5 h-3.5" />}
            {activeTool === 'extend' && <Maximize2 className="w-3.5 h-3.5" />}
            {activeTool === 'offset' && <Spline className="w-3.5 h-3.5" />}
            {activeTool === 'split' && <Minimize2 className="w-3.5 h-3.5" />}
            {activeTool === 'join' && <GitMerge className="w-3.5 h-3.5" />}
            {activeTool === 'measure' && <Ruler className="w-3.5 h-3.5" />}
            {activeTool === 'line' && <CornerUpRight className="w-3.5 h-3.5" />}
            {activeTool === 'beacon' && <CircleDot className="w-3.5 h-3.5" />}
            {activeTool === 'four_corner' && <CornerUpRight className="w-3.5 h-3.5" />}
            <span>{activeTool}</span>
          </div>

          <div className="flex items-center gap-2 text-slate-200 font-medium">
            {activeTool === 'move' && (
              <>
                {toolStep === 1 && (
                  <span>
                    Select items to move ({totalSelectedInTool} selected). Press <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 font-mono text-[10px] text-amber-400">ENTER</kbd> or click Confirm:
                  </span>
                )}
                {toolStep === 2 && <span>Click base origin point:</span>}
                {toolStep === 3 && <span>Click destination to place moved objects:</span>}
              </>
            )}

            {activeTool === 'copy' && (
              <>
                {toolStep === 1 && (
                  <span>
                    Select items to copy ({totalSelectedInTool} selected). Press <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 font-mono text-[10px] text-amber-400">ENTER</kbd> or click Confirm:
                  </span>
                )}
                {toolStep === 2 && <span>Click base origin point:</span>}
                {toolStep === 3 && <span>Click destination to place duplicate:</span>}
              </>
            )}

            {activeTool === 'rotate' && (
              <>
                {toolStep === 1 && (
                  <span>
                    Select items to rotate. Press <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 font-mono text-[10px] text-amber-400">ENTER</kbd> or click Confirm:
                  </span>
                )}
                {toolStep === 2 && <span>Click center of rotation point:</span>}
                {toolStep === 3 && <span>Click to confirm rotation angle:</span>}
              </>
            )}

            {activeTool === 'trim' && (
              <span>
                {!firstSelectedLineId
                  ? 'Step 1: Click cutting boundary edge line'
                  : 'Step 2: Click the line segment to trim away'}
              </span>
            )}

            {activeTool === 'extend' && (
              <span>
                {!firstSelectedLineId
                  ? 'Step 1: Click boundary line to extend towards'
                  : 'Step 2: Click the line to extend'}
              </span>
            )}

            {activeTool === 'offset' && <span>Click any line to create a 50 ft parallel offset</span>}
            {activeTool === 'split' && <span>Click along any line to insert a beacon and split it</span>}
            {activeTool === 'join' && (
              <span>
                {!firstSelectedLineId ? 'Step 1: Click first line segment' : 'Step 2: Click second adjacent line segment to join'}
              </span>
            )}
            {activeTool === 'measure' && (
              <span>
                {!measureStartPoint ? 'Click 1st point to start measurement' : 'Click 2nd destination point'}
              </span>
            )}
            {activeTool === 'line' && (
              <span>
                {!activeStartBeaconId ? 'Click start beacon/point' : 'Click endpoint to complete line'}
              </span>
            )}
            {activeTool === 'beacon' && <span>Click anywhere on canvas to place survey beacon</span>}
            {activeTool === 'four_corner' && (
              <span>Click 4 corners ({fourCornerPoints.length}/4 set) to fit layout frame</span>
            )}
          </div>

          {/* Action buttons inside prompt */}
          <div className="flex items-center gap-1.5 ml-2 border-l border-slate-800 pl-2">
            {(activeTool === 'move' || activeTool === 'copy' || activeTool === 'rotate') && toolStep === 1 && (
              <>
                <button
                  onClick={handleConfirmSelection}
                  className="px-2 py-1 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/40 rounded-lg font-bold flex items-center gap-1 text-[10px] transition-colors"
                >
                  <Check className="w-3 h-3" />
                  <span>Confirm (Enter)</span>
                </button>
                <button
                  onClick={handleSelectAllForTool}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[10px] transition-colors"
                >
                  Select All
                </button>
              </>
            )}
            <button
              onClick={handleCancelTool}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Cancel (Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <svg ref={svgRef} className="w-full h-full block">
        {/* Background Grid */}
        {renderGridLines()}

        {/* Origin Marker & Axes at Index (0, 0, 0) */}
        {(() => {
          const pOrigin = worldToScreen(0, 0);
          return (
            <g className="origin-index-marker pointer-events-none">
              <line x1={pOrigin.x - 24} y1={pOrigin.y} x2={pOrigin.x + 24} y2={pOrigin.y} stroke="#ef4444" strokeWidth="2" />
              <line x1={pOrigin.x} y1={pOrigin.y - 24} x2={pOrigin.x} y2={pOrigin.y + 24} stroke="#10b981" strokeWidth="2" />
              <circle cx={pOrigin.x} cy={pOrigin.y} r="4" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
              <text x={pOrigin.x + 8} y={pOrigin.y + 16} fill="#94a3b8" fontSize="10" fontFamily="monospace" fontWeight="bold">
                (0, 0, 0)
              </text>
            </g>
          );
        })()}

        {/* Paper Layout Neatline Frame (Hidden by default per Ghana Land Commission standard) */}
        {showSheetFrame && renderLayoutSheetFrame()}

        {/* Render Annotations & Text Entities (DXF / DWG Texts & Road Labels) - Fully Interactive & Clickable */}
        {project.annotations?.map((ann) => {
          const p = worldToScreen(ann.eastingFt, ann.northingFt);
          const isSelected = selectedElementType === 'annotation' && selectedElementId === ann.id;
          const isToolSelected = toolSelectedAnnotations.includes(ann.id);

          const linesArr = (ann.text || '').split('\n');
          const maxLineLen = Math.max(...linesArr.map((l) => l.length), 1);
          const lineCount = Math.max(linesArr.length, 1);
          const fontSize = Math.max(9, Math.min(32, (ann.fontSizePx || 12) * zoom));
          const boxW = Math.max(28, maxLineLen * fontSize * 0.65 + 14);
          const boxH = Math.max(18, lineCount * fontSize * 1.35 + 8);

          return (
            <g
              key={ann.id}
              className="cursor-pointer group select-none"
              onClick={(e) => {
                e.stopPropagation();
                if ((activeTool === 'move' || activeTool === 'copy' || activeTool === 'rotate') && toolStep === 1) {
                  toggleToolSelection('annotation', ann.id);
                } else {
                  onSelectElement('annotation', ann.id);
                }
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onSelectElement('annotation', ann.id);
                if (onEditAnnotation) onEditAnnotation(ann.id);
              }}
              onMouseDown={(e) => {
                e.stopPropagation();
                if (e.button === 0 && activeTool === 'select') {
                  onSelectElement('annotation', ann.id);
                  setDraggingAnnotationId(ann.id);
                }
              }}
              onContextMenu={(e) => handleContextMenu(e, 'annotation', ann.id)}
            >
              {/* AutoCAD Selection Bounding Box & Grips */}
              {(isSelected || isToolSelected) && (
                <g transform={ann.rotationDeg ? `rotate(${-ann.rotationDeg}, ${p.x}, ${p.y})` : undefined}>
                  <rect
                    x={p.x - boxW / 2}
                    y={p.y - boxH / 2}
                    width={boxW}
                    height={boxH}
                    fill={isToolSelected ? 'rgba(56, 189, 248, 0.25)' : 'rgba(245, 158, 11, 0.15)'}
                    stroke={isToolSelected ? '#38bdf8' : '#f59e0b'}
                    strokeWidth="1.5"
                    strokeDasharray="4 2"
                    rx="3"
                  />
                  {/* AutoCAD Grip Points (Small filled blue/cyan squares) */}
                  <rect x={p.x - boxW / 2 - 3.5} y={p.y - boxH / 2 - 3.5} width="7" height="7" fill="#0284c7" stroke="#ffffff" strokeWidth="1" />
                  <rect x={p.x + boxW / 2 - 3.5} y={p.y - boxH / 2 - 3.5} width="7" height="7" fill="#0284c7" stroke="#ffffff" strokeWidth="1" />
                  <rect x={p.x - boxW / 2 - 3.5} y={p.y + boxH / 2 - 3.5} width="7" height="7" fill="#0284c7" stroke="#ffffff" strokeWidth="1" />
                  <rect x={p.x + boxW / 2 - 3.5} y={p.y + boxH / 2 - 3.5} width="7" height="7" fill="#0284c7" stroke="#ffffff" strokeWidth="1" />
                  <rect x={p.x - 3.5} y={p.y - 3.5} width="7" height="7" fill="#ef4444" stroke="#ffffff" strokeWidth="1" />
                </g>
              )}

              {/* Hover highlight background so entire text bounding area is easy to click */}
              <rect
                x={p.x - boxW / 2}
                y={p.y - boxH / 2}
                width={boxW}
                height={boxH}
                fill="transparent"
                className="hover:fill-cyan-500/15 transition-colors"
                transform={ann.rotationDeg ? `rotate(${-ann.rotationDeg}, ${p.x}, ${p.y})` : undefined}
              />

              {/* Text Element (Supports multiline via tspan) */}
              <text
                x={p.x}
                y={p.y}
                fill={isSelected ? '#38bdf8' : ann.color || '#cbd5e1'}
                fontSize={`${fontSize}px`}
                fontFamily="monospace, sans-serif"
                fontWeight={isSelected ? 'bold' : ann.fontWeight || '600'}
                textAnchor="middle"
                dominantBaseline="central"
                transform={ann.rotationDeg ? `rotate(${-ann.rotationDeg}, ${p.x}, ${p.y})` : undefined}
                className="transition-colors pointer-events-none"
              >
                {linesArr.map((lineText, idx) => (
                  <tspan
                    key={idx}
                    x={p.x}
                    dy={idx === 0 ? (linesArr.length > 1 ? `-${(linesArr.length - 1) * 0.5 * 1.2}em` : 0) : '1.2em'}
                  >
                    {lineText}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}

        {/* Render Parcels (Polygons) */}
        {project.parcels.map((parcel) => {
          const parcelBeacons = parcel.beaconIds
            .map((id) => project.beacons.find((b) => b.id === id))
            .filter(Boolean) as CadBeacon[];

          if (parcelBeacons.length < 3) return null;

          const pointsStr = parcelBeacons
            .map((b) => {
              const { x, y } = worldToScreen(b.eastingFt, b.northingFt);
              return `${x},${y}`;
            })
            .join(' ');

          const isSelected = selectedElementType === 'parcel' && selectedElementId === parcel.id;
          const isToolSelected = toolSelectedParcels.includes(parcel.id);

          return (
            <g key={parcel.id}>
              <polygon
                points={pointsStr}
                fill={isToolSelected ? 'rgba(56, 189, 248, 0.25)' : parcel.fillColor || 'rgba(236, 72, 153, 0.15)'}
                stroke={isToolSelected ? '#38bdf8' : parcel.color || '#ec4899'}
                strokeWidth={isSelected || isToolSelected ? '3.5' : '2'}
                className="cursor-pointer transition-all hover:fill-pink-500/25"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  if (activeTool === 'select' && e.button === 0) {
                    onSelectElement('parcel', parcel.id);
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if ((activeTool === 'move' || activeTool === 'copy' || activeTool === 'rotate') && toolStep === 1) {
                    toggleToolSelection('parcel', parcel.id);
                  } else {
                    onSelectElement('parcel', parcel.id);
                  }
                }}
                onContextMenu={(e) => handleContextMenu(e, 'parcel', parcel.id)}
              />
            </g>
          );
        })}

        {/* Render Lines */}
        {project.lines.map((line) => {
          const p1 = worldToScreen(line.startEasting, line.startNorthing);
          const p2 = worldToScreen(line.endEasting, line.endNorthing);
          const isSelected = selectedElementType === 'line' && selectedElementId === line.id;
          const isToolSelected = toolSelectedLines.includes(line.id);
          const isBoundaryCandidate = firstSelectedLineId === line.id;

          const midX = (p1.x + p2.x) / 2;
          const midY = (p1.y + p2.y) / 2;

          const { bearingFormatted, distanceFt } = calculateBearingAndDistance(
            line.startEasting,
            line.startNorthing,
            line.endEasting,
            line.endNorthing
          );

          const handleLineClick = (e: React.MouseEvent) => {
            e.stopPropagation();
            if (activeTool === 'trim') {
              if (!firstSelectedLineId) {
                setFirstSelectedLineId(line.id);
                if (onLogTerminal) {
                  onLogTerminal('cmd', `TRIM > Boundary set (${line.name || line.id}). Now click the line segment to trim away.`);
                }
              } else {
                const rawPos = screenToWorld(e.clientX, e.clientY);
                onTrimLine(line.id, firstSelectedLineId, rawPos.easting, rawPos.northing);
                setFirstSelectedLineId(null);
                if (onSetTool) onSetTool('select');
              }
            } else if (activeTool === 'extend') {
              if (!firstSelectedLineId) {
                setFirstSelectedLineId(line.id);
                if (onLogTerminal) {
                  onLogTerminal('cmd', `EXTEND > Boundary set (${line.name || line.id}). Now click the line to extend.`);
                }
              } else {
                onExtendLine(line.id, firstSelectedLineId);
                setFirstSelectedLineId(null);
                if (onSetTool) onSetTool('select');
              }
            } else if (activeTool === 'join') {
              if (!firstSelectedLineId) {
                setFirstSelectedLineId(line.id);
                if (onLogTerminal) {
                  onLogTerminal('cmd', `JOIN > First line segment selected. Click second connected line segment.`);
                }
              } else {
                onJoinLines(firstSelectedLineId, line.id);
                setFirstSelectedLineId(null);
                if (onSetTool) onSetTool('select');
              }
            } else if (activeTool === 'split') {
              const rawPos = screenToWorld(e.clientX, e.clientY);
              onSplitLine(line.id, rawPos.easting, rawPos.northing);
              if (onSetTool) onSetTool('select');
            } else if (activeTool === 'offset') {
              onOffsetLine(line.id, 50, 'left');
              if (onSetTool) onSetTool('select');
            } else if ((activeTool === 'move' || activeTool === 'copy' || activeTool === 'rotate') && toolStep === 1) {
              toggleToolSelection('line', line.id);
            } else {
              onSelectElement('line', line.id);
            }
          };

          return (
            <g key={line.id}>
              {/* Invisible Hit-Test Area for effortless clicking on thin CAD lines */}
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="transparent"
                strokeWidth="12"
                className="cursor-pointer"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  if (activeTool === 'select' && e.button === 0) {
                    onSelectElement('line', line.id);
                  }
                }}
                onClick={handleLineClick}
                onContextMenu={(e) => handleContextMenu(e, 'line', line.id)}
              />

              {/* Visible Line */}
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={
                  isBoundaryCandidate
                    ? '#f59e0b'
                    : isToolSelected
                    ? '#38bdf8'
                    : line.color || (line.lineType === 'offset_setback' ? '#38bdf8' : '#e2e8f0')
                }
                strokeWidth={isSelected || isToolSelected || isBoundaryCandidate ? '3.5' : line.strokeWidth || 1.5}
                strokeDasharray={isBoundaryCandidate ? '4 2' : line.lineType === 'offset_setback' ? '5 3' : undefined}
                className="cursor-pointer hover:stroke-amber-400 transition-colors pointer-events-none"
              />

              {/* AutoCAD Grips on Selected Line */}
              {isSelected && (
                <g className="pointer-events-none">
                  <rect x={p1.x - 3.5} y={p1.y - 3.5} width="7" height="7" fill="#0284c7" stroke="#ffffff" strokeWidth="1" />
                  <rect x={p2.x - 3.5} y={p2.y - 3.5} width="7" height="7" fill="#0284c7" stroke="#ffffff" strokeWidth="1" />
                  <rect x={midX - 3.5} y={midY - 3.5} width="7" height="7" fill="#06b6d4" stroke="#ffffff" strokeWidth="1" />
                </g>
              )}

              {/* Bearing & Distance Dimensions: shown on boundary lines (> 15 ft) when showDimensions is active, OR anytime a line is specifically selected */}
              {((showDimensions && line.lineType === 'boundary' && distanceFt > 15) || isSelected) && (
                <g transform={`translate(${midX}, ${midY})`}>
                  <rect
                    x="-50"
                    y="-9"
                    width="100"
                    height="16"
                    fill="rgba(15, 23, 42, 0.94)"
                    stroke={isSelected ? '#38bdf8' : '#334155'}
                    strokeWidth="1"
                    rx="3"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fill={isSelected ? '#38bdf8' : '#e2e8f0'}
                    fontSize="9"
                    fontFamily="monospace"
                    fontWeight="bold"
                    className="select-none pointer-events-none"
                  >
                    {bearingFormatted} | {distanceFt.toFixed(1)}'
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Render Beacons */}
        {project.beacons.map((beacon) =>
          renderBeaconSymbol(beacon, selectedElementType === 'beacon' && selectedElementId === beacon.id)
        )}

        {/* Interactive Ghost and Rubberband Vectors */}
        {renderRubberbandAndGhosts()}

        {/* Active Snapping Glyph */}
        {renderSnapIndicator()}
      </svg>

      {/* AutoCAD In-Canvas Floating Quick Text Toolbar */}
      {(() => {
        if (selectedElementType !== 'annotation' || !selectedElementId) return null;
        const selectedAnn = project.annotations?.find((a) => a.id === selectedElementId);
        if (!selectedAnn) return null;
        const p = worldToScreen(selectedAnn.eastingFt, selectedAnn.northingFt);

        return (
          <div
            style={{
              position: 'absolute',
              left: `${Math.max(140, Math.min(window.innerWidth - 240, p.x))}px`,
              top: `${Math.max(48, p.y - 40)}px`,
              transform: 'translate(-50%, -100%)',
            }}
            className="z-30 bg-slate-900/95 border border-purple-500/60 shadow-2xl rounded-xl p-1.5 flex items-center gap-1.5 backdrop-blur-md animate-in fade-in zoom-in-95 pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-1 px-1.5 text-[11px] font-bold text-purple-300 border-r border-slate-700">
              <Type className="w-3.5 h-3.5 text-purple-400" />
              <span>TEXT</span>
            </div>
            <input
              type="text"
              value={selectedAnn.text}
              onChange={(e) => {
                if (onUpdateAnnotation) {
                  onUpdateAnnotation({ ...selectedAnn, text: e.target.value });
                }
              }}
              className="bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-xs text-white font-mono w-44 focus:outline-none focus:border-purple-400"
              placeholder="Edit text..."
              title="Quick edit text"
            />
            {/* Quick Size Controls */}
            <button
              type="button"
              onClick={() => {
                if (onUpdateAnnotation) {
                  onUpdateAnnotation({ ...selectedAnn, fontSizePx: Math.max(8, (selectedAnn.fontSizePx || 12) - 2) });
                }
              }}
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 font-mono font-bold"
              title="Decrease Font Size"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => {
                if (onUpdateAnnotation) {
                  onUpdateAnnotation({ ...selectedAnn, fontSizePx: (selectedAnn.fontSizePx || 12) + 2 });
                }
              }}
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 font-mono font-bold"
              title="Increase Font Size"
            >
              A+
            </button>
            {/* Rotate by 45 deg */}
            <button
              type="button"
              onClick={() => {
                if (onUpdateAnnotation) {
                  onUpdateAnnotation({ ...selectedAnn, rotationDeg: ((selectedAnn.rotationDeg || 0) + 45) % 360 });
                }
              }}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
              title="Rotate 45°"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            {/* Full Editor Modal button */}
            {onEditAnnotation && (
              <button
                type="button"
                onClick={() => onEditAnnotation(selectedAnn.id)}
                className="p-1 rounded bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40"
                title="Open Text Editor"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}
            {/* Delete button */}
            {onDeleteAnnotation && (
              <button
                type="button"
                onClick={() => onDeleteAnnotation(selectedAnn.id)}
                className="p-1 rounded bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40"
                title="Delete Text Entity (Delete / Backspace)"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      })()}

      {/* Empty Canvas Initial State: Starting at index coordinate (0, 0, 0) */}
      {project.beacons.length === 0 && project.lines.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="p-6 rounded-2xl bg-slate-900/95 border border-slate-800 backdrop-blur-md shadow-2xl text-center space-y-3 max-w-sm pointer-events-auto">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto text-xl font-bold">
              📐
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Cadastral Studio Ready</h3>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Canvas origin at index coordinate (0, 0, 0)
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              {onImportCSV && (
                <button
                  type="button"
                  onClick={onImportCSV}
                  className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow"
                >
                  <span>Import CSV Coordinates</span>
                </button>
              )}
              {onImportDXF && (
                <button
                  type="button"
                  onClick={onImportDXF}
                  className="w-full py-2 px-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow"
                >
                  <span>Import AutoCAD DXF / DWG</span>
                </button>
              )}
              {onLoadSampleData && (
                <button
                  type="button"
                  onClick={onLoadSampleData}
                  className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Show Sample Data
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Canvas Controls Overlay (Zoom, Center, Snap Mode) */}
      <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 bg-slate-900/90 backdrop-blur-md border border-slate-800 p-1.5 rounded-xl shadow-2xl text-xs">
        {onFitExtents && (
          <button
            type="button"
            onClick={onFitExtents}
            className="px-2.5 h-7 flex items-center justify-center gap-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[11px] shadow transition-colors cursor-pointer"
            title="Zoom to Fit All Survey Data (Extents)"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Zoom to Fit</span>
          </button>
        )}
        <button
          onClick={() => setZoom((z) => Math.min(z * 1.25, 20))}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(z * 0.8, 0.05))}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
          title="Zoom Out"
        >
          -
        </button>
        <button
          onClick={() => {
            setZoom(1.0);
            setPanOffset({ x: 0, y: 0 });
          }}
          className="px-2 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-[10px]"
          title="Reset View (1:1 Extents)"
        >
          100%
        </button>
        <div className="h-4 w-px bg-slate-700 mx-1" />
        <span className="text-[10px] text-slate-400 font-mono">
          Snap: <strong className="text-amber-400 uppercase">{snapMode}</strong>
        </span>
      </div>

      {/* Real-time Cursor Coordinates Badge at Top Right of Canvas */}
      {cursorPos && (
        <div className="absolute top-3 right-3 z-20 bg-slate-900/95 border border-slate-800 px-3 py-1.5 rounded-lg shadow-xl text-[11px] font-mono text-slate-300 flex items-center gap-3">
          <div>
            <span className="text-slate-500">E: </span>
            <strong className="text-emerald-400">{cursorPos.eastingFt.toLocaleString()} ft</strong>
          </div>
          <div>
            <span className="text-slate-500">N: </span>
            <strong className="text-cyan-400">{cursorPos.northingFt.toLocaleString()} ft</strong>
          </div>
          {activeSnap && (
            <div className="text-[10px] text-pink-400 font-bold border-l border-slate-700 pl-2">
              {activeSnap.label}
            </div>
          )}
          <div className="text-[10px] text-amber-400 font-bold border-l border-slate-700 pl-2">
            EPSG:2136
          </div>
        </div>
      )}
    </div>
  );
};
