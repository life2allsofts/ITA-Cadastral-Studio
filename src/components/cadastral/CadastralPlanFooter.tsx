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
    <div className="grid grid-cols-[1.2fr_0.9fr_0.9fr] border-t-[2px] border-black text-xs font-serif min-h-[140px] flex-shrink-0">
      {/* Column 1: Licensed Surveyor Declaration Block */}
      <div className="p-2 border-r-[2px] border-black flex flex-col justify-between">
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

      {/* Column 2: Approved Seal Official Stamping Box */}
      <div className="p-2 border-r-[2px] border-black flex flex-col items-center justify-start bg-neutral-50/20">
        <div className="text-[10px] font-black uppercase tracking-wider text-neutral-900 text-center border-b border-neutral-300 pb-0.5 w-full">
          APPROVED SEAL:
        </div>
        <div className="flex-1 w-full flex items-center justify-center">
          <div className="text-[8px] italic text-neutral-300 font-mono text-center select-none uppercase">
            [ Official Lands Commission Seal ]
          </div>
        </div>
      </div>

      {/* Column 3: Regional Surveyor Endorsement & Approval Block */}
      <div className="p-2 flex flex-col justify-between">
        <div className="text-[9.5px] font-black uppercase tracking-wider text-neutral-900 border-b border-neutral-300 pb-0.5 text-center">
          APPROVED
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
