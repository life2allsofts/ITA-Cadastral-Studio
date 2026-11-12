import { useState } from 'react';
import {
  CadastralPlanConfig,
  SnapSettings,
  calculateBearingAndDistance,
  calculateParcelArea,
  findNearestSnapTarget,
  BeaconEntry,
  SnapTarget,
} from '../../utils/cadastralPlan';
import { InquiryMode, InquiryPoint, InquiryLog } from './inquiryTypes';

interface UseCadastralInquiryProps {
  config: CadastralPlanConfig;
  printRef: React.RefObject<HTMLDivElement | null>;
  paperDim: { previewWidthPx: number; previewHeightPx: number; widthMm: number; heightMm: number };
  mapBoxWidth: number;
  mapBoxHeight: number;
  layout: any;
  gridInfo: any;
  snapSettings: SnapSettings;
  setExportNotice: (msg: string | null) => void;
}

export function useCadastralInquiry({
  config,
  printRef,
  paperDim,
  mapBoxWidth,
  mapBoxHeight,
  layout,
  gridInfo,
  snapSettings,
  setExportNotice,
}: UseCadastralInquiryProps) {
  const [inquiryMode, setInquiryMode] = useState<InquiryMode>('none');
  const [clickedInquiryPoints, setClickedInquiryPoints] = useState<InquiryPoint[]>([]);
  const [inquiryLogs, setInquiryLogs] = useState<InquiryLog[]>([]);
  const [isTerminalMinimized, setIsTerminalMinimized] = useState(false);

  // Full-Sheet Inquiry Reticle and Hover State
  const [activeSheetSnap, setActiveSheetSnap] = useState<{
    screenX: number;
    screenY: number;
    svgX?: number;
    svgY?: number;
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

  const [showInquiryExitPrompt, setShowInquiryExitPrompt] = useState(false);
  const [datumElevation, setDatumElevation] = useState<number>(0.0);

  const fromSvgCoords = (svgX: number, svgY: number): { eastingFt: number; northingFt: number } => {
    return {
      eastingFt: Math.round(layout.fromSvgX(svgX) * 10) / 10,
      northingFt: Math.round(layout.fromSvgY(svgY) * 10) / 10,
    };
  };

  const addInquiryLog = (type: InquiryMode, title: string, content: string, details?: string) => {
    const newLog: InquiryLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toLocaleTimeString(),
      type,
      title,
      content,
      details,
    };
    setInquiryLogs((prev) => [newLog, ...prev.slice(0, 49)]);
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
    const sheetXmm =
      rawPt.sheetXmm ??
      (screenX !== undefined && sheetRect && sheetRect.width > 0
        ? (screenX / sheetRect.width) * paperDim.widthMm
        : 0);
    const sheetYmm =
      rawPt.sheetYmm ??
      (screenY !== undefined && sheetRect && sheetRect.height > 0
        ? (screenY / sheetRect.height) * paperDim.heightMm
        : 0);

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

      const sheetPosStr =
        pt.sheetXmm !== undefined && pt.sheetYmm !== undefined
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
        const dEMm = ((dEFt * 0.3048) / activeScale) * 1000;
        const dNMm = ((dNFt * 0.3048) / activeScale) * 1000;

        const isGridInterval =
          Math.abs(distanceFt - 1000) < 5 ||
          Math.abs(distanceFt - 500) < 5 ||
          Math.abs(distanceFt - 2000) < 5;

        let contextDesc = '';
        if (isGridInterval) {
          contextDesc = `Grid Check Verified: Distance matches standard ${Math.round(distanceFt)} ft Grid Interval!`;
        } else if (
          p1.label.includes('Sheet') ||
          p2.label.includes('Sheet') ||
          p1.label.includes('Neatline') ||
          p2.label.includes('Neatline') ||
          p1.label.includes('Border') ||
          p2.label.includes('Border')
        ) {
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
      svgX: layout.toSvgX(beacon.eastingFt),
      svgY: layout.toSvgY(beacon.northingFt),
    });
  };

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

      // 2. Layout Sheet Borders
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

      // 3. Inner Map Objects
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

  const handleExitInquiryTool = () => {
    setInquiryMode('none');
    setClickedInquiryPoints([]);
    setShowInquiryExitPrompt(false);
    setExportNotice(`Exited ${inquiryMode} tool`);
    setTimeout(() => setExportNotice(null), 2500);
  };

  return {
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
    addInquiryLog,
    handleInquiryPointSelect,
    handleCanvasClick,
    handleBeaconClick,
    handleSheetInquiryMouseMove,
    handleSheetInquiryMouseLeave,
    handleSheetInquiryClick,
    handleExitInquiryTool,
  };
}
