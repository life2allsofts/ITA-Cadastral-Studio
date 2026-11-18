import React, { useState, useRef, useEffect } from 'react';
import {
  CadProject,
  CadBeacon,
  CadLine,
  CadParcel,
  CadAnnotation,
  CadLayoutSheet,
  CadToolType,
  SnapMode,
  TerminalLogEntry,
  PaperSize,
} from '../../types/cadSurveyTypes';
import { CadTopMenu } from './CadTopMenu';
import { CadCanvas } from './CadCanvas';
import { CadLeftPanel } from './CadLeftPanel';
import { CadRightSchedule } from './CadRightSchedule';
import { CadTerminal } from './CadTerminal';
import { CadContextMenu, ContextMenuState } from './CadContextMenu';
import { exportProjectToDXF, parseDXFFile, parseDWGFile } from '../../utils/dxfCad';
import { inspectRawCsvRows } from '../../utils/parsers';
import { calculateParcelArea, calculateBearingAndDistance } from '../../utils/cadastralPlan';
import {
  calculateTraverseRadiation,
  calculateBowditchAdjustment,
  calculateInverseWithBackBearing,
  parseDMSInput,
} from '../../utils/cogoTraverse';
import {
  moveCadElements,
  copyCadElements,
  rotateCadElements,
  offsetCadLine,
  splitCadLineAtPoint,
  joinConnectedLines,
  trimLineWithBoundary,
  extendLineToBoundary,
} from '../../utils/cadEditingTools';
import { MapPoint, MapLine } from '../../types';
import { Type, Trash2, Edit3, X, Sliders } from 'lucide-react';

interface CadastralStudioWorkspaceProps {
  initialPoints?: MapPoint[];
  initialLines?: MapLine[];
  onOpenInstantSitePlan: (box?: { eastingMin: number; eastingMax: number; northingMin: number; northingMax: number }) => void;
  onCloseStudio?: () => void;
  onOpenUserGuide?: () => void;
}

const DEFAULT_SHEET: CadLayoutSheet = {
  id: 'sheet_1',
  name: 'Cadastral Plan Sheet',
  paperSize: 'A4_portrait',
  widthMm: 210,
  heightMm: 297,
  scaleRatio: 2500,
  scaleText: 'Scale 1 : 2500',
  centerEasting: 0,
  centerNorthing: 0,
  gridInterval: 1000,
  title: 'PLAN OF LAND',
  clientNames: '',
  locality: '',
  district: '',
  region: 'GREATER ACCRA',
  regionalSurveyorCode: 'GAR',
  surveyorName: '',
  surveyorLicenseNo: '',
  surveyDate: new Date().toLocaleDateString('en-GB'),
  legendDescription: 'Shewn Edged Pink',
  referenceMeridian: 'Bearings referred to\nMeridian 1° West\nNational Grid',
  colorEdge: '#ec4899',
  showSchedule: true,
  showNorthArrow: true,
  showGridTicks: true,
  showSignatureBlock: true,
};

export const CadastralStudioWorkspace: React.FC<CadastralStudioWorkspaceProps> = ({
  initialPoints = [],
  initialLines = [],
  onOpenInstantSitePlan,
  onCloseStudio,
  onOpenUserGuide,
}) => {
  // Initialize beacons from existing dataset or start empty at (0, 0, 0)
  const createInitialBeacons = (): CadBeacon[] => {
    if (initialPoints.length > 0) {
      return initialPoints.map((pt, idx) => ({
        id: pt.id || `pt_${idx}`,
        name: pt.name || `BP ${idx + 1}`,
        eastingFt: pt.eastingFt || 0,
        northingFt: pt.northingFt || 0,
        elevationM: 0,
        beaconType: 'concrete_pillar',
        lat: pt.lat,
        lon: pt.lon,
      }));
    }
    return [];
  };

  const initialBeacons = createInitialBeacons();
  const initialArea = initialBeacons.length >= 3
    ? calculateParcelArea(initialBeacons)
    : { sqFt: 0, acres: 0, hectares: 0, perches: 0, sqMeters: 0 };

  const [project, setProject] = useState<CadProject>({
    id: 'proj_cad_1',
    name: 'Survey Cadastral Project',
    client: '',
    locality: '',
    district: '',
    region: 'GREATER ACCRA',
    createdDate: new Date().toISOString(),
    updatedDate: new Date().toISOString(),
    crs: 'EPSG:2136 (Ghana Grid)',
    unit: 'feet',
    beacons: initialBeacons,
    lines: [],
    parcels: initialBeacons.length >= 3 ? [
      {
        id: 'parcel_1',
        name: 'PARCEL 1',
        beaconIds: initialBeacons.map((b) => b.id),
        color: '#ec4899',
        fillColor: 'rgba(236, 72, 153, 0.15)',
        areaSqFt: initialArea.sqFt,
        areaAcres: initialArea.acres,
        areaHectares: initialArea.hectares,
        areaPerches: initialArea.acres * 160,
        areaSqM: initialArea.sqMeters,
      },
    ] : [],
    annotations: [],
    layers: [
      { id: 'l1', name: 'Boundary', color: '#ec4899', visible: true, locked: false },
      { id: 'l2', name: 'Beacons', color: '#f59e0b', visible: true, locked: false },
      { id: 'l3', name: 'Traverse', color: '#10b981', visible: true, locked: false },
    ],
    sheets: [DEFAULT_SHEET],
    activeSheetId: 'sheet_1',
    autoBeaconPrefix: 'SGGA.C3335/26/',
    nextBeaconNumber: initialBeacons.length + 1,
  });

  // Undo / Redo history stacks
  const [history, setHistory] = useState<CadProject[]>([]);
  const [future, setFuture] = useState<CadProject[]>([]);

  // Selection & Editing states
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [selectedElementType, setSelectedElementType] = useState<
    'beacon' | 'line' | 'parcel' | 'annotation' | 'sheet' | null
  >(null);
  const [editingAnnotationId, setEditingAnnotationId] = useState<string | null>(null);

  const pushStateToHistory = (newProj: CadProject) => {
    setHistory((prev) => [...prev.slice(-30), project]);
    setFuture([]);
    setProject(newProj);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((prev) => prev.slice(0, prev.length - 1));
    setFuture((prev) => [project, ...prev]);
    setProject(previous);
    addLog('info', 'Undo completed.');
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setHistory((prev) => [...prev, project]);
    setProject(next);
    addLog('info', 'Redo completed.');
  };

  const handleUpdateAnnotation = (updated: CadAnnotation) => {
    setProject((prev) => ({
      ...prev,
      annotations: (prev.annotations || []).map((a) => (a.id === updated.id ? updated : a)),
    }));
  };

  const handleUpdateAnnotationPos = (id: string, eastingFt: number, northingFt: number) => {
    setProject((prev) => ({
      ...prev,
      annotations: (prev.annotations || []).map((a) => (a.id === id ? { ...a, eastingFt, northingFt } : a)),
    }));
  };

  const handleDeleteAnnotation = (id: string) => {
    pushStateToHistory({
      ...project,
      annotations: (project.annotations || []).filter((a) => a.id !== id),
    });
    if (selectedElementId === id) {
      setSelectedElementId(null);
      setSelectedElementType(null);
    }
    if (editingAnnotationId === id) {
      setEditingAnnotationId(null);
    }
    addLog('info', 'Deleted text entity.');
  };

  const handleDeleteLine = (id: string) => {
    pushStateToHistory({
      ...project,
      lines: project.lines.filter((l) => l.id !== id),
    });
    if (selectedElementId === id) {
      setSelectedElementId(null);
      setSelectedElementType(null);
    }
    addLog('info', 'Deleted line entity.');
  };

  const handleDeleteBeacon = (id: string) => {
    pushStateToHistory({
      ...project,
      beacons: project.beacons.filter((b) => b.id !== id),
    });
    if (selectedElementId === id) {
      setSelectedElementId(null);
      setSelectedElementType(null);
    }
    addLog('info', 'Deleted survey beacon.');
  };

  const handleDeleteParcel = (id: string) => {
    pushStateToHistory({
      ...project,
      parcels: project.parcels.filter((p) => p.id !== id),
    });
    if (selectedElementId === id) {
      setSelectedElementId(null);
      setSelectedElementType(null);
    }
    addLog('info', 'Deleted parcel polygon.');
  };

  // Global Keyboard Shortcuts for Cadastral CAD Studio (Ctrl+Z / Cmd+Z, Delete/Backspace, Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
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
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedElementId && selectedElementType) {
          e.preventDefault();
          if (selectedElementType === 'annotation') {
            handleDeleteAnnotation(selectedElementId);
          } else if (selectedElementType === 'line') {
            handleDeleteLine(selectedElementId);
          } else if (selectedElementType === 'beacon') {
            handleDeleteBeacon(selectedElementId);
          } else if (selectedElementType === 'parcel') {
            handleDeleteParcel(selectedElementId);
          }
        }
      } else if (e.key === 'Escape') {
        setSelectedElementId(null);
        setSelectedElementType(null);
        setEditingAnnotationId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [history, future, project, selectedElementId, selectedElementType]);

  // UI Interactive States (hidden by default for maximum workspace canvas)
  const [activeTool, setActiveTool] = useState<CadToolType>('select');
  const [snapMode, setSnapMode] = useState<SnapMode>('all');
  const [activeSideTab, setActiveSideTab] = useState<
    'project' | 'cogo' | 'styles' | 'subdivision' | 'elevation' | 'properties'
  >('project');
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(false);
  const [isRightScheduleOpen, setIsRightScheduleOpen] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);

  // Canvas zoom & pan
  const [zoom, setZoom] = useState(1.2);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [cursorPos, setCursorPos] = useState<{ eastingFt: number; northingFt: number } | null>(null);

  // Right-Click Context Menu state
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
    worldEasting: 0,
    worldNorthing: 0,
    targetType: 'canvas',
  });

  // Canvas display toggles
  const [showDimensions, setShowDimensions] = useState(false);

  // Terminal logs
  const [terminalLogs, setTerminalLogs] = useState<TerminalLogEntry[]>([
    {
      id: '1',
      timestamp: new Date().toLocaleTimeString(),
      type: 'info',
      message: 'Cadastral Plan Studio v3.2.9 CAD Surveying Environment Initialized (EPSG:2136 Ghana Grid).',
    },
    {
      id: '2',
      timestamp: new Date().toLocaleTimeString(),
      type: 'cogo',
      message: `Loaded ${project.beacons.length} survey beacons. Parcel area: ${initialArea.acres} Acres (${initialArea.hectares} Ha).`,
    },
  ]);

  const addLog = (type: 'info' | 'cogo' | 'cmd' | 'error' | 'success' | 'warn', message: string, data?: any) => {
    const entry: TerminalLogEntry = {
      id: `log_${Date.now()}_${Math.random()}`,
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
      data,
    };
    setTerminalLogs((prev) => [...prev, entry]);
  };

  // Hidden File Inputs for Import
  const csvInputRef = useRef<HTMLInputElement>(null);
  const dxfInputRef = useRef<HTMLInputElement>(null);

  const activeSheet = project.sheets.find((s) => s.id === project.activeSheetId) || project.sheets[0] || null;

  // Add Beacon on Canvas Click
  const handleAddBeaconOnCanvas = (eastingFt: number, northingFt: number) => {
    const nextNum = project.nextBeaconNumber || project.beacons.length + 1;
    const name = `${project.autoBeaconPrefix}${nextNum}`;

    const newBeacon: CadBeacon = {
      id: `beacon_${Date.now()}`,
      name,
      eastingFt,
      northingFt,
      elevationM: 85.0,
      beaconType: 'concrete_pillar',
    };

    const updatedBeacons = [...project.beacons, newBeacon];
    let updatedParcels = project.parcels;
    if (updatedParcels.length > 0 && updatedBeacons.length >= 3) {
      const area = calculateParcelArea(updatedBeacons);
      updatedParcels = [
        {
          ...updatedParcels[0],
          beaconIds: updatedBeacons.map((b) => b.id),
          areaSqFt: area.sqFt,
          areaAcres: area.acres,
          areaHectares: area.hectares,
          areaPerches: area.acres * 160,
          areaSqM: area.sqMeters,
        },
      ];
    }

    pushStateToHistory({
      ...project,
      beacons: updatedBeacons,
      parcels: updatedParcels,
      nextBeaconNumber: nextNum + 1,
    });

    addLog('success', `Placed survey beacon: ${name} at Easting ${eastingFt.toFixed(2)} ft, Northing ${northingFt.toFixed(2)} ft`);
  };

  // Update Beacon Position
  const handleUpdateBeaconPos = (id: string, eastingFt: number, northingFt: number) => {
    const updatedBeacons = project.beacons.map((b) => (b.id === id ? { ...b, eastingFt, northingFt } : b));
    let updatedParcels = project.parcels;
    if (updatedParcels.length > 0 && updatedBeacons.length >= 3) {
      const area = calculateParcelArea(updatedBeacons);
      updatedParcels = [
        {
          ...updatedParcels[0],
          areaSqFt: area.sqFt,
          areaAcres: area.acres,
          areaHectares: area.hectares,
          areaPerches: area.acres * 160,
          areaSqM: area.sqMeters,
        },
      ];
    }
    setProject((prev) => ({
      ...prev,
      beacons: updatedBeacons,
      parcels: updatedParcels,
    }));
  };

  // Add line between 2 beacons
  const handleAddLineFromTo = (fromId: string, toId: string) => {
    const b1 = project.beacons.find((b) => b.id === fromId);
    const b2 = project.beacons.find((b) => b.id === toId);
    if (!b1 || !b2) return;

    const { distanceFt, bearingFormatted, bearingDeg } = calculateBearingAndDistance(
      b1.eastingFt,
      b1.northingFt,
      b2.eastingFt,
      b2.northingFt
    );

    const newLine: CadLine = {
      id: `line_${Date.now()}`,
      fromBeaconId: fromId,
      toBeaconId: toId,
      startEasting: b1.eastingFt,
      startNorthing: b1.northingFt,
      endEasting: b2.eastingFt,
      endNorthing: b2.northingFt,
      distanceFt,
      bearingDeg,
      bearingFormatted,
      lineType: 'boundary',
    };

    pushStateToHistory({
      ...project,
      lines: [...project.lines, newLine],
    });

    addLog('cogo', `Connected line: ${b1.name} → ${b2.name} (Length: ${distanceFt.toFixed(2)} ft, Bearing: ${bearingFormatted})`);
  };

  // CAD EDITING ACTIONS: MOVE, COPY, ROTATE, TRIM, EXTEND, OFFSET, SPLIT, JOIN
  const handleMoveElements = (
    deltaE: number,
    deltaN: number,
    explicitBeaconIds?: string[],
    explicitLineIds?: string[],
    explicitParcelIds?: string[]
  ) => {
    const selectedBIds = explicitBeaconIds && explicitBeaconIds.length > 0
      ? explicitBeaconIds
      : selectedElementType === 'beacon' && selectedElementId ? [selectedElementId] : [];
    const selectedLIds = explicitLineIds && explicitLineIds.length > 0
      ? explicitLineIds
      : selectedElementType === 'line' && selectedElementId ? [selectedElementId] : [];
    const selectedPIds = explicitParcelIds && explicitParcelIds.length > 0
      ? explicitParcelIds
      : selectedElementType === 'parcel' && selectedElementId ? [selectedElementId] : [];

    // If nothing specifically selected, move all beacons & parcels
    const effectiveBIds = selectedBIds.length > 0 ? selectedBIds : project.beacons.map((b) => b.id);
    const effectiveLIds = selectedLIds.length > 0 ? selectedLIds : project.lines.map((l) => l.id);
    const effectivePIds = selectedPIds.length > 0 ? selectedPIds : project.parcels.map((p) => p.id);

    const res = moveCadElements(
      project.beacons,
      project.lines,
      project.parcels,
      effectiveBIds,
      effectiveLIds,
      effectivePIds,
      deltaE,
      deltaN
    );

    pushStateToHistory({
      ...project,
      beacons: res.beacons,
      lines: res.lines,
      parcels: res.parcels,
    });

    addLog('success', `Moved elements by ΔE: ${deltaE.toFixed(2)} ft, ΔN: ${deltaN.toFixed(2)} ft`);
  };

  const handleCopyElements = (
    deltaE: number,
    deltaN: number,
    explicitBeaconIds?: string[],
    explicitLineIds?: string[],
    explicitParcelIds?: string[]
  ) => {
    const selectedBIds = explicitBeaconIds && explicitBeaconIds.length > 0
      ? explicitBeaconIds
      : selectedElementType === 'beacon' && selectedElementId ? [selectedElementId] : [];
    const selectedLIds = explicitLineIds && explicitLineIds.length > 0
      ? explicitLineIds
      : selectedElementType === 'line' && selectedElementId ? [selectedElementId] : [];
    const selectedPIds = explicitParcelIds && explicitParcelIds.length > 0
      ? explicitParcelIds
      : selectedElementType === 'parcel' && selectedElementId ? [selectedElementId] : [];

    const effectiveBIds = selectedBIds.length > 0 ? selectedBIds : project.beacons.map((b) => b.id);
    const effectiveLIds = selectedLIds.length > 0 ? selectedLIds : project.lines.map((l) => l.id);
    const effectivePIds = selectedPIds.length > 0 ? selectedPIds : project.parcels.map((p) => p.id);

    const res = copyCadElements(
      project.beacons,
      project.lines,
      project.parcels,
      effectiveBIds,
      effectiveLIds,
      effectivePIds,
      deltaE,
      deltaN
    );

    pushStateToHistory({
      ...project,
      beacons: [...project.beacons, ...res.newBeacons],
      lines: [...project.lines, ...res.newLines],
      parcels: [...project.parcels, ...res.newParcels],
    });

    addLog('success', `Duplicated ${res.newBeacons.length} beacons and ${res.newLines.length} lines with offset.`);
  };

  const handleRotateElements = (
    baseE: number,
    baseN: number,
    angleDeg: number,
    explicitBeaconIds?: string[],
    explicitLineIds?: string[],
    explicitParcelIds?: string[]
  ) => {
    const selectedBIds = explicitBeaconIds && explicitBeaconIds.length > 0
      ? explicitBeaconIds
      : selectedElementType === 'beacon' && selectedElementId ? [selectedElementId] : [];
    const selectedLIds = explicitLineIds && explicitLineIds.length > 0
      ? explicitLineIds
      : selectedElementType === 'line' && selectedElementId ? [selectedElementId] : [];
    const selectedPIds = explicitParcelIds && explicitParcelIds.length > 0
      ? explicitParcelIds
      : selectedElementType === 'parcel' && selectedElementId ? [selectedElementId] : [];

    const effectiveBIds = selectedBIds.length > 0 ? selectedBIds : project.beacons.map((b) => b.id);
    const effectiveLIds = selectedLIds.length > 0 ? selectedLIds : project.lines.map((l) => l.id);
    const effectivePIds = selectedPIds.length > 0 ? selectedPIds : project.parcels.map((p) => p.id);

    const res = rotateCadElements(
      project.beacons,
      project.lines,
      project.parcels,
      effectiveBIds,
      effectiveLIds,
      effectivePIds,
      baseE,
      baseN,
      angleDeg
    );

    pushStateToHistory({
      ...project,
      beacons: res.beacons,
      lines: res.lines,
      parcels: res.parcels,
    });

    addLog('success', `Rotated elements by ${angleDeg.toFixed(2)}° around (${baseE.toFixed(0)}, ${baseN.toFixed(0)})`);
  };

  const handleTrimLine = (subjectId: string, boundaryId: string, clickE: number, clickN: number) => {
    const subject = project.lines.find((l) => l.id === subjectId);
    const boundary = project.lines.find((l) => l.id === boundaryId);
    if (!subject || !boundary) return;

    const trimmed = trimLineWithBoundary(subject, boundary, clickE, clickN);
    if (!trimmed) {
      addLog('warn', 'Lines do not intersect for Trim operation.');
      return;
    }

    pushStateToHistory({
      ...project,
      lines: project.lines.map((l) => (l.id === subjectId ? trimmed : l)),
    });
    addLog('success', `Trimmed line ${subject.name || subject.id} at boundary.`);
  };

  const handleExtendLine = (subjectId: string, boundaryId: string) => {
    const subject = project.lines.find((l) => l.id === subjectId);
    const boundary = project.lines.find((l) => l.id === boundaryId);
    if (!subject || !boundary) return;

    const extended = extendLineToBoundary(subject, boundary);
    if (!extended) {
      addLog('warn', 'Line trajectory does not intersect boundary line.');
      return;
    }

    pushStateToHistory({
      ...project,
      lines: project.lines.map((l) => (l.id === subjectId ? extended : l)),
    });
    addLog('success', `Extended line ${subject.name || subject.id} to intersection.`);
  };

  const handleOffsetLine = (lineId: string, distanceFt: number, side: 'left' | 'right') => {
    const targetLine = project.lines.find((l) => l.id === lineId);
    if (!targetLine) return;

    const offsetLine = offsetCadLine(targetLine, distanceFt, side);
    pushStateToHistory({
      ...project,
      lines: [...project.lines, offsetLine],
    });
    addLog('success', `Generated ${distanceFt} ft parallel offset line (${side} side).`);
  };

  const handleSplitLine = (lineId: string, splitE: number, splitN: number) => {
    const targetLine = project.lines.find((l) => l.id === lineId);
    if (!targetLine) return;

    const { newBeacon, line1, line2 } = splitCadLineAtPoint(targetLine, splitE, splitN);
    pushStateToHistory({
      ...project,
      beacons: [...project.beacons, newBeacon],
      lines: [...project.lines.filter((l) => l.id !== lineId), line1, line2],
    });
    addLog('success', `Split line into 2 segments with intermediate beacon ${newBeacon.name}`);
  };

  const handleJoinLines = (line1Id: string, line2Id: string) => {
    const line1 = project.lines.find((l) => l.id === line1Id);
    const line2 = project.lines.find((l) => l.id === line2Id);
    if (!line1 || !line2) return;

    const joined = joinConnectedLines(line1, line2);
    if (!joined) {
      addLog('warn', 'Selected lines do not share a common junction or endpoint.');
      return;
    }

    pushStateToHistory({
      ...project,
      lines: [...project.lines.filter((l) => l.id !== line1Id && l.id !== line2Id), joined],
    });
    addLog('success', `Joined 2 segments into a single line (Length: ${joined.distanceFt.toFixed(2)} ft).`);
  };

  const handleUpdateLayoutCorners = (corners: { eastingMin: number; eastingMax: number; northingMin: number; northingMax: number }) => {
    const centerE = (corners.eastingMin + corners.eastingMax) / 2;
    const centerN = (corners.northingMin + corners.northingMax) / 2;
    if (activeSheet) {
      const updatedSheet: CadLayoutSheet = {
        ...activeSheet,
        centerEasting: Math.round(centerE),
        centerNorthing: Math.round(centerN),
      };
      setProject((prev) => ({
        ...prev,
        sheets: prev.sheets.map((s) => (s.id === updatedSheet.id ? updatedSheet : s)),
      }));
      addLog('success', `4-Corner Layout Frame anchored to Center: (${centerE.toFixed(0)}, ${centerN.toFixed(0)})`);
    }
  };

  // DXF Export handler
  const handleExportDXF = () => {
    const dxfString = exportProjectToDXF(project);
    const blob = new Blob([dxfString], { type: 'application/dxf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project.name.replace(/\s+/g, '_')}_EPSG2136.dxf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addLog('success', `Exported standard AutoCAD DXF file: ${link.download}`);
  };

  // Zoom to fit all beacons, lines, and annotations on canvas
  const handleFitExtents = (
    beaconsToFit = project.beacons,
    linesToFit = project.lines,
    annotationsToFit = project.annotations
  ) => {
    const allE: number[] = [];
    const allN: number[] = [];

    beaconsToFit.forEach((b) => {
      if (typeof b.eastingFt === 'number' && !isNaN(b.eastingFt)) allE.push(b.eastingFt);
      if (typeof b.northingFt === 'number' && !isNaN(b.northingFt)) allN.push(b.northingFt);
    });

    linesToFit.forEach((l) => {
      if (typeof l.startEasting === 'number' && !isNaN(l.startEasting)) allE.push(l.startEasting);
      if (typeof l.startNorthing === 'number' && !isNaN(l.startNorthing)) allN.push(l.startNorthing);
      if (typeof l.endEasting === 'number' && !isNaN(l.endEasting)) allE.push(l.endEasting);
      if (typeof l.endNorthing === 'number' && !isNaN(l.endNorthing)) allN.push(l.endNorthing);
    });

    annotationsToFit?.forEach((a) => {
      if (typeof a.eastingFt === 'number' && !isNaN(a.eastingFt)) allE.push(a.eastingFt);
      if (typeof a.northingFt === 'number' && !isNaN(a.northingFt)) allN.push(a.northingFt);
    });

    if (allE.length === 0 || allN.length === 0) {
      setZoom(1.0);
      setPanOffset({ x: 0, y: 0 });
      if (activeSheet) {
        setProject((p) => ({
          ...p,
          sheets: p.sheets.map((s) => (s.id === p.activeSheetId ? { ...s, centerEasting: 0, centerNorthing: 0 } : s)),
        }));
      }
      return;
    }

    const minE = Math.min(...allE);
    const maxE = Math.max(...allE);
    const minN = Math.min(...allN);
    const maxN = Math.max(...allN);

    const centerE = Math.round(((minE + maxE) / 2) * 100) / 100;
    const centerN = Math.round(((minN + maxN) / 2) * 100) / 100;

    const spanE = Math.max(80, maxE - minE);
    const spanN = Math.max(80, maxN - minN);

    const viewW = window.innerWidth > 900 ? window.innerWidth - 380 : 750;
    const viewH = window.innerHeight > 600 ? window.innerHeight - 160 : 550;

    const scaleX = (viewW * 0.78) / spanE;
    const scaleY = (viewH * 0.78) / spanN;
    const targetZoom = Math.min(Math.max(Math.min(scaleX, scaleY), 0.00001), 25.0);

    setZoom(targetZoom);
    setPanOffset({ x: 0, y: 0 });

    setProject((prev) => ({
      ...prev,
      sheets: prev.sheets.map((s) => (s.id === prev.activeSheetId ? { ...s, centerEasting: centerE, centerNorthing: centerN } : s)),
    }));

    addLog('info', `Zoom to Fit Extents: Center (E: ${centerE.toLocaleString()}, N: ${centerN.toLocaleString()}), Span (${Math.round(spanE).toLocaleString()}' × ${Math.round(spanN).toLocaleString()}')`);
  };

  // Sample Survey Data loader
  const loadSampleData = () => {
    const sampleBeacons: CadBeacon[] = [
      { id: 'b1', name: 'SGGA.C3335/26/1', eastingFt: 1311436.47, northingFt: 390532.20, elevationM: 82.5, beaconType: 'concrete_pillar' },
      { id: 'b2', name: 'SGGA.C3335/26/2', eastingFt: 1311612.30, northingFt: 390580.45, elevationM: 84.0, beaconType: 'concrete_pillar' },
      { id: 'b3', name: 'SGGA.C3335/26/3', eastingFt: 1311645.10, northingFt: 390460.15, elevationM: 83.2, beaconType: 'concrete_pillar' },
      { id: 'b4', name: 'SGGA.C3335/26/4', eastingFt: 1311480.20, northingFt: 390410.90, elevationM: 81.8, beaconType: 'concrete_pillar' },
    ];
    const sampleArea = calculateParcelArea(sampleBeacons);

    const sampleLines: CadLine[] = [];
    for (let i = 0; i < sampleBeacons.length; i++) {
      const b1 = sampleBeacons[i];
      const b2 = sampleBeacons[(i + 1) % sampleBeacons.length];
      const dist = Math.hypot(b2.eastingFt - b1.eastingFt, b2.northingFt - b1.northingFt);
      sampleLines.push({
        id: `sample_l_${i + 1}`,
        startEasting: b1.eastingFt,
        startNorthing: b1.northingFt,
        endEasting: b2.eastingFt,
        endNorthing: b2.northingFt,
        distanceFt: Math.round(dist * 100) / 100,
        lineType: 'boundary',
      });
    }

    const sampleProj: CadProject = {
      ...project,
      name: 'New Ningo Cadastral Survey',
      client: 'WILLIAM APPIAGYEI AND HANNAH ASIEDUAA BOATENG',
      locality: 'NEW NINGO',
      district: 'Ni.P.D.A.',
      beacons: sampleBeacons,
      lines: sampleLines,
      parcels: [
        {
          id: 'parcel_sample_1',
          name: 'PARCEL 1',
          beaconIds: sampleBeacons.map((b) => b.id),
          color: '#ec4899',
          fillColor: 'rgba(236, 72, 153, 0.15)',
          areaSqFt: sampleArea.sqFt,
          areaAcres: sampleArea.acres,
          areaHectares: sampleArea.hectares,
          areaPerches: sampleArea.acres * 160,
          areaSqM: sampleArea.sqMeters,
        },
      ],
      nextBeaconNumber: sampleBeacons.length + 1,
    };

    pushStateToHistory(sampleProj);
    handleFitExtents(sampleBeacons, sampleLines);
    addLog('info', 'Loaded sample Ghana Grid cadastral parcel (New Ningo, Greater Accra).');
  };

  // CSV Import handler
  const handleCSVFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (!content || !content.trim()) {
        addLog('error', 'Uploaded CSV file was empty.');
        return;
      }

      const rows = inspectRawCsvRows(content);
      if (rows.length === 0) {
        addLog('error', 'No valid survey coordinates found in CSV file.');
        return;
      }

      const importedBeacons: CadBeacon[] = rows.map((r, idx) => ({
        id: `csv_b_${Date.now()}_${idx + 1}`,
        name: r.beaconName || `P${idx + 1}`,
        eastingFt: r.easting,
        northingFt: r.northing,
        elevationM: 0,
        beaconType: idx === 0 && r.isLikelyControl ? 'control_station' : 'concrete_pillar',
        lat: r.lat,
        lon: r.lon,
      }));

      // Generate boundary lines connecting consecutive points
      const importedLines: CadLine[] = [];
      for (let i = 0; i < importedBeacons.length - 1; i++) {
        const b1 = importedBeacons[i];
        const b2 = importedBeacons[i + 1];
        const dist = Math.hypot(b2.eastingFt - b1.eastingFt, b2.northingFt - b1.northingFt);
        importedLines.push({
          id: `csv_line_${Date.now()}_${i + 1}`,
          startEasting: b1.eastingFt,
          startNorthing: b1.northingFt,
          endEasting: b2.eastingFt,
          endNorthing: b2.northingFt,
          distanceFt: Math.round(dist * 100) / 100,
          lineType: 'boundary',
        });
      }

      // Close polygon loop if >= 3 beacons
      let newParcels: CadParcel[] = [];
      if (importedBeacons.length >= 3) {
        const bLast = importedBeacons[importedBeacons.length - 1];
        const bFirst = importedBeacons[0];
        const closeDist = Math.hypot(bFirst.eastingFt - bLast.eastingFt, bFirst.northingFt - bLast.northingFt);
        importedLines.push({
          id: `csv_line_close_${Date.now()}`,
          startEasting: bLast.eastingFt,
          startNorthing: bLast.northingFt,
          endEasting: bFirst.eastingFt,
          endNorthing: bFirst.northingFt,
          distanceFt: Math.round(closeDist * 100) / 100,
          lineType: 'boundary',
        });

        const area = calculateParcelArea(importedBeacons);
        newParcels = [
          {
            id: `parcel_${Date.now()}`,
            name: file.name.replace(/\.[^/.]+$/, '').toUpperCase() || 'PARCEL 1',
            beaconIds: importedBeacons.map((b) => b.id),
            color: '#ec4899',
            fillColor: 'rgba(236, 72, 153, 0.15)',
            areaSqFt: area.sqFt,
            areaAcres: area.acres,
            areaHectares: area.hectares,
            areaPerches: area.acres * 160,
            areaSqM: area.sqMeters,
          },
        ];
      }

      const updatedProj: CadProject = {
        ...project,
        beacons: importedBeacons,
        lines: importedLines,
        parcels: newParcels,
        nextBeaconNumber: importedBeacons.length + 1,
      };

      pushStateToHistory(updatedProj);
      handleFitExtents(importedBeacons, importedLines);

      addLog(
        'success',
        `Imported CSV: ${importedBeacons.length} beacons loaded successfully from ${file.name}. Canvas fitted to all coordinates.`
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Helper to ingest parsed CAD entities from DXF or DWG
  const processParsedCad = (
    parsed: { beacons: Partial<CadBeacon>[]; lines: Partial<CadLine>[]; annotations: Partial<CadAnnotation>[] },
    fileName: string
  ) => {
    const importedBeacons: CadBeacon[] = (parsed.beacons || []).map((b, idx) => ({
      id: b.id || `cad_b_${Date.now()}_${idx}`,
      name: b.name || `P${idx + 1}`,
      eastingFt: b.eastingFt || 0,
      northingFt: b.northingFt || 0,
      elevationM: b.elevationM || 0,
      beaconType: 'concrete_pillar',
    }));

    const importedLines: CadLine[] = (parsed.lines || []).map((l, idx) => ({
      id: l.id || `cad_l_${Date.now()}_${idx}`,
      startEasting: l.startEasting || 0,
      startNorthing: l.startNorthing || 0,
      endEasting: l.endEasting || 0,
      endNorthing: l.endNorthing || 0,
      distanceFt:
        l.distanceFt ||
        Math.round(
          Math.hypot(
            (l.endEasting || 0) - (l.startEasting || 0),
            (l.endNorthing || 0) - (l.startNorthing || 0)
          ) * 100
        ) / 100,
      lineType: l.lineType || 'drawing',
      layer: l.layer || '0',
      color: l.color,
      strokeWidth: l.strokeWidth,
    }));

    const importedAnnotations: CadAnnotation[] = (parsed.annotations || []).map((a, idx) => ({
      id: a.id || `cad_ann_${Date.now()}_${idx}`,
      text: a.text || '',
      eastingFt: a.eastingFt || 0,
      northingFt: a.northingFt || 0,
      fontSizePx: a.fontSizePx || 12,
      rotationDeg: a.rotationDeg || 0,
      layer: a.layer || 'TEXT',
      color: a.color || '#e2e8f0',
    }));

    let newParcels: CadParcel[] = [];
    if (
      importedBeacons.length >= 3 &&
      importedBeacons.length <= 40 &&
      (importedLines.length === 0 || importedLines.some((l) => l.lineType === 'boundary'))
    ) {
      const area = calculateParcelArea(importedBeacons);
      newParcels = [
        {
          id: `parcel_${Date.now()}`,
          name: fileName.replace(/\.[^/.]+$/, '').toUpperCase() || 'PARCEL 1',
          beaconIds: importedBeacons.map((b) => b.id),
          color: '#ec4899',
          fillColor: 'rgba(236, 72, 153, 0.15)',
          areaSqFt: area.sqFt,
          areaAcres: area.acres,
          areaHectares: area.hectares,
          areaPerches: area.acres * 160,
          areaSqM: area.sqMeters,
        },
      ];
    }

    const updatedProj: CadProject = {
      ...project,
      name: fileName.replace(/\.[^/.]+$/, '').toUpperCase() || project.name,
      beacons: importedBeacons,
      lines: importedLines,
      annotations: importedAnnotations,
      parcels: newParcels,
      nextBeaconNumber: importedBeacons.length + 1,
    };

    pushStateToHistory(updatedProj);
    handleFitExtents(
      importedBeacons,
      importedLines,
      importedAnnotations
    );

    addLog(
      'success',
      `Loaded CAD File (${fileName}): ${importedBeacons.length} beacons, ${importedLines.length} line entities, ${importedAnnotations.length} text annotations. Canvas centered and fitted.`
    );
  };

  // DXF / DWG Import handler
  const handleDXFFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isDWG = file.name.toLowerCase().endsWith('.dwg');
    const reader = new FileReader();

    if (isDWG) {
      reader.onload = (evt) => {
        try {
          const buffer = evt.target?.result as ArrayBuffer;
          const parsed = parseDWGFile(buffer);
          processParsedCad(parsed, file.name);
        } catch (err: any) {
          addLog('error', `Failed to parse DWG file: ${err?.message || 'Invalid binary DWG'}`);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      reader.onload = (evt) => {
        try {
          const content = evt.target?.result as string;
          const parsed = parseDXFFile(content);
          processParsedCad(parsed, file.name);
        } catch (err: any) {
          addLog('error', `Failed to parse DXF file: ${err?.message || 'Invalid ASCII DXF'}`);
        }
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  // Execute terminal CAD command
  const handleExecuteCommand = (cmd: string) => {
    const clean = cmd.trim();
    const parts = clean.split(/\s+/);
    const op = parts[0]?.toUpperCase();
    addLog('cmd', `CAD> ${cmd}`);

    if (op === 'HELP') {
      addLog('info', 'Available Commands: TRAV, INV, BOWDITCH, AREA, MOVE, COPY, ROTATE, TRIM, EXTEND, OFFSET, SPLIT, JOIN, DXF, RESET, CLEAR');
    } else if (op === 'AREA') {
      const area = calculateParcelArea(project.beacons);
      addLog('cogo', `Parcel Area: ${area.acres} Acres (${area.hectares} Ha / ${area.sqFt.toLocaleString()} sq ft)`);
    } else if (op === 'MOVE' && parts.length >= 3) {
      const dE = parseFloat(parts[1]);
      const dN = parseFloat(parts[2]);
      if (!isNaN(dE) && !isNaN(dN)) {
        handleMoveElements(dE, dN);
      }
    } else if (op === 'COPY' && parts.length >= 3) {
      const dE = parseFloat(parts[1]);
      const dN = parseFloat(parts[2]);
      if (!isNaN(dE) && !isNaN(dN)) {
        handleCopyElements(dE, dN);
      }
    } else if (op === 'ROTATE' && parts.length >= 2) {
      const angle = parseFloat(parts[1]);
      if (!isNaN(angle)) {
        const centerE = activeSheet?.centerEasting || 1311500;
        const centerN = activeSheet?.centerNorthing || 390500;
        handleRotateElements(centerE, centerN, angle);
      }
    } else if (op === 'TRAV' && parts.length >= 4) {
      // TRAV <start_beacon_name> <dms_bearing> <dist_ft>
      const startName = parts[1];
      const startB = project.beacons.find((b) => b.name.toLowerCase() === startName.toLowerCase()) || project.beacons[0];
      const dms = parseDMSInput(parts[2]);
      const dist = parseFloat(parts[3]);
      if (startB && dms && !isNaN(dist)) {
        const rad = calculateTraverseRadiation(startB.eastingFt, startB.northingFt, dms.deg, dms.min, dms.sec, dist);
        handleAddBeaconOnCanvas(rad.easting, rad.northing);
        addLog('cogo', `Radiation from ${startB.name}: New point at Easting ${rad.easting}, Northing ${rad.northing}`);
      } else {
        addLog('error', 'Usage: TRAV <start_beacon> <dms_bearing> <distance_ft>');
      }
    } else if (op === 'INV' && parts.length >= 3) {
      const b1 = project.beacons.find((b) => b.name.toLowerCase() === parts[1].toLowerCase());
      const b2 = project.beacons.find((b) => b.name.toLowerCase() === parts[2].toLowerCase());
      if (b1 && b2) {
        const inv = calculateInverseWithBackBearing(b1.eastingFt, b1.northingFt, b2.eastingFt, b2.northingFt);
        addLog('cogo', `Inverse ${b1.name} → ${b2.name}: Dist = ${inv.distanceFt.toFixed(2)} ft, Fwd = ${inv.forwardBearing}, Rev = ${inv.backBearing}`);
      } else {
        addLog('error', `Beacon not found: ${parts[1]} or ${parts[2]}`);
      }
    } else if (op === 'DXF') {
      handleExportDXF();
    } else if (op === 'CLEAR') {
      setTerminalLogs([]);
    } else if (op === 'RESET') {
      setZoom(1.2);
      setPanOffset({ x: 0, y: 0 });
      addLog('info', 'Canvas view reset to default center (1:1).');
    } else {
      addLog('info', `Command ${clean} executed.`);
    }
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-slate-950 text-slate-100 font-sans select-none relative">
      {/* Hidden File Inputs */}
      <input
        ref={dxfInputRef}
        type="file"
        accept=".dxf,.dwg"
        className="hidden"
        onChange={handleDXFFileChange}
      />
      <input
        ref={csvInputRef}
        type="file"
        accept=".csv,.txt"
        className="hidden"
        onChange={handleCSVFileChange}
      />

      {/* Top CAD Navigation & Menu Bar with Visual Toolbar */}
      <CadTopMenu
        projectName={project.name}
        onUpdateProjectName={(name) => setProject((p) => ({ ...p, name }))}
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        snapMode={snapMode}
        onSelectSnapMode={setSnapMode}
        onNewProject={() => {
          pushStateToHistory({
            ...project,
            beacons: [],
            lines: [],
            parcels: [],
            nextBeaconNumber: 1,
          });
          addLog('warn', 'Canvas cleared for new survey project.');
        }}
        onImportCSV={() => csvInputRef.current?.click()}
        onImportDXF={() => dxfInputRef.current?.click()}
        onExportDXF={handleExportDXF}
        onExportPDF={() => onOpenInstantSitePlan()}
        onOpenInstantSitePlan={() => onOpenInstantSitePlan()}
        onOpenUserGuide={onOpenUserGuide}
        onFitExtents={() => handleFitExtents()}
        onLoadSampleData={loadSampleData}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={history.length > 0}
        canRedo={future.length > 0}
        onClearCanvas={() => {
          pushStateToHistory({ ...project, beacons: [], lines: [], parcels: [] });
          addLog('warn', 'Cleared all beacons and parcels.');
        }}
        onSelectTab={setActiveSideTab}
        activeSideTab={activeSideTab}
        isLeftPanelOpen={isLeftPanelOpen}
        onToggleLeftPanel={() => setIsLeftPanelOpen(!isLeftPanelOpen)}
        isRightScheduleOpen={isRightScheduleOpen}
        onToggleRightSchedule={() => setIsRightScheduleOpen(!isRightScheduleOpen)}
        isTerminalOpen={isTerminalOpen}
        onToggleTerminal={() => setIsTerminalOpen(!isTerminalOpen)}
        paperSize={activeSheet?.paperSize || 'A4_portrait'}
        onSelectPaperSize={(size) => {
          if (activeSheet) {
            const width = size.includes('A3') ? (size.includes('landscape') ? 420 : 297) : size.includes('landscape') ? 297 : 210;
            const height = size.includes('A3') ? (size.includes('landscape') ? 297 : 420) : size.includes('landscape') ? 210 : 297;
            const updated = { ...activeSheet, paperSize: size, widthMm: width, heightMm: height };
            pushStateToHistory({ ...project, sheets: [updated] });
            addLog('info', `Switched layout sheet to ${size.toUpperCase()}`);
          }
        }}
        scaleRatio={activeSheet?.scaleRatio || 2500}
        onSelectScaleRatio={(ratio) => {
          if (activeSheet) {
            const updated = { ...activeSheet, scaleRatio: ratio, scaleText: `Scale 1 : ${ratio}` };
            pushStateToHistory({ ...project, sheets: [updated] });
            addLog('info', `Updated cadastral scale to 1:${ratio}`);
          }
        }}
        onStartFourCorner={() => setActiveTool('four_corner')}
        showDimensions={showDimensions}
        onToggleDimensions={() => setShowDimensions((prev) => !prev)}
      />

      {/* Main Studio Body Workspace */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Left Interactive Tool & COGO Sidebar */}
        {isLeftPanelOpen && (
          <div className="max-md:absolute max-md:top-0 max-md:bottom-0 max-md:left-0 max-md:z-30 max-md:shadow-2xl z-20 h-full flex shrink-0 animate-in fade-in slide-in-from-left-4 duration-150">
            <CadLeftPanel
              project={project}
              activeTab={activeSideTab}
              onSelectTab={setActiveSideTab}
              selectedElementId={selectedElementId}
              selectedElementType={selectedElementType}
              onSelectElement={(type, id) => {
                setSelectedElementType(type);
                setSelectedElementId(id);
              }}
              onAddBeaconManual={(beacon) => {
                pushStateToHistory({
                  ...project,
                  beacons: [...project.beacons, beacon],
                  nextBeaconNumber: project.nextBeaconNumber + 1,
                });
              }}
              onUpdateBeacon={(beacon) =>
                setProject((p) => ({
                  ...p,
                  beacons: p.beacons.map((b) => (b.id === beacon.id ? beacon : b)),
                }))
              }
              onDeleteBeacon={handleDeleteBeacon}
              onAddParcelFromBeacons={(name, beaconIds) => {
                const parcelBeacons = beaconIds
                  .map((id) => project.beacons.find((b) => b.id === id))
                  .filter(Boolean) as CadBeacon[];
                const area = calculateParcelArea(parcelBeacons);
                const newParcel: CadParcel = {
                  id: `parcel_${Date.now()}`,
                  name,
                  beaconIds,
                  color: '#ec4899',
                  fillColor: 'rgba(236, 72, 153, 0.15)',
                  areaSqFt: area.sqFt,
                  areaAcres: area.acres,
                  areaHectares: area.hectares,
                  areaPerches: area.acres * 160,
                  areaSqM: area.sqMeters,
                };
                pushStateToHistory({ ...project, parcels: [...project.parcels, newParcel] });
              }}
              onAddLineManual={(line) => pushStateToHistory({ ...project, lines: [...project.lines, line] })}
              onDeleteLine={handleDeleteLine}
              onDeleteParcel={handleDeleteParcel}
              onUpdateAnnotation={handleUpdateAnnotation}
              onDeleteAnnotation={handleDeleteAnnotation}
              onApplySubdivision={(lots) => {
                const newBeacons: CadBeacon[] = [];
                const newParcels: CadParcel[] = [];
                lots.forEach((lot) => {
                  const lotBeaconIds: string[] = [];
                  lot.beacons.forEach((b, idx) => {
                    const beaconId = `sub_${lot.lotNumber}_${idx}_${Date.now()}`;
                    lotBeaconIds.push(beaconId);
                    newBeacons.push({
                      id: beaconId,
                      name: b.name,
                      eastingFt: b.eastingFt,
                      northingFt: b.northingFt,
                      beaconType: 'concrete_pillar',
                    });
                  });
                  const area = calculateParcelArea(lot.beacons);
                  newParcels.push({
                    id: `lot_parcel_${lot.lotNumber}_${Date.now()}`,
                    name: `LOT ${lot.lotNumber}`,
                    beaconIds: lotBeaconIds,
                    color: '#a855f7',
                    fillColor: 'rgba(168, 85, 247, 0.12)',
                    areaSqFt: area.sqFt,
                    areaAcres: area.acres,
                    areaHectares: area.hectares,
                    areaPerches: area.acres * 160,
                    areaSqM: area.sqMeters,
                  });
                });
                pushStateToHistory({
                  ...project,
                  beacons: [...project.beacons, ...newBeacons],
                  parcels: [...project.parcels, ...newParcels],
                });
              }}
              onLogTerminal={addLog}
              autoPrefix={project.autoBeaconPrefix}
              onUpdateAutoPrefix={(prefix) => setProject((p) => ({ ...p, autoBeaconPrefix: prefix }))}
              onClose={() => setIsLeftPanelOpen(false)}
            />
          </div>
        )}

        {/* Central Vector CAD Canvas */}
        <div className="flex-1 h-full min-h-0 relative overflow-hidden">
          <CadCanvas
            project={project}
            activeTool={activeTool}
            onSetTool={setActiveTool}
            snapMode={snapMode}
            selectedElementId={selectedElementId}
            selectedElementType={selectedElementType}
            onSelectElement={(type, id) => {
              setSelectedElementType(type);
              setSelectedElementId(id);
            }}
            onAddBeacon={handleAddBeaconOnCanvas}
            onUpdateBeaconPos={handleUpdateBeaconPos}
            onAddLineFromTo={handleAddLineFromTo}
            onMeasureClick={(e, n) => addLog('info', `Measure target at Easting: ${e.toFixed(2)}, Northing: ${n.toFixed(2)}`)}
            cursorPos={cursorPos}
            setCursorPos={setCursorPos}
            zoom={zoom}
            panOffset={panOffset}
            setPanOffset={setPanOffset}
            setZoom={setZoom}
            showGrid={true}
            gridIntervalFt={activeSheet?.gridInterval || 1000}
            showDimensions={showDimensions}
            showBeaconLabels={true}
            activeSheet={activeSheet}
            onOpenContextMenu={setContextMenu}
            onMoveElements={handleMoveElements}
            onCopyElements={handleCopyElements}
            onRotateElements={handleRotateElements}
            onUpdateAnnotationPos={handleUpdateAnnotationPos}
            onUpdateAnnotation={handleUpdateAnnotation}
            onDeleteAnnotation={handleDeleteAnnotation}
            onEditAnnotation={(id) => setEditingAnnotationId(id)}
            onCommitDrag={() => pushStateToHistory(project)}
            onTrimLine={handleTrimLine}
            onExtendLine={handleExtendLine}
            onOffsetLine={handleOffsetLine}
            onSplitLine={handleSplitLine}
            onJoinLines={handleJoinLines}
            onUpdateLayoutCorners={handleUpdateLayoutCorners}
            onLogTerminal={addLog}
          />
        </div>

        {/* Right Boundary Schedule & Multi-Unit Area Panel */}
        {isRightScheduleOpen && (
          <div className="max-md:absolute max-md:top-0 max-md:bottom-0 max-md:right-0 max-md:z-30 max-md:shadow-2xl z-20 h-full flex shrink-0 animate-in fade-in slide-in-from-right-4 duration-150">
            <CadRightSchedule
              project={project}
              activeSheet={activeSheet}
              onUpdateSheet={(sheet) => setProject((p) => ({ ...p, sheets: [sheet] }))}
              isOpen={isRightScheduleOpen}
              onToggleOpen={() => setIsRightScheduleOpen(!isRightScheduleOpen)}
              onOpenInstantSitePlan={() => onOpenInstantSitePlan()}
            />
          </div>
        )}

        {/* Movable & Resizable Terminal */}
        <CadTerminal
          logs={terminalLogs}
          isOpen={isTerminalOpen}
          onClose={() => setIsTerminalOpen(false)}
          onClearLogs={() => setTerminalLogs([])}
          onExecuteCommand={handleExecuteCommand}
        />
      </div>

      {/* Right-Click Context Menu */}
      <CadContextMenu
        contextMenu={contextMenu}
        onClose={() => setContextMenu((prev) => ({ ...prev, isOpen: false }))}
        beacons={project.beacons}
        lines={project.lines}
        parcels={project.parcels}
        annotations={project.annotations}
        onEditText={(id) => setEditingAnnotationId(id)}
        onOpenProperties={(type, id) => {
          setSelectedElementType(type);
          setSelectedElementId(id);
          setActiveSideTab('properties');
          setIsLeftPanelOpen(true);
        }}
        onStartMove={(type, id) => {
          setSelectedElementType(type);
          setSelectedElementId(id);
          setActiveTool('move');
        }}
        onStartCopy={(type, id) => {
          setSelectedElementType(type);
          setSelectedElementId(id);
          setActiveTool('copy');
        }}
        onStartRotate={(type, id) => {
          setSelectedElementType(type);
          setSelectedElementId(id);
          setActiveTool('rotate');
        }}
        onStartTrim={(lineId) => {
          setSelectedElementType('line');
          setSelectedElementId(lineId);
          setActiveTool('trim');
        }}
        onStartExtend={(lineId) => {
          setSelectedElementType('line');
          setSelectedElementId(lineId);
          setActiveTool('extend');
        }}
        onStartOffset={(id, isParcel) => {
          if (isParcel) {
            setActiveSideTab('cogo');
            setIsLeftPanelOpen(true);
          } else {
            handleOffsetLine(id, 50, 'left');
          }
        }}
        onStartSplit={(lineId) => {
          setSelectedElementType('line');
          setSelectedElementId(lineId);
          setActiveTool('split');
        }}
        onStartJoin={(lineId) => {
          setSelectedElementType('line');
          setSelectedElementId(lineId);
          setActiveTool('join');
        }}
        onDeleteElement={(type, id) => {
          if (type === 'beacon') {
            handleDeleteBeacon(id);
          } else if (type === 'line') {
            handleDeleteLine(id);
          } else if (type === 'parcel') {
            handleDeleteParcel(id);
          } else if (type === 'annotation') {
            handleDeleteAnnotation(id);
          }
        }}
        onAddBeaconAt={handleAddBeaconOnCanvas}
        onStartFourCorner={() => setActiveTool('four_corner')}
        onStartRadiationFrom={(beaconId) => {
          setSelectedElementType('beacon');
          setSelectedElementId(beaconId);
          setActiveSideTab('cogo');
          setIsLeftPanelOpen(true);
        }}
        onStartInverseFrom={(beaconId) => {
          setSelectedElementType('beacon');
          setSelectedElementId(beaconId);
          setActiveSideTab('cogo');
          setIsLeftPanelOpen(true);
        }}
        onZoomToExtents={() => handleFitExtents()}
      />

      {/* Edit CAD Text Entity Modal Dialog */}
      {(() => {
        if (!editingAnnotationId) return null;
        const targetAnn = project.annotations?.find((a) => a.id === editingAnnotationId);
        if (!targetAnn) return null;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
            <div className="bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
              {/* Header */}
              <div className="px-5 py-3.5 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
                    <Type className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">Edit CAD Text Entity</h3>
                    <p className="text-[10px] text-slate-400 font-mono">
                      Layer: {targetAnn.layer || 'TEXT'} | ID: {targetAnn.id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAnnotationId(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">Text Content</label>
                  <textarea
                    autoFocus
                    rows={4}
                    value={targetAnn.text}
                    onChange={(e) => handleUpdateAnnotation({ ...targetAnn, text: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500 leading-relaxed resize-none"
                    placeholder="Enter text notes, surveyor labels, road names..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Font Size (px)</label>
                    <input
                      type="number"
                      min="6"
                      max="100"
                      value={targetAnn.fontSizePx || 12}
                      onChange={(e) =>
                        handleUpdateAnnotation({ ...targetAnn, fontSizePx: parseInt(e.target.value, 10) || 12 })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Rotation (° CCW)</label>
                    <input
                      type="number"
                      value={targetAnn.rotationDeg || 0}
                      onChange={(e) =>
                        handleUpdateAnnotation({ ...targetAnn, rotationDeg: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Color</label>
                  <div className="flex items-center gap-2">
                    {['#f8fafc', '#cbd5e1', '#38bdf8', '#eab308', '#22c55e', '#ec4899', '#c084fc', '#ef4444'].map(
                      (c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleUpdateAnnotation({ ...targetAnn, color: c })}
                          style={{ backgroundColor: c }}
                          className={`w-6 h-6 rounded-full border-2 transition-transform ${
                            targetAnn.color === c ? 'border-white scale-110 shadow-lg' : 'border-slate-700 hover:scale-105'
                          }`}
                        />
                      )
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-5 py-3 bg-slate-950/70 border-t border-slate-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleDeleteAnnotation(targetAnn.id)}
                  className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Text</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedElementType('annotation');
                      setSelectedElementId(targetAnn.id);
                      setActiveSideTab('properties');
                      setIsLeftPanelOpen(true);
                      setEditingAnnotationId(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Properties Panel
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingAnnotationId(null)}
                    className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
