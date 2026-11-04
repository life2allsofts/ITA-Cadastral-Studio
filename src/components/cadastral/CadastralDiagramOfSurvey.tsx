import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import {
  CadastralPlanConfig,
  computeDiagramOfSurveyLayout,
  getPaperScaleRatio,
  computeAllRoadGeometries,
} from '../../utils/cadastralPlan';
import { Move, RotateCcw } from 'lucide-react';

interface CadastralDiagramOfSurveyProps {
  config: CadastralPlanConfig;
  widthPx: number;
  heightPx: number;
  onUpdateConfig?: (updates: Partial<CadastralPlanConfig>) => void;
  showEditHints?: boolean;
  className?: string;
  isStandalone?: boolean;
}

type DiagramDragTarget =
  | { type: 'control' }
  | { type: 'closure' }
  | { type: 'plot' }
  | { type: 'controlLabel' }
  | { type: 'closureLabel' }
  | { type: 'cornerLabel'; beaconId: string };

export const CadastralDiagramOfSurvey: React.FC<CadastralDiagramOfSurveyProps> = ({
  config,
  widthPx,
  heightPx,
  onUpdateConfig,
  showEditHints = false,
  className = '',
  isStandalone = false,
}) => {
  const sf = getPaperScaleRatio(config.paperSize || 'A4');
  const svgRef = useRef<SVGSVGElement | null>(null);

  // ─────────────────────────────────────────────────────────────────────────────
  // Interactive Dragging State (Control Station, Closure Station, Plot, Labels)
  // ─────────────────────────────────────────────────────────────────────────────
  const [draggingTarget, setDraggingTarget] = useState<DiagramDragTarget | null>(null);
  const dragStartRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const initialOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleStartDrag = useCallback(
    (target: DiagramDragTarget, e: React.MouseEvent | React.TouchEvent) => {
      if (!onUpdateConfig) return;
      e.stopPropagation();
      e.preventDefault();

      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

      dragStartRef.current = { clientX, clientY };
      setDraggingTarget(target);

      if (target.type === 'control') {
        initialOffsetRef.current = {
          x: config.diagramControlOffsetX || 0,
          y: config.diagramControlOffsetY || 0,
        };
      } else if (target.type === 'closure') {
        initialOffsetRef.current = {
          x: config.diagramClosureOffsetX || 0,
          y: config.diagramClosureOffsetY || 0,
        };
      } else if (target.type === 'plot') {
        initialOffsetRef.current = {
          x: config.diagramPlotOffsetX || 0,
          y: config.diagramPlotOffsetY || 0,
        };
      } else if (target.type === 'controlLabel') {
        initialOffsetRef.current = {
          x: config.diagramControlLabelOffsetX || 0,
          y: config.diagramControlLabelOffsetY || 0,
        };
      } else if (target.type === 'closureLabel') {
        initialOffsetRef.current = {
          x: config.diagramClosureLabelOffsetX || 0,
          y: config.diagramClosureLabelOffsetY || 0,
        };
      } else if (target.type === 'cornerLabel') {
        initialOffsetRef.current = {
          x: config.diagramCornerLabelOffsets?.[target.beaconId]?.x || 0,
          y: config.diagramCornerLabelOffsets?.[target.beaconId]?.y || 0,
        };
      }
    },
    [config, onUpdateConfig]
  );

  useEffect(() => {
    if (!draggingTarget || !onUpdateConfig) return;

    const handlePointerMove = (e: MouseEvent | TouchEvent) => {
      if (!dragStartRef.current) return;
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : (e as MouseEvent).clientY;

      const rect = svgRef.current?.getBoundingClientRect();
      const scaleX = rect && rect.width > 0 ? widthPx / rect.width : 1;
      const scaleY = rect && rect.height > 0 ? heightPx / rect.height : 1;

      const dx = (clientX - dragStartRef.current.clientX) * scaleX;
      const dy = (clientY - dragStartRef.current.clientY) * scaleY;

      if (draggingTarget.type === 'control') {
        onUpdateConfig({
          diagramControlOffsetX: Math.round(initialOffsetRef.current.x + dx),
          diagramControlOffsetY: Math.round(initialOffsetRef.current.y + dy),
        });
      } else if (draggingTarget.type === 'closure') {
        onUpdateConfig({
          diagramClosureOffsetX: Math.round(initialOffsetRef.current.x + dx),
          diagramClosureOffsetY: Math.round(initialOffsetRef.current.y + dy),
        });
      } else if (draggingTarget.type === 'plot') {
        onUpdateConfig({
          diagramPlotOffsetX: Math.round(initialOffsetRef.current.x + dx),
          diagramPlotOffsetY: Math.round(initialOffsetRef.current.y + dy),
        });
      } else if (draggingTarget.type === 'controlLabel') {
        onUpdateConfig({
          diagramControlLabelOffsetX: Math.round(initialOffsetRef.current.x + dx),
          diagramControlLabelOffsetY: Math.round(initialOffsetRef.current.y + dy),
        });
      } else if (draggingTarget.type === 'closureLabel') {
        onUpdateConfig({
          diagramClosureLabelOffsetX: Math.round(initialOffsetRef.current.x + dx),
          diagramClosureLabelOffsetY: Math.round(initialOffsetRef.current.y + dy),
        });
      } else if (draggingTarget.type === 'cornerLabel') {
        onUpdateConfig({
          diagramCornerLabelOffsets: {
            ...(config.diagramCornerLabelOffsets || {}),
            [draggingTarget.beaconId]: {
              x: Math.round(initialOffsetRef.current.x + dx),
              y: Math.round(initialOffsetRef.current.y + dy),
            },
          },
        });
      }
    };

    const handlePointerUp = () => {
      setDraggingTarget(null);
      dragStartRef.current = null;
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchmove', handlePointerMove, { passive: false });
    window.addEventListener('touchend', handlePointerUp);

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
    };
  }, [draggingTarget, onUpdateConfig, widthPx, heightPx, config.diagramCornerLabelOffsets]);

  const handleResetPositions = () => {
    if (!onUpdateConfig) return;
    onUpdateConfig({
      diagramControlOffsetX: 0,
      diagramControlOffsetY: 0,
      diagramClosureOffsetX: 0,
      diagramClosureOffsetY: 0,
      diagramPlotOffsetX: 0,
      diagramPlotOffsetY: 0,
      diagramControlLabelOffsetX: 0,
      diagramControlLabelOffsetY: 0,
      diagramClosureLabelOffsetX: 0,
      diagramClosureLabelOffsetY: 0,
      diagramCornerLabelOffsets: {},
    });
  };

  const hasCustomOffsets =
    (config.diagramControlOffsetX && config.diagramControlOffsetX !== 0) ||
    (config.diagramControlOffsetY && config.diagramControlOffsetY !== 0) ||
    (config.diagramClosureOffsetX && config.diagramClosureOffsetX !== 0) ||
    (config.diagramClosureOffsetY && config.diagramClosureOffsetY !== 0) ||
    (config.diagramPlotOffsetX && config.diagramPlotOffsetX !== 0) ||
    (config.diagramPlotOffsetY && config.diagramPlotOffsetY !== 0) ||
    (config.diagramControlLabelOffsetX && config.diagramControlLabelOffsetX !== 0) ||
    (config.diagramControlLabelOffsetY && config.diagramControlLabelOffsetY !== 0) ||
    (config.diagramClosureLabelOffsetX && config.diagramClosureLabelOffsetX !== 0) ||
    (config.diagramClosureLabelOffsetY && config.diagramClosureLabelOffsetY !== 0) ||
    (config.diagramCornerLabelOffsets && Object.keys(config.diagramCornerLabelOffsets).length > 0);

  // ─────────────────────────────────────────────────────────────────────────────
  // Compute Layout Geometry
  // ─────────────────────────────────────────────────────────────────────────────
  const layout = useMemo(() => {
    if (!config.controlPoint) return null;
    return computeDiagramOfSurveyLayout({
      controlPoint: config.controlPoint,
      closurePoint: config.closurePoint,
      beacons: config.beacons,
      width: widthPx,
      height: heightPx,
      scaleMultiplier: config.diagramScaleMultiplier || 1.0,
      plotOffsetX: config.diagramPlotOffsetX || 0,
      plotOffsetY: config.diagramPlotOffsetY || 0,
      controlOffsetX: config.diagramControlOffsetX || 0,
      controlOffsetY: config.diagramControlOffsetY || 0,
      closureOffsetX: config.diagramClosureOffsetX || 0,
      closureOffsetY: config.diagramClosureOffsetY || 0,
      controlLabelOffsetX: config.diagramControlLabelOffsetX || 0,
      controlLabelOffsetY: config.diagramControlLabelOffsetY || 0,
      closureLabelOffsetX: config.diagramClosureLabelOffsetX || 0,
      closureLabelOffsetY: config.diagramClosureLabelOffsetY || 0,
      cornerLabelOffsets: config.diagramCornerLabelOffsets,
    });
  }, [
    config.controlPoint,
    config.closurePoint,
    config.beacons,
    widthPx,
    heightPx,
    config.diagramScaleMultiplier,
    config.diagramPlotOffsetX,
    config.diagramPlotOffsetY,
    config.diagramControlOffsetX,
    config.diagramControlOffsetY,
    config.diagramClosureOffsetX,
    config.diagramClosureOffsetY,
    config.diagramControlLabelOffsetX,
    config.diagramControlLabelOffsetY,
    config.diagramClosureLabelOffsetX,
    config.diagramClosureLabelOffsetY,
    config.diagramCornerLabelOffsets,
  ]);

  // ─────────────────────────────────────────────────────────────────────────────
  // Compute road reservation geometries for Diagram of Survey.
  // MUST live above the early return so the hook call order stays stable across
  // renders. Otherwise React throws "Rendered more hooks than during the
  // previous render" the moment a control point is added.
  // ─────────────────────────────────────────────────────────────────────────────
  const computedRoads = useMemo(() => {
    if (!config.roads || config.roads.length === 0 || !layout?.worldToPlotSvg) return [];
    return computeAllRoadGeometries(config.roads, config.beacons);
  }, [config.roads, config.beacons, layout?.worldToPlotSvg]);

  // ─────────────────────────────────────────────────────────────────────────────
  // Empty state (no control point yet)
  // ─────────────────────────────────────────────────────────────────────────────
  if (!config.controlPoint || !layout) {
    const handleAddDefaultControl = () => {
      if (!onUpdateConfig || config.beacons.length === 0) return;
      const sumE = config.beacons.reduce((acc, b) => acc + b.eastingFt, 0);
      const sumN = config.beacons.reduce((acc, b) => acc + b.northingFt, 0);
      const centE = sumE / config.beacons.length;
      const centN = sumN / config.beacons.length;
      onUpdateConfig({
        controlPoint: {
          name: 'SGC.101/26/1',
          eastingFt: Math.round((centE - 950) * 100) / 100,
          northingFt: Math.round((centN - 950) * 100) / 100,
          role: 'control',
        },
        closurePoint: {
          name: 'SGC.101/26/2',
          eastingFt: Math.round((centE - 950) * 100) / 100,
          northingFt: Math.round((centN - 1650) * 100) / 100,
          role: 'closure',
        },
        showDiagramOfSurvey: true,
      });
    };

    return (
      <div
        style={{ width: `${widthPx}px`, height: `${heightPx}px` }}
        className={`bg-white text-black font-serif border border-neutral-300 box-border flex flex-col items-center justify-center p-8 text-center ${className}`}
      >
        <div className="max-w-md p-6 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center mx-auto text-lg font-bold">
            📐
          </div>
          <h3 className="font-bold text-base font-serif uppercase tracking-wider">
            Diagram of Survey (Not Drawn to Scale)
          </h3>
          <p className="text-xs text-amber-800 leading-relaxed">
            In traditional land surveying, a Diagram of Survey displays the survey control base stations with radiation rays and road features from which the site plan was drafted.
          </p>
          {onUpdateConfig && config.beacons.length > 0 && (
            <button
              type="button"
              onClick={handleAddDefaultControl}
              className="mt-3 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold font-sans shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center gap-2 mx-auto"
            >
              <span>Establish Field Control Station (SGC.101/26/1)</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const { controlPoint, closurePoint, plotCorners, plotPolygonPath, rays, closureRay, worldToPlotSvg } = layout;

  return (
    <div
      style={{
        width: `${widthPx}px`,
        height: `${heightPx}px`,
        padding: `${Math.round(24 * sf)}px`,
      }}
      className={`cadastral-diagram-sheet bg-white text-black font-serif box-border select-none relative flex flex-col justify-between print:w-full print:h-full print:max-w-full print:max-h-full print:p-0 print:m-0 print:border-none print:shadow-none print:overflow-hidden ${className}`}
    >
      {/* Master 2.5px Neatline Outer Border */}
      <div
        style={{
          borderWidth: `${Math.max(2, Math.round(2.5 * sf))}px`,
        }}
        className="border-black w-full h-full flex flex-col justify-between box-border relative overflow-hidden"
      >
        {/* Top Header: Title "DIAGRAM OF SURVEY" */}
        <div className="pt-6 pb-2 text-center select-none flex-shrink-0 z-10 relative">
          <div className="flex items-center justify-center gap-2">
            <h2
              style={{
                fontSize: `${Math.round(18 * sf)}px`,
                letterSpacing: '0.12em',
              }}
              className="font-serif font-black uppercase text-black"
            >
              DIAGRAM OF SURVEY
            </h2>
            {hasCustomOffsets && onUpdateConfig && (
              <button
                type="button"
                onClick={handleResetPositions}
                title="Reset control point, plot, and label positions to auto-layout"
                className="absolute right-4 top-5 text-[10px] bg-neutral-100 hover:bg-amber-100 text-neutral-700 hover:text-amber-800 border border-neutral-300 rounded px-2 py-1 flex items-center gap-1 font-sans cursor-pointer transition-colors print:hidden"
              >
                <RotateCcw className="w-3 h-3 text-amber-600" />
                <span>Reset Positions</span>
              </button>
            )}
          </div>
          {config.locality && (
            <div
              style={{ fontSize: `${Math.round(9 * sf)}px` }}
              className="text-neutral-600 font-serif uppercase tracking-wider pt-0.5"
            >
              {config.locality} • {config.district}
            </div>
          )}
        </div>

        {/* Central SVG Canvas for Rays, Plot Polygon, and Stations */}
        <div className="relative flex-1 w-full h-full overflow-hidden">
          <svg
            ref={svgRef}
            className="w-full h-full absolute inset-0 select-none"
            viewBox={`0 0 ${widthPx} ${heightPx}`}
            preserveAspectRatio="none"
          >
            {/* 1. Ray from Control Point to Closure Point (with double arrows and bearing/distance) */}
            {closureRay && closurePoint && (() => {
              const rMidX = (closureRay.from.x + closureRay.to.x) / 2;
              const rMidY = (closureRay.from.y + closureRay.to.y) / 2;
              const rdx = closureRay.to.x - closureRay.from.x;
              const rdy = closureRay.to.y - closureRay.from.y;
              let rAngleDeg = (Math.atan2(rdy, rdx) * 180) / Math.PI;
              if (rAngleDeg > 90 || rAngleDeg < -90) rAngleDeg += 180;

              return (
                <g className="closure-ray-group">
                  <line
                    x1={closureRay.from.x}
                    y1={closureRay.from.y}
                    x2={closureRay.to.x}
                    y2={closureRay.to.y}
                    stroke="#000000"
                    strokeWidth={Math.max(1.2, 1.4 * sf)}
                  />
                  {/* Render Double Arrowheads along closure ray */}
                  {closureRay.arrows.map((arr, aIdx) => (
                    <g
                      key={`carr_${aIdx}`}
                      transform={`translate(${arr.x}, ${arr.y}) rotate(${(arr.angleRad * 180) / Math.PI})`}
                    >
                      <polygon points="-8,-4 2,0 -8,4" fill="#000000" />
                      <polygon points="0,-4 10,0 0,4" fill="#000000" />
                    </g>
                  ))}
                  {/* Closure Ray Bearing & Distance Annotation — off by default */}
                  {config.diagramShowRayLabels === true && closureRay.bearingFormatted && (
                    <g transform={`translate(${rMidX}, ${rMidY}) rotate(${rAngleDeg})`}>
                      <text
                        x={0}
                        y={-6 * sf}
                        textAnchor="middle"
                        fill="#000000"
                        style={{
                          fontSize: `${Math.max(7, Math.round(7.5 * sf))}px`,
                          fontFamily: 'serif',
                          fontWeight: 700,
                          letterSpacing: '0.04em',
                        }}
                        stroke="#ffffff"
                        strokeWidth={Math.max(2, 2.5 * sf)}
                        paintOrder="stroke"
                        className="select-none"
                      >
                        {closureRay.bearingFormatted} • {closureRay.distanceFormatted}
                      </text>
                    </g>
                  )}
                </g>
              );
            })()}

            {/* 2. Rays from Control Point to EACH Plot Corner (with single arrow & bearing/distance) */}
            {rays.map((ray, rIdx) => {
              const rMidX = (ray.from.x + ray.to.x) / 2;
              const rMidY = (ray.from.y + ray.to.y) / 2;
              const rdx = ray.to.x - ray.from.x;
              const rdy = ray.to.y - ray.from.y;
              let rAngleDeg = (Math.atan2(rdy, rdx) * 180) / Math.PI;
              if (rAngleDeg > 90 || rAngleDeg < -90) rAngleDeg += 180;

              return (
                <g key={`ray_${rIdx}`} className="plot-ray-group">
                  <line
                    x1={ray.from.x}
                    y1={ray.from.y}
                    x2={ray.to.x}
                    y2={ray.to.y}
                    stroke="#000000"
                    strokeWidth={Math.max(1.0, 1.2 * sf)}
                  />
                  {/* Render directional single arrowhead on ray */}
                  {config.diagramShowRayArrows !== false &&
                    ray.arrows.map((arr, aIdx) => (
                      <g
                        key={`rarr_${rIdx}_${aIdx}`}
                        transform={`translate(${arr.x}, ${arr.y}) rotate(${(arr.angleRad * 180) / Math.PI})`}
                      >
                        <polygon points="-7,-3.5 3.5,0 -7,3.5" fill="#000000" />
                      </g>
                    ))}
                  {/* Ray Whole Circle Bearing & Ground Distance Label — off by default */}
                  {config.diagramShowRayLabels === true && ray.bearingFormatted && (
                    <g transform={`translate(${rMidX}, ${rMidY}) rotate(${rAngleDeg})`}>
                      <text
                        x={0}
                        y={-5 * sf}
                        textAnchor="middle"
                        fill="#000000"
                        style={{
                          fontSize: `${Math.max(6.5, Math.round(7.0 * sf))}px`,
                          fontFamily: 'serif',
                          fontWeight: 600,
                          letterSpacing: '0.03em',
                        }}
                        stroke="#ffffff"
                        strokeWidth={Math.max(2, 2.5 * sf)}
                        paintOrder="stroke"
                        className="select-none"
                      >
                        {ray.bearingFormatted} • {ray.distanceFormatted}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* 3. Road Reservations & Right-of-Way */}
            {computedRoads.map((geom, rIdx) => {
              if (!worldToPlotSvg) return null;
              const p1 = worldToPlotSvg(geom.offsetLine.extendedStart.eastingFt, geom.offsetLine.extendedStart.northingFt);
              const p2 = worldToPlotSvg(geom.offsetLine.extendedEnd.eastingFt, geom.offsetLine.extendedEnd.northingFt);
              const cp1 = worldToPlotSvg(geom.centerline.extendedStart.eastingFt, geom.centerline.extendedStart.northingFt);
              const cp2 = worldToPlotSvg(geom.centerline.extendedEnd.eastingFt, geom.centerline.extendedEnd.northingFt);

              const b1 = worldToPlotSvg(geom.fromBeacon.eastingFt, geom.fromBeacon.northingFt);
              const b2 = worldToPlotSvg(geom.toBeacon.eastingFt, geom.toBeacon.northingFt);

              const angleRad = Math.atan2(p2.y - p1.y, p2.x - p1.x);
              let angleDeg = (angleRad * 180) / Math.PI;
              if (angleDeg > 90 || angleDeg < -90) angleDeg += 180;

              const midParcelX = (b1.x + b2.x) / 2;
              const midParcelY = (b1.y + b2.y) / 2;
              const midOffsetX = (p1.x + p2.x) / 2;
              const midOffsetY = (p1.y + p2.y) / 2;
              const labelX = (midParcelX + midOffsetX) / 2;
              const labelY = (midParcelY + midOffsetY) / 2;

              const roadLabelText = geom.effectiveLabel || geom.road.label || geom.road.name || (geom.road.widthFt ? `${geom.road.widthFt}' ROAD` : 'ROAD');

              return (
                <g key={`d_road_${rIdx}`} className="diagram-road-reservation">
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#000000"
                    strokeWidth={Math.max(1.2, 1.4 * sf)}
                  />
                  <line
                    x1={b1.x}
                    y1={b1.y}
                    x2={p1.x}
                    y2={p1.y}
                    stroke="#475569"
                    strokeWidth={Math.max(0.8, 1.0 * sf)}
                    strokeDasharray="2, 2"
                  />
                  <line
                    x1={b2.x}
                    y1={b2.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#475569"
                    strokeWidth={Math.max(0.8, 1.0 * sf)}
                    strokeDasharray="2, 2"
                  />
                  {geom.road.showCenterline !== false && (
                    <line
                      x1={cp1.x}
                      y1={cp1.y}
                      x2={cp2.x}
                      y2={cp2.y}
                      stroke="#475569"
                      strokeWidth={Math.max(0.8, 1.0 * sf)}
                      strokeDasharray="4, 3"
                    />
                  )}
                  {roadLabelText && (
                    <g transform={`translate(${labelX}, ${labelY}) rotate(${angleDeg})`}>
                      <text
                        x={0}
                        y={0}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#000000"
                        style={{
                          fontSize: `${Math.max(7, Math.round(7.5 * sf))}px`,
                          fontFamily: 'serif',
                          fontWeight: 'bold',
                          letterSpacing: '0.06em',
                        }}
                        stroke="#ffffff"
                        strokeWidth={Math.max(2.5, 3.0 * sf)}
                        paintOrder="stroke"
                        className="select-none"
                      >
                        {roadLabelText.toUpperCase()}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* 4. Plot Polygon Boundary (Movable Parcel) */}
            {plotPolygonPath && (
              <g
                className="plot-polygon-group cursor-grab active:cursor-grabbing group/plot"
                onMouseDown={(e) => handleStartDrag({ type: 'plot' }, e)}
                onTouchStart={(e) => handleStartDrag({ type: 'plot' }, e)}
              >
                <title>Click and drag parcel to reposition</title>
                {/* Expanded hit-test path for easy grabbing */}
                <path
                  d={plotPolygonPath}
                  fill="transparent"
                  stroke="transparent"
                  strokeWidth={Math.max(16, 20 * sf)}
                  className="pointer-events-auto"
                />
                {config.fillParcel && (
                  <path
                    d={plotPolygonPath}
                    fill={config.fillColor || '#fdf2f8'}
                    fillOpacity={config.fillOpacity !== undefined ? config.fillOpacity : 0.4}
                    className="pointer-events-auto"
                  />
                )}
                <path
                  d={plotPolygonPath}
                  fill="none"
                  stroke={config.colorEdge || '#ec4899'}
                  strokeWidth={Math.max(2.8, 3.2 * sf)}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  className="pointer-events-auto"
                />
                <path
                  d={plotPolygonPath}
                  fill="none"
                  stroke="#000000"
                  strokeWidth={Math.max(1.0, 1.2 * sf)}
                  strokeDasharray="4 2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  className="pointer-events-auto"
                />
              </g>
            )}

            {/* 5. Plot Corners Beacons & Draggable Labels */}
            {plotCorners.map((corner, cIdx) => (
              <g key={`corner_${cIdx}`} className="corner-node pointer-events-auto">
                <circle
                  cx={corner.x}
                  cy={corner.y}
                  r={Math.max(3.2, 3.8 * sf)}
                  fill="#ffffff"
                  stroke="#000000"
                  strokeWidth={Math.max(1.2, 1.5 * sf)}
                />
                <circle
                  cx={corner.x}
                  cy={corner.y}
                  r={Math.max(1.0, 1.2 * sf)}
                  fill="#000000"
                />
                <g
                  className="cursor-grab active:cursor-grabbing group/clabel pointer-events-auto"
                  onMouseDown={(e) => handleStartDrag({ type: 'cornerLabel', beaconId: corner.id }, e)}
                  onTouchStart={(e) => handleStartDrag({ type: 'cornerLabel', beaconId: corner.id }, e)}
                >
                  <title>Click and drag label to reposition</title>
                  <rect
                    x={corner.labelX - (corner.textAnchor === 'end' ? 60 * sf : corner.textAnchor === 'middle' ? 30 * sf : 2)}
                    y={corner.labelY - 10 * sf}
                    width={64 * sf}
                    height={14 * sf}
                    fill="transparent"
                    className="hover:stroke-amber-400 hover:stroke-[1px] hover:stroke-dashed rx-1"
                  />
                  <text
                    x={corner.labelX}
                    y={corner.labelY}
                    textAnchor={corner.textAnchor}
                    fill="#000000"
                    style={{
                      fontSize: `${Math.round(8.5 * sf)}px`,
                      fontFamily: 'serif',
                      fontStyle: 'italic',
                    }}
                    className="font-serif select-none pointer-events-none"
                  >
                    {corner.name}
                  </text>
                </g>
              </g>
            ))}

            {/* Control Station Symbol & Label (Movable: Rays move along with the base without moving the plot!) */}
            {controlPoint && (
              <g className="control-station-node pointer-events-auto">
                {/* Draggable Control Station Base Marker */}
                <g
                  className="cursor-grab active:cursor-grabbing group/ctrl-marker"
                  onMouseDown={(e) => handleStartDrag({ type: 'control' }, e)}
                  onTouchStart={(e) => handleStartDrag({ type: 'control' }, e)}
                >
                  <title>Click and drag Control Station to reposition (rays follow base without moving plot)</title>
                  {/* Invisible generous hit target */}
                  <circle
                    cx={controlPoint.x}
                    cy={controlPoint.y}
                    r={Math.max(18, 22 * sf)}
                    fill="transparent"
                  />
                  {/* Hover visual highlight ring */}
                  <circle
                    cx={controlPoint.x}
                    cy={controlPoint.y}
                    r={Math.max(7.5, 8.5 * sf)}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                    strokeDasharray="2 2"
                    className="opacity-0 group-hover/ctrl-marker:opacity-100 transition-opacity"
                  />
                  <circle
                    cx={controlPoint.x}
                    cy={controlPoint.y}
                    r={Math.max(4.5, 5.2 * sf)}
                    fill="#ffffff"
                    stroke="#000000"
                    strokeWidth={Math.max(1.5, 1.8 * sf)}
                    className="group-hover/ctrl-marker:fill-amber-50"
                  />
                  <circle
                    cx={controlPoint.x}
                    cy={controlPoint.y}
                    r={Math.max(1.5, 1.8 * sf)}
                    fill="#000000"
                  />
                </g>

                {/* Draggable Control Station Label */}
                <g
                  className="cursor-grab active:cursor-grabbing group/ctrl-label"
                  onMouseDown={(e) => handleStartDrag({ type: 'controlLabel' }, e)}
                  onTouchStart={(e) => handleStartDrag({ type: 'controlLabel' }, e)}
                >
                  <title>Click and drag station label to reposition</title>
                  <rect
                    x={controlPoint.labelX - 4}
                    y={controlPoint.labelY - 12 * sf}
                    width={80 * sf}
                    height={16 * sf}
                    fill="transparent"
                    className="hover:stroke-amber-400 hover:stroke-[1px] hover:stroke-dashed rx-1"
                  />
                  <text
                    x={controlPoint.labelX}
                    y={controlPoint.labelY}
                    textAnchor="start"
                    fill="#000000"
                    style={{
                      fontSize: `${Math.round(9.5 * sf)}px`,
                      fontFamily: 'serif',
                      fontWeight: 700,
                    }}
                    className="font-serif font-bold uppercase select-none pointer-events-none"
                  >
                    {controlPoint.name}
                  </text>
                </g>
              </g>
            )}

            {/* Closure Station Symbol & Label (Movable) */}
            {closurePoint && (
              <g className="closure-station-node pointer-events-auto">
                {/* Draggable Closure Station Base Marker */}
                <g
                  className="cursor-grab active:cursor-grabbing group/close-marker"
                  onMouseDown={(e) => handleStartDrag({ type: 'closure' }, e)}
                  onTouchStart={(e) => handleStartDrag({ type: 'closure' }, e)}
                >
                  <title>Click and drag Closure Station to reposition</title>
                  {/* Invisible generous hit target */}
                  <circle
                    cx={closurePoint.x}
                    cy={closurePoint.y}
                    r={Math.max(18, 22 * sf)}
                    fill="transparent"
                  />
                  {/* Hover visual highlight ring */}
                  <circle
                    cx={closurePoint.x}
                    cy={closurePoint.y}
                    r={Math.max(7.0, 8.0 * sf)}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                    strokeDasharray="2 2"
                    className="opacity-0 group-hover/close-marker:opacity-100 transition-opacity"
                  />
                  <circle
                    cx={closurePoint.x}
                    cy={closurePoint.y}
                    r={Math.max(4.2, 4.8 * sf)}
                    fill="#ffffff"
                    stroke="#000000"
                    strokeWidth={Math.max(1.4, 1.6 * sf)}
                    className="group-hover/close-marker:fill-amber-50"
                  />
                  <circle
                    cx={closurePoint.x}
                    cy={closurePoint.y}
                    r={Math.max(1.3, 1.5 * sf)}
                    fill="#000000"
                  />
                </g>

                {/* Draggable Closure Station Label */}
                <g
                  className="cursor-grab active:cursor-grabbing group/close-label"
                  onMouseDown={(e) => handleStartDrag({ type: 'closureLabel' }, e)}
                  onTouchStart={(e) => handleStartDrag({ type: 'closureLabel' }, e)}
                >
                  <title>Click and drag station label to reposition</title>
                  <rect
                    x={closurePoint.labelX - 4}
                    y={closurePoint.labelY - 12 * sf}
                    width={80 * sf}
                    height={16 * sf}
                    fill="transparent"
                    className="hover:stroke-amber-400 hover:stroke-[1px] hover:stroke-dashed rx-1"
                  />
                  <text
                    x={closurePoint.labelX}
                    y={closurePoint.labelY}
                    textAnchor="start"
                    fill="#000000"
                    style={{
                      fontSize: `${Math.round(9.0 * sf)}px`,
                      fontFamily: 'serif',
                      fontWeight: 700,
                    }}
                    className="font-serif font-bold uppercase select-none pointer-events-none"
                  >
                    {closurePoint.name}
                  </text>
                </g>
              </g>
            )}
          </svg>
        </div>

        {/* Statutory Diagram of Survey Footer: NOT DRAWN TO SCALE (Always Present per Cadastral Standard v3.3.4) */}
        <div
          style={{
            paddingBottom: `${Math.round(10 * sf)}px`,
            paddingTop: `${Math.round(6 * sf)}px`,
          }}
          className="text-center select-none flex-shrink-0 z-10 bg-white border-t border-neutral-200"
        >
          <div
            style={{
              fontSize: `${Math.max(10, Math.round(11 * sf))}px`,
              letterSpacing: '0.18em',
            }}
            className="font-serif font-black uppercase text-black tracking-widest"
          >
            NOT DRAWN TO SCALE
          </div>
        </div>
      </div>
    </div>
  );
};