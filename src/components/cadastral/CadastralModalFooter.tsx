import React from 'react';
import { CadastralPlanConfig } from '../../utils/cadastralPlan';

interface CadastralModalFooterProps {
  config: CadastralPlanConfig;
  exportNotice: string | null;
}

export const CadastralModalFooter: React.FC<CadastralModalFooterProps> = ({
  config,
  exportNotice,
}) => {
  return (
    <div className="no-print px-4 py-2 bg-slate-950 border-t border-slate-900 flex items-center justify-between flex-shrink-0 text-[11px] sm:text-xs text-slate-400 font-mono select-none">
      <div className="flex items-center gap-2 truncate">
        {exportNotice ? (
          <span className="text-amber-400 font-semibold animate-pulse">{exportNotice}</span>
        ) : (
          <span className="truncate">
            <span className="text-slate-500 hidden sm:inline">Grid: </span>
            <span>
              Easting {config.eastingMin}–{config.eastingMax} | Northing {config.northingMin}–{config.northingMax}
            </span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-2.5 text-slate-500 text-[10px] sm:text-[11px] flex-shrink-0">
        <span className="hidden md:inline">Scale 1:{config.scaleRatio}</span>
        <span className="hidden md:inline">|</span>
        <span className="hidden sm:inline">Interval: {config.gridInterval} ft</span>
        <span className="hidden sm:inline">|</span>
        <span className="text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
          EPSG:2136
        </span>
      </div>
    </div>
  );
};
