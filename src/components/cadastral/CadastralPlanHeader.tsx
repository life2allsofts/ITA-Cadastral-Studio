import React from 'react';
import { InlineText } from './InlineText';
import { CadastralPlanConfig } from '../../utils/cadastralPlan';

interface CadastralPlanHeaderProps {
  config: CadastralPlanConfig;
  onUpdateConfig: (updated: Partial<CadastralPlanConfig>) => void;
  showEditHints: boolean;
  customAreaText: string | null;
  onUpdateAreaText: (text: string) => void;
  calculatedAreaText: string;
}

export const CadastralPlanHeader: React.FC<CadastralPlanHeaderProps> = ({
  config,
  onUpdateConfig,
  showEditHints,
  customAreaText,
  onUpdateAreaText,
  calculatedAreaText,
}) => {
  return (
    <>
      {/* Plan Title & Client Header Section */}
      <div className="border-b-[2px] border-black p-2.5 text-center flex-shrink-0">
        <h1 className="text-base sm:text-lg font-black uppercase tracking-widest font-serif leading-tight">
          <InlineText
            value={config.title}
            onChange={(val) => onUpdateConfig({ title: val })}
            className="font-bold tracking-widest"
            isEditingGlobal={showEditHints}
          />
        </h1>

        <div className="text-xs sm:text-sm font-semibold uppercase tracking-wider font-serif mt-0.5">
          for{' '}
          <InlineText
            value={config.clientNames}
            onChange={(val) => onUpdateConfig({ clientNames: val })}
            className="font-bold underline decoration-1 underline-offset-2"
            isEditingGlobal={showEditHints}
          />
        </div>

        <div className="text-xs italic font-serif mt-0.5 text-neutral-800">
          —{' '}
          <InlineText
            value={config.legendDescription}
            onChange={(val) => onUpdateConfig({ legendDescription: val })}
            className="italic"
            isEditingGlobal={showEditHints}
          />{' '}
          —
        </div>

        {/* Scale & Computed Area Bar */}
        <div className="flex items-center justify-between mt-1.5 pt-1 px-2 text-xs font-serif border-t border-neutral-400">
          <div className="font-bold">
            <InlineText
              value={config.scaleText}
              onChange={(val) => onUpdateConfig({ scaleText: val })}
              className="font-bold"
              isEditingGlobal={showEditHints}
            />
          </div>
          <div className="font-bold">
            <InlineText
              value={customAreaText || calculatedAreaText}
              onChange={(val) => onUpdateAreaText(val)}
              className="font-bold"
              isEditingGlobal={showEditHints}
              title="Double-click to edit or override Area text"
            />
          </div>
        </div>
      </div>

      {/* Locality / District / Region Header Grid with Crisp Edge-to-Edge Divider Intersections */}
      <div className="grid grid-cols-3 text-center border-b-[2px] border-black text-xs font-serif divide-x-[2px] divide-black flex-shrink-0">
        <div className="py-1 px-2">
          <div className="font-bold uppercase tracking-wider text-[9.5px]">LOCALITY</div>
          <div className="font-serif font-semibold text-xs sm:text-sm uppercase mt-0.5">
            <InlineText
              value={config.locality}
              onChange={(val) => onUpdateConfig({ locality: val })}
              className="font-semibold"
              isEditingGlobal={showEditHints}
            />
          </div>
        </div>
        <div className="py-1 px-2">
          <div className="font-bold uppercase tracking-wider text-[9.5px]">DISTRICT</div>
          <div className="font-serif font-semibold text-xs sm:text-sm uppercase mt-0.5">
            <InlineText
              value={config.district}
              onChange={(val) => onUpdateConfig({ district: val })}
              className="font-semibold"
              isEditingGlobal={showEditHints}
            />
          </div>
        </div>
        <div className="py-1 px-2">
          <div className="font-bold uppercase tracking-wider text-[9.5px]">REGION</div>
          <div className="font-serif font-semibold text-xs sm:text-sm uppercase mt-0.5">
            <InlineText
              value={config.region}
              onChange={(val) => onUpdateConfig({ region: val })}
              className="font-semibold"
              isEditingGlobal={showEditHints}
            />
          </div>
        </div>
      </div>
    </>
  );
};
