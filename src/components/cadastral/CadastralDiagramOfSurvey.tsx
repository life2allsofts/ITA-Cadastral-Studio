import React, { useMemo } from 'react';
import {
  CadastralPlanConfig,
  computeDiagramOfSurveyLayout,
  getPaperScaleRatio,
} from '../../utils/cadastralPlan';

interface CadastralDiagramOfSurveyProps {
  config: CadastralPlanConfig;
  widthPx: number;
  heightPx: number;
  onUpdateConfig?: (updates: Partial<CadastralPlanConfig>) => void;
  showEditHints?: boolean;
  className?: string;
  isStandalone?: boolean;
}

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

  // Compute Layout Geometry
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
  ]);

  if (!config.controlPoint || !layout) {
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
            A Control Point station is required to draw rays and closure ties to the plot corners.
            Import a survey CSV with control points or select/enter a control station in the{' '}
            <span className="font-bold underline">Diagram of Survey</span> tab.
          </p>
        </div>
      </div>
    );
  }

  const { controlPoint, closurePoint, plotCorners, plotPolygonPath, rays, closureRay } = layout;

  return (
    <div
      style={{
        width: `${widthPx}px`,
        height: `${heightPx}px`,
        padding: `${Math.round(24 * sf)}px`,
      }}
      className={`bg-white text-black font-serif box-border select-none relative flex flex-col justify-between ${className}`}
    >
      {/* Master 2.5px Neatline Outer Border */}
      <div
        style={{
          borderWidth: `${Math.max(2, Math.round(2.5 * sf))}px`,
        }}
        className="border-black w-full h-full flex flex-col justify-between box-border relative overflow-hidden"
      >
        {/* Top Header: Title "DIAGRAM OF SURVEY" */}
        <div className="pt-6 pb-2 text-center select-none flex-shrink-0 z-10">
          <h2
            style={{
              fontSize: `${Math.round(18 * sf)}px`,
              letterSpacing: '0.12em',
            }}
            className="font-serif font-black uppercase text-black"
          >
            DIAGRAM OF SURVEY
          </h2>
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
            className="w-full h-full absolute inset-0 pointer-events-none select-none"
            viewBox={`0 0 ${widthPx} ${heightPx}`}
            preserveAspectRatio="none"
          >
            <defs>
              {/* Arrowhead marker for ray direction */}
              <marker
                id="rayArrowhead"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#000" />
              </marker>

              {/* Smaller double arrow marker for closure tie ray */}
              <marker
                id="closureDoubleArrow"
                viewBox="0 0 16 10"
                refX="14"
                refY="5"
                markerWidth="8"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 7 5 L 0 9 z M 8 1 L 15 5 L 8 9 z" fill="#000" />
              </marker>
            </defs>

            {/* 1. Ray from Control Point to Closure Point (with double arrows) */}
            {closureRay && closurePoint && (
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
                    <polygon
                      points="-8,-4 2,0 -8,4"
                      fill="#000000"
                    />
                    <polygon
                      points="0,-4 10,0 0,4"
                      fill="#000000"
                    />
                  </g>
                ))}
              </g>
            )}

            {/* 2. Rays from Control Point to EACH Plot Corner (with single arrow) */}
            {rays.map((ray, rIdx) => (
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
                      <polygon
                        points="-7,-3.5 3.5,0 -7,3.5"
                        fill="#000000"
                      />
                    </g>
                  ))}
              </g>
            ))}

            {/* 3. Plot Polygon Boundary */}
            {plotPolygonPath && (
              <path
                d={plotPolygonPath}
                fill="none"
                stroke="#000000"
                strokeWidth={Math.max(1.8, 2.2 * sf)}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {/* 4. Plot Corners Beacons & Labels */}
            {plotCorners.map((corner, cIdx) => (
              <g key={`corner_${cIdx}`} className="corner-node">
                {/* Corner beacon marker */}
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

                {/* Corner beacon name label */}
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
                  className="font-serif select-none"
                >
                  {corner.name}
                </text>
              </g>
            ))}

            {/* 5. Control Station Symbol & Label */}
            {controlPoint && (
              <g className="control-station-node">
                {/* Distinctive Survey Control Station Symbol: Circle with center dot & cross */}
                <circle
                  cx={controlPoint.x}
                  cy={controlPoint.y}
                  r={Math.max(4.5, 5.2 * sf)}
                  fill="#ffffff"
                  stroke="#000000"
                  strokeWidth={Math.max(1.5, 1.8 * sf)}
                />
                <circle
                  cx={controlPoint.x}
                  cy={controlPoint.y}
                  r={Math.max(1.5, 1.8 * sf)}
                  fill="#000000"
                />

                {/* Control Station Label */}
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
                  className="font-serif font-bold uppercase select-none"
                >
                  {controlPoint.name}
                </text>
              </g>
            )}

            {/* 6. Closure Station Symbol & Label */}
            {closurePoint && (
              <g className="closure-station-node">
                <circle
                  cx={closurePoint.x}
                  cy={closurePoint.y}
                  r={Math.max(4.2, 4.8 * sf)}
                  fill="#ffffff"
                  stroke="#000000"
                  strokeWidth={Math.max(1.4, 1.6 * sf)}
                />
                <circle
                  cx={closurePoint.x}
                  cy={closurePoint.y}
                  r={Math.max(1.3, 1.5 * sf)}
                  fill="#000000"
                />

                {/* Closure Station Label */}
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
                  className="font-serif font-bold uppercase select-none"
                >
                  {closurePoint.name}
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Bottom Footer: "NOT DRAWN TO SCALE" */}
        <div className="pb-6 pt-2 text-center select-none flex-shrink-0 z-10">
          <div
            style={{
              fontSize: `${Math.round(13 * sf)}px`,
              letterSpacing: '0.18em',
            }}
            className="font-serif font-black uppercase text-black"
          >
            NOT DRAWN TO SCALE
          </div>
        </div>
      </div>
    </div>
  );
};
