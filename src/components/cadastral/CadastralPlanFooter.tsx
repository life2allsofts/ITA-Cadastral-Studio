import React from 'react';
import { InlineText } from './InlineText';
import { CadastralPlanConfig } from '../../utils/cadastralPlan';

interface CadastralPlanFooterProps {
  config: CadastralPlanConfig;
  onUpdateConfig: (updated: Partial<CadastralPlanConfig>) => void;
  showEditHints: boolean;
}

export const CadastralPlanFooter: React.FC<CadastralPlanFooterProps> = ({
  config,
  onUpdateConfig,
  showEditHints,
}) => {
  return (
    <div className="grid grid-cols-[1.6fr_0.9fr_1.1fr] border-t-[2.5px] border-black text-xs font-serif min-h-[140px] flex-shrink-0">
      {/* Column 1: Licensed Surveyor Declaration Block (Takes the largest part) */}
      <div className="p-2 border-r-[2.5px] border-black flex flex-col justify-between">
        <div className="text-[9.5px] leading-snug text-justify text-neutral-900 font-serif">
          I,{' '}
          <span className="font-bold underline decoration-1">
            <InlineText
              value={config.surveyorName}
              onChange={(val) => onUpdateConfig({ surveyorName: val })}
              className="font-bold"
              isEditingGlobal={showEditHints}
            />
          </span>{' '}
          <span className="font-mono text-[9px]">...........................</span>{' '}
          licensed surveyor, certify that this plan is faithfully and correctly executed and accurately shows the land within the limits of the description given to me by my client.
        </div>

        {/* Surveyor Signature & Number */}
        <div className="pt-2">
          <div className="text-[10px] font-mono text-neutral-800 text-right pr-2">
            ...................................................
          </div>
          <div className="flex items-center justify-between text-[9px] uppercase font-bold text-neutral-900 mt-0.5">
            <div>
              Date.{' '}
              <span className="underline font-semibold">
                <InlineText
                  value={config.surveyDate}
                  onChange={(val) => onUpdateConfig({ surveyDate: val })}
                  className="font-semibold"
                  isEditingGlobal={showEditHints}
                />
              </span>
            </div>
            <div className="text-right">
              LICENSED SURVEYOR{' '}
              <InlineText
                value={config.surveyorLicenseNo}
                onChange={(val) => onUpdateConfig({ surveyorLicenseNo: val })}
                className="font-bold font-mono"
                isEditingGlobal={showEditHints}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Column 2: Approved Seal Official Stamping Box (Square, completely empty apart from heading) */}
      <div className="p-2 border-r-[2.5px] border-black flex flex-col items-center justify-start aspect-square sm:aspect-auto">
        <div className="text-[10px] font-black uppercase tracking-wider text-neutral-900 text-center border-b border-black pb-1 w-full">
          <InlineText
            value="APPROVED SEAL:"
            onChange={() => {}}
            isEditingGlobal={showEditHints}
          />
        </div>
        {/* Completely empty area inside for real physical official seal upon submission */}
        <div className="flex-1 w-full" />
      </div>

      {/* Column 3: Regional Surveyor Endorsement & Approval Block (A little bigger than Approved Seal) */}
      <div className="p-2 flex flex-col justify-between">
        <div className="text-[9.5px] font-black uppercase tracking-wider text-neutral-900 border-b border-black pb-1 text-center">
          <InlineText
            value="APPROVED BY"
            onChange={() => {}}
            isEditingGlobal={showEditHints}
          />
        </div>

        {/* Approval Signature Line & Position Subtitle */}
        <div className="pt-4 flex flex-col items-center text-center">
          <div className="text-[10px] font-mono text-neutral-800 w-full text-center">
            ...................................................
          </div>
          <div className="text-[8.5px] font-bold uppercase tracking-wider text-neutral-900 mt-0.5">
            for: Director of Surveys
          </div>
          <div className="text-[9px] font-semibold text-neutral-800 mt-0.5">
            Regional Surveyor,{' '}
            <span className="font-bold underline">
              <InlineText
                value={config.regionalSurveyorCode || 'GAR'}
                onChange={(val) => onUpdateConfig({ regionalSurveyorCode: val })}
                className="font-bold font-mono"
                isEditingGlobal={showEditHints}
                title="Double-click to edit Regional Surveyor Code"
              />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
