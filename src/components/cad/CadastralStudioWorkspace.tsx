import React, { useState, useRef, useEffect } from 'react';
import {
  CadProject,
  CadBeacon,
  CadLine,
  CadParcel,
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
import { exportProjectToDXF, parseDXFFile } from '../../utils/dxfCad';
import { calculateParcelArea } from '../../utils/cadastralPlan';
import { getAreaMultiUnits } from '../../utils/cogoTraverse';
import { MapPoint, MapLine } from '../../types';

interface CadastralStudioWorkspaceProps {
  initialPoints?: MapPoint[];
  initialLines?: MapLine[];
  onOpenInstantSitePlan: (box?: { eastingMin: number; eastingMax: number; northingMin: number; northingMax: number }) => void;
  onCloseStudio?: () => void;
}

const DEFAULT_SHEET: CadLayoutSheet = {
  id: 'sheet_1',
  name: 'Standard Cadastral Sheet 1',
  paperSize: 'A4_portrait',
  widthMm: 210,
  heightMm: 297,
  scaleRatio: 2500,
  scaleText: 'Scale 1 : 2500',
  centerEasting: 1311500,
  centerNorthing: 390500,
  gridInterval: 1000,
  title: 'PLAN OF LAND',
  clientNames: 'WILLIAM APPIAGYEI AND HANNAH ASIEDUAA BOATENG',
  locality: 'NEW NINGO',
  district: 'Ni.P.D.A.',
  region: 'GREATER ACCRA',
  regionalSurveyorCode: 'GAR',
  surveyorName: 'DANIEL ODOTEI BROWN',
  surveyorLicenseNo: 'No. 334',
  surveyDate: new Date().toLocaleDateString('en-GB'),
  legendDescription: 'Shewn Edged Pink',
  referenceMeridian: 'Meridian 1° West.\nNational Grid.',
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
}) => {
  // Initialize sample beacons from existing dataset or Ghana Grid default sample
  const createInitialBeacons = (): CadBeacon[] => {
    if (initialPoints.length > 0) {
      return initialPoints.map((pt, idx) => ({
        id: pt.id || `pt_${idx}`,
        name: pt.name || `BP ${idx + 1}`,
        eastingFt: pt.eastingFt || 1311436.47 + idx * 150,
        northingFt: pt.northingFt || 390532.20 + (idx % 2 === 0 ? 100 : -100),
        elevationM: 85.0,
        beaconType: 'concrete_pillar',
        lat: pt.lat,
        lon: pt.lon,
      }));
    }

    return [
      { id: 'b1', name: 'SGGA.C3335/26/1', eastingFt: 1311436.47, northingFt: 390532.20, elevationM: 82.5, beaconType: 'concrete_pillar' },
      { id: 'b2', name: 'SGGA.C3335/26/2', eastingFt: 1311612.30, northingFt: 390580.45, elevationM: 84.0, beaconType: 'concrete_pillar' },
      { id: 'b3', name: 'SGGA.C3335/26/3', eastingFt: 1311645.10, northingFt: 390460.15, elevationM: 83.2, beaconType: 'concrete_pillar' },
      { id: 'b4', name: 'SGGA.C3335/26/4', eastingFt: 1311480.20, northingFt: 390410.90, elevationM: 81.8, beaconType: 'concrete_pillar' },
    ];
  };

  const initialBeacons = createInitialBeacons();
  const initialArea = calculateParcelArea(initialBeacons);

  const [project, setProject] = useState<CadProject>({
    id: 'proj_cad_1',
    name: 'Survey Cadastral Project',
    client: 'WILLIAM APPIAGYEI AND HANNAH ASIEDUAA BOATENG',
    locality: 'NEW NINGO',
    district: 'Ni.P.D.A.',
    region: 'GREATER ACCRA',
    createdDate: new Date().toISOString(),
    updatedDate: new Date().toISOString(),
    crs: 'EPSG:2136 (Ghana Grid)',
    unit: 'feet',
    beacons: initialBeacons,
    lines: [],
    parcels: [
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
    ],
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

  // UI Interactive States
  const [activeTool, setActiveTool] = useState<CadToolType>('select');
  const [snapMode, setSnapMode] = useState<SnapMode>('grid');
  const [activeSideTab, setActiveSideTab] = useState<
    'project' | 'cogo' | 'styles' | 'subdivision' | 'elevation' | 'properties'
  >('project');
  const [isRightScheduleOpen, setIsRightScheduleOpen] = useState(true);
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);

  // Selection state
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [selectedElementType, setSelectedElementType] = useState<
    'beacon' | 'line' | 'parcel' | 'annotation' | 'sheet' | null
  >(null);

  // Canvas zoom & pan
  const [zoom, setZoom] = useState(1.2);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [cursorPos, setCursorPos] = useState<{ eastingFt: number; northingFt: number } | null>(null);

  // Terminal logs
  const [terminalLogs, setTerminalLogs] = useState<TerminalLogEntry[]>([
    {
      id: '1',
      timestamp: new Date().toLocaleTimeString(),
      type: 'info',
      message: 'Cadastral Plan Studio v3.0.0 CAD Surveying Environment Initialized (EPSG:2136 Ghana Grid).',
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

    setProject((prev) => {
      const updatedBeacons = [...prev.beacons, newBeacon];
      // Auto-update first parcel if active
      let updatedParcels = prev.parcels;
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

      return {
        ...prev,
        beacons: updatedBeacons,
        parcels: updatedParcels,
        nextBeaconNumber: nextNum + 1,
      };
    });

    addLog('success', `Placed survey beacon: ${name} at Easting ${eastingFt.toFixed(2)} ft, Northing ${northingFt.toFixed(2)} ft`);
  };

  // Update Beacon Position
  const handleUpdateBeaconPos = (id: string, eastingFt: number, northingFt: number) => {
    setProject((prev) => {
      const updatedBeacons = prev.beacons.map((b) => (b.id === id ? { ...b, eastingFt, northingFt } : b));
      let updatedParcels = prev.parcels;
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
      return {
        ...prev,
        beacons: updatedBeacons,
        parcels: updatedParcels,
      };
    });
  };

  // Add line between 2 beacons
  const handleAddLineFromTo = (fromId: string, toId: string) => {
    const b1 = project.beacons.find((b) => b.id === fromId);
    const b2 = project.beacons.find((b) => b.id === toId);
    if (!b1 || !b2) return;

    const dist = Math.sqrt(Math.pow(b2.eastingFt - b1.eastingFt, 2) + Math.pow(b2.northingFt - b1.northingFt, 2));

    const newLine: CadLine = {
      id: `line_${Date.now()}`,
      fromBeaconId: fromId,
      toBeaconId: toId,
      startEasting: b1.eastingFt,
      startNorthing: b1.northingFt,
      endEasting: b2.eastingFt,
      endNorthing: b2.northingFt,
      distanceFt: Math.round(dist * 100) / 100,
      lineType: 'boundary',
    };

    setProject((prev) => ({
      ...prev,
      lines: [...prev.lines, newLine],
    }));

    addLog('cogo', `Connected line: ${b1.name} → ${b2.name} (Length: ${dist.toFixed(2)} ft)`);
  };

  // Add Manual Beacon
  const handleAddBeaconManual = (beacon: CadBeacon) => {
    setProject((prev) => {
      const updatedBeacons = [...prev.beacons, beacon];
      let updatedParcels = prev.parcels;
      if (updatedBeacons.length >= 3) {
        const area = calculateParcelArea(updatedBeacons);
        if (updatedParcels.length === 0) {
          updatedParcels = [
            {
              id: 'parcel_1',
              name: 'PARCEL 1',
              beaconIds: updatedBeacons.map((b) => b.id),
              color: '#ec4899',
              fillColor: 'rgba(236, 72, 153, 0.15)',
              areaSqFt: area.sqFt,
              areaAcres: area.acres,
              areaHectares: area.hectares,
              areaPerches: area.acres * 160,
              areaSqM: area.sqMeters,
            },
          ];
        } else {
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
      }
      return {
        ...prev,
        beacons: updatedBeacons,
        parcels: updatedParcels,
        nextBeaconNumber: prev.nextBeaconNumber + 1,
      };
    });
  };

  // Form parcel from beacons
  const handleAddParcelFromBeacons = (name: string, beaconIds: string[]) => {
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

    setProject((prev) => ({
      ...prev,
      parcels: [...prev.parcels, newParcel],
    }));

    addLog('success', `Created Cadastral Parcel: ${name} (${area.acres} Acres / ${area.hectares} Ha)`);
  };

  // Delete Beacon
  const handleDeleteBeacon = (id: string) => {
    setProject((prev) => ({
      ...prev,
      beacons: prev.beacons.filter((b) => b.id !== id),
      parcels: prev.parcels.map((p) => ({
        ...p,
        beaconIds: p.beaconIds.filter((bId) => bId !== id),
      })),
    }));
    addLog('info', `Deleted beacon ${id}`);
  };

  // Apply Subdivisions
  const handleApplySubdivision = (
    lots: { lotNumber: number; beacons: { name: string; eastingFt: number; northingFt: number }[]; areaAcres: number }[]
  ) => {
    // Add new beacons and lines for each lot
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

    setProject((prev) => ({
      ...prev,
      beacons: [...prev.beacons, ...newBeacons],
      parcels: [...prev.parcels, ...newParcels],
    }));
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

  // DXF Import handler
  const handleDXFFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      const parsed = parseDXFFile(content);

      const importedBeacons: CadBeacon[] = (parsed.beacons || []).map((b, idx) => ({
        id: b.id || `dxf_b_${idx}`,
        name: b.name || `P${idx + 1}`,
        eastingFt: b.eastingFt || 1311500,
        northingFt: b.northingFt || 390500,
        elevationM: b.elevationM || 0,
        beaconType: 'concrete_pillar',
      }));

      const importedLines: CadLine[] = (parsed.lines || []).map((l, idx) => ({
        id: l.id || `dxf_l_${idx}`,
        startEasting: l.startEasting || 0,
        startNorthing: l.startNorthing || 0,
        endEasting: l.endEasting || 0,
        endNorthing: l.endNorthing || 0,
        distanceFt: l.distanceFt || 0,
        lineType: 'boundary',
      }));

      setProject((prev) => ({
        ...prev,
        beacons: [...prev.beacons, ...importedBeacons],
        lines: [...prev.lines, ...importedLines],
      }));

      addLog(
        'success',
        `Imported DXF file: ${importedBeacons.length} points and ${importedLines.length} line entities loaded.`
      );
    };
    reader.readAsText(file);
  };

  // Execute terminal CAD command
  const handleExecuteCommand = (cmd: string) => {
    const clean = cmd.trim().toUpperCase();
    addLog('cmd', `CAD> ${cmd}`);

    if (clean === 'HELP') {
      addLog('info', 'Commands: TRAV, INV, BOWDITCH, AREA, OFFSET, SPLIT, DXF, ELEV, CLEAR, RESET');
    } else if (clean === 'AREA') {
      const area = calculateParcelArea(project.beacons);
      addLog('cogo', `Parcel Area: ${area.acres} Acres (${area.hectares} Ha / ${area.sqFt.toLocaleString()} sq ft)`);
    } else if (clean === 'DXF') {
      handleExportDXF();
    } else if (clean === 'CLEAR') {
      setTerminalLogs([]);
    } else if (clean === 'RESET') {
      setZoom(1.2);
      setPanOffset({ x: 0, y: 0 });
      addLog('info', 'Canvas view reset to default center (1:1).');
    } else {
      addLog('info', `Executed: ${clean}. Open side panel for interactive adjustments.`);
    }
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-slate-950 text-slate-100 font-sans select-none relative">
      {/* Hidden File Inputs */}
      <input
        ref={dxfInputRef}
        type="file"
        accept=".dxf"
        className="hidden"
        onChange={handleDXFFileChange}
      />

      {/* Top CAD Navigation & Menu Bar */}
      <CadTopMenu
        projectName={project.name}
        onUpdateProjectName={(name) => setProject((p) => ({ ...p, name }))}
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        snapMode={snapMode}
        onSelectSnapMode={setSnapMode}
        onNewProject={() => {
          setProject((p) => ({
            ...p,
            beacons: [],
            lines: [],
            parcels: [],
            nextBeaconNumber: 1,
          }));
          addLog('warn', 'Canvas cleared for new survey project.');
        }}
        onImportCSV={() => csvInputRef.current?.click()}
        onImportDXF={() => dxfInputRef.current?.click()}
        onExportDXF={handleExportDXF}
        onExportPDF={() => onOpenInstantSitePlan()}
        onOpenInstantSitePlan={() => onOpenInstantSitePlan()}
        onClearCanvas={() => {
          setProject((p) => ({ ...p, beacons: [], lines: [], parcels: [] }));
          addLog('warn', 'Cleared all beacons and parcels.');
        }}
        onSelectTab={setActiveSideTab}
        activeSideTab={activeSideTab}
        isTerminalOpen={isTerminalOpen}
        onToggleTerminal={() => setIsTerminalOpen(!isTerminalOpen)}
        paperSize={activeSheet?.paperSize || 'A4_portrait'}
        onSelectPaperSize={(size) => {
          if (activeSheet) {
            const width = size.includes('A3') ? (size.includes('landscape') ? 420 : 297) : size.includes('landscape') ? 297 : 210;
            const height = size.includes('A3') ? (size.includes('landscape') ? 297 : 420) : size.includes('landscape') ? 210 : 297;
            const updated = { ...activeSheet, paperSize: size, widthMm: width, heightMm: height };
            setProject((p) => ({ ...p, sheets: [updated] }));
            addLog('info', `Switched layout sheet to ${size.toUpperCase()}`);
          }
        }}
        scaleRatio={activeSheet?.scaleRatio || 2500}
        onSelectScaleRatio={(ratio) => {
          if (activeSheet) {
            const updated = { ...activeSheet, scaleRatio: ratio, scaleText: `Scale 1 : ${ratio}` };
            setProject((p) => ({ ...p, sheets: [updated] }));
            addLog('info', `Updated cadastral scale to 1:${ratio}`);
          }
        }}
      />

      {/* Main Studio Body Workspace */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Left Interactive Tool & COGO Sidebar */}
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
          onAddBeaconManual={handleAddBeaconManual}
          onUpdateBeacon={(beacon) =>
            setProject((p) => ({
              ...p,
              beacons: p.beacons.map((b) => (b.id === beacon.id ? beacon : b)),
            }))
          }
          onDeleteBeacon={handleDeleteBeacon}
          onAddParcelFromBeacons={handleAddParcelFromBeacons}
          onAddLineManual={(line) => setProject((p) => ({ ...p, lines: [...p.lines, line] }))}
          onDeleteLine={(id) => setProject((p) => ({ ...p, lines: p.lines.filter((l) => l.id !== id) }))}
          onDeleteParcel={(id) => setProject((p) => ({ ...p, parcels: p.parcels.filter((pc) => pc.id !== id) }))}
          onApplySubdivision={handleApplySubdivision}
          onLogTerminal={addLog}
          autoPrefix={project.autoBeaconPrefix}
          onUpdateAutoPrefix={(prefix) => setProject((p) => ({ ...p, autoBeaconPrefix: prefix }))}
        />

        {/* Central High-Precision Vector CAD Canvas */}
        <div className="flex-1 h-full min-h-0 relative overflow-hidden">
          <CadCanvas
            project={project}
            activeTool={activeTool}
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
            showDimensions={true}
            showBeaconLabels={true}
            activeSheet={activeSheet}
          />
        </div>

        {/* Right Boundary Schedule & Multi-Unit Area Panel */}
        <CadRightSchedule
          project={project}
          activeSheet={activeSheet}
          onUpdateSheet={(sheet) => setProject((p) => ({ ...p, sheets: [sheet] }))}
          isOpen={isRightScheduleOpen}
          onToggleOpen={() => setIsRightScheduleOpen(!isRightScheduleOpen)}
          onOpenInstantSitePlan={() => onOpenInstantSitePlan()}
        />

        {/* Bottom Dockable Survey Console / Terminal */}
        <CadTerminal
          logs={terminalLogs}
          isOpen={isTerminalOpen}
          onClose={() => setIsTerminalOpen(false)}
          onClearLogs={() => setTerminalLogs([])}
          onExecuteCommand={handleExecuteCommand}
        />
      </div>
    </div>
  );
};
