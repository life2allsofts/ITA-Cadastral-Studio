import React, { useState, useRef, useCallback, useEffect } from 'react';
import { InlineText } from './InlineText';
import { CadastralPlanConfig } from '../../utils/cadastralPlan';
import { GripVertical, RotateCcw, Maximize2 } from 'lucide-react';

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
  const containerRef = useRef<HTMLDivElement>(null);
  const [resizingDivider, setResizingDivider] = useState<1 | 2 | null>(null);
  const [dragStartX, setDragStartX] = useState<number>(0);
  const [initialWidths, setInitialWidths] = useState<[number, number, number]>([38, 36, 26]);

  // Current column widths (percentages: Column 1, Column 2 (Approved Seal), Column 3)
  // Default has Column 2 expanded to the right: [38, 36, 26]
  const columnWidths: [number, number, number] = config.footerColumnWidths || [38, 36, 26];

  const handleStartResize = (dividerIndex: 1 | 2, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setResizingDivider(dividerIndex);
    setDragStartX(e.clientX);
    setInitialWidths(columnWidths);
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!resizingDivider || !containerRef.current) return;

      const containerWidth = containerRef.current.clientWidth;
      if (containerWidth <= 0) return;

      const deltaX = e.clientX - dragStartX;
      const deltaPercent = (deltaX / containerWidth) * 100;

      if (resizingDivider === 1) {
        // Adjusting divider between Column 1 and Column 2
        let newW1 = Math.round(initialWidths[0] + deltaPercent);
        let newW2 = Math.round(initialWidths[1] - deltaPercent);
        const w3 = initialWidths[2];

        // Boundaries: col1 min 18%, col2 min 18%
        if (newW1 < 18) {
          newW1 = 18;
          newW2 = 100 - newW1 - w3;
        } else if (newW2 < 18) {
          newW2 = 18;
          newW1 = 100 - newW2 - w3;
        }

        onUpdateConfig({ footerColumnWidths: [newW1, newW2, w3] });
      } else if (resizingDivider === 2) {
        // Adjusting divider between Column 2 and Column 3
        const w1 = initialWidths[0];
        let newW2 = Math.round(initialWidths[1] + deltaPercent);
        let newW3 = Math.round(initialWidths[2] - deltaPercent);

        // Boundaries: col2 min 18%, col3 min 18%
        if (newW2 < 18) {
          newW2 = 18;
          newW3 = 100 - w1 - newW2;
        } else if (newW3 < 18) {
          newW3 = 18;
          newW2 = 100 - w1 - newW3;
        }

        onUpdateConfig({ footerColumnWidths: [w1, newW2, newW3] });
      }
    },
    [resizingDivider, dragStartX, initialWidths, onUpdateConfig]
  );

  const handleMouseUp = useCallback(() => {
    setResizingDivider(null);
  }, []);

  useEffect(() => {
    if (resizingDivider) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [resizingDivider, handleMouseMove, handleMouseUp]);

  return (
    <div className="relative group/footer">
      {/* Quick Column Width Presets Bar (Hidden in Print) */}
      <div className="no-print flex items-center justify-between text-[9px] bg-slate-100 border-t border-slate-300 px-2 py-0.5 text-slate-600 select-none">
        <div className="flex items-center gap-1">
          <span className="font-semibold text-slate-700">Footer Columns:</span>
          <span className="font-mono text-[8px] bg-white px-1 py-0.2 rounded border border-slate-300">
            {columnWidths[0]}% | {columnWidths[1]}% (Seal) | {columnWidths[2]}%
          </span>
          <span className="text-[8px] text-slate-400 italic hidden sm:inline">
            (Drag vertical borders to resize)
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onUpdateConfig({ footerColumnWidths: [36, 40, 24] })}
            className="px-1.5 py-0.2 rounded bg-white hover:bg-slate-200 border border-slate-300 text-slate-700 text-[8px] flex items-center gap-0.5 transition-colors cursor-pointer"
            title="Expand Approved Seal Column to 40%"
          >
            <Maximize2 className="w-2.5 h-2.5" /> Extra Wide Seal
          </button>
          <button
            onClick={() => onUpdateConfig({ footerColumnWidths: [38, 36, 26] })}
            className="px-1.5 py-0.2 rounded bg-white hover:bg-slate-200 border border-slate-300 text-slate-700 text-[8px] flex items-center gap-0.5 transition-colors cursor-pointer"
            title="Standard Expanded Seal Layout"
          >
            Expanded (36%)
          </button>
          <button
            onClick={() => onUpdateConfig({ footerColumnWidths: [38, 36, 26] })}
            className="px-1.5 py-0.2 rounded bg-white hover:bg-slate-200 border border-slate-300 text-slate-500 hover:text-slate-800 text-[8px] flex items-center gap-0.5 transition-colors cursor-pointer"
            title="Reset footer columns to default expanded seal width"
          >
            <RotateCcw className="w-2.5 h-2.5" /> Reset
          </button>
        </div>
      </div>

      {/* Main Footer 3-Column Layout */}
      <div
        ref={containerRef}
        className="flex border-t-[2.5px] border-black text-xs font-serif min-h-[140px] flex-shrink-0 relative select-text"
      >
        {/* Column 1: Licensed Surveyor Declaration Block */}
        <div
          style={{ width: `${columnWidths[0]}%` }}
          className="p-2 border-r-[2.5px] border-black flex flex-col justify-between relative overflow-hidden"
        >
          {/* Declaration Statement (Every single word/field is editable) */}
          <div className="text-[9.5px] leading-snug text-justify text-neutral-900 font-serif">
            <InlineText
              value={config.surveyorDeclarationPrefix || 'I,'}
              onChange={(val) => onUpdateConfig({ surveyorDeclarationPrefix: val })}
              className="font-serif mr-1"
              isEditingGlobal={showEditHints}
            />
            <span className="font-bold underline decoration-1">
              <InlineText
                value={config.surveyorName}
                onChange={(val) => onUpdateConfig({ surveyorName: val })}
                className="font-bold"
                isEditingGlobal={showEditHints}
              />
            </span>{' '}
            <span className="font-mono text-[9px]">
              <InlineText
                value={config.surveyorDots || '...........................'}
                onChange={(val) => onUpdateConfig({ surveyorDots: val })}
                className="font-mono"
                isEditingGlobal={showEditHints}
              />
            </span>{' '}
            <InlineText
              multiline
              value={
                config.surveyorDeclarationBody ||
                'licensed surveyor, certify that this plan is faithfully and correctly executed and accurately shows the land within the limits of the description given to me by my client.'
              }
              onChange={(val) => onUpdateConfig({ surveyorDeclarationBody: val })}
              className="font-serif inline"
              isEditingGlobal={showEditHints}
            />
          </div>

          {/* Surveyor Signature & Number (Fully Editable) */}
          <div className="pt-2">
            <div className="text-[10px] font-mono text-neutral-800 text-right pr-2">
              <InlineText
                value={config.surveyorSignLine || '...................................................'}
                onChange={(val) => onUpdateConfig({ surveyorSignLine: val })}
                className="font-mono"
                isEditingGlobal={showEditHints}
              />
            </div>
            <div className="flex items-center justify-between text-[9px] uppercase font-bold text-neutral-900 mt-0.5">
              <div>
                <InlineText
                  value={config.surveyorDateLabel || 'DATE.'}
                  onChange={(val) => onUpdateConfig({ surveyorDateLabel: val })}
                  className="font-bold mr-1"
                  isEditingGlobal={showEditHints}
                />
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
                <InlineText
                  value={config.surveyorLicenseLabel || 'LICENSED SURVEYOR NO.'}
                  onChange={(val) => onUpdateConfig({ surveyorLicenseLabel: val })}
                  className="font-bold mr-1"
                  isEditingGlobal={showEditHints}
                />
                <InlineText
                  value={config.surveyorLicenseNo}
                  onChange={(val) => onUpdateConfig({ surveyorLicenseNo: val })}
                  className="font-bold font-mono"
                  isEditingGlobal={showEditHints}
                />
              </div>
            </div>
          </div>

          {/* Interactive Resize Handle between Col 1 & Col 2 (Hidden in Print) */}
          <div
            onMouseDown={(e) => handleStartResize(1, e)}
            className="no-print absolute top-0 -right-2 bottom-0 w-4 cursor-col-resize z-30 group flex items-center justify-center select-none"
            title="Click and drag to adjust column width"
          >
            <div className="w-1 h-8 rounded bg-slate-300 group-hover:bg-amber-500 transition-colors flex items-center justify-center shadow-sm">
              <GripVertical className="w-3 h-3 text-slate-600 group-hover:text-white" />
            </div>
          </div>
        </div>

        {/* Column 2: Approved Seal Official Stamping Box (Clean, empty, expanded to the right) */}
        <div
          style={{ width: `${columnWidths[1]}%` }}
          className="p-2 border-r-[2.5px] border-black flex flex-col items-center justify-center relative select-none"
        >
          {/* Completely empty area inside for real physical official seal upon submission.
              If the surveyor desires, they can double-click to add optional seal notes. */}
          {config.approvedSealText ? (
            <div className="text-[9px] font-serif text-neutral-800 text-center">
              <InlineText
                value={config.approvedSealText}
                onChange={(val) => onUpdateConfig({ approvedSealText: val })}
                isEditingGlobal={showEditHints}
              />
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              {showEditHints && (
                <span className="no-print text-[8px] text-neutral-300 italic font-mono select-none">
                  (Approved Seal Area - Clean for Official Stamping)
                </span>
              )}
            </div>
          )}

          {/* Interactive Resize Handle between Col 2 & Col 3 (Hidden in Print) */}
          <div
            onMouseDown={(e) => handleStartResize(2, e)}
            className="no-print absolute top-0 -right-2 bottom-0 w-4 cursor-col-resize z-30 group flex items-center justify-center select-none"
            title="Click and drag to adjust column width"
          >
            <div className="w-1 h-8 rounded bg-slate-300 group-hover:bg-amber-500 transition-colors flex items-center justify-center shadow-sm">
              <GripVertical className="w-3 h-3 text-slate-600 group-hover:text-white" />
            </div>
          </div>
        </div>

        {/* Column 3: Regional Surveyor Endorsement & Approval Block */}
        <div
          style={{ width: `${columnWidths[2]}%` }}
          className="p-2 flex flex-col justify-between relative overflow-hidden"
        >
          {/* Top Approval Header (Fully Editable) */}
          <div className="text-[9.5px] font-black uppercase tracking-wider text-neutral-900 border-b border-black pb-1 text-center">
            <InlineText
              value={config.approvedHeaderText || 'APPROVED'}
              onChange={(val) => onUpdateConfig({ approvedHeaderText: val })}
              className="font-black"
              isEditingGlobal={showEditHints}
            />
          </div>

          {/* Approval Signature Line & Position Subtitle (Fully Editable) */}
          <div className="pt-4 flex flex-col items-center text-center">
            <div className="text-[10px] font-mono text-neutral-800 w-full text-center">
              <InlineText
                value={config.regionalSignLine || '...................................................'}
                onChange={(val) => onUpdateConfig({ regionalSignLine: val })}
                className="font-mono"
                isEditingGlobal={showEditHints}
              />
            </div>
            <div className="text-[8.5px] font-bold uppercase tracking-wider text-neutral-900 mt-0.5">
              <InlineText
                value={config.forDirectorTitle || 'FOR: DIRECTOR OF SURVEYS'}
                onChange={(val) => onUpdateConfig({ forDirectorTitle: val })}
                className="font-bold"
                isEditingGlobal={showEditHints}
              />
            </div>
            <div className="text-[9px] font-semibold text-neutral-800 mt-0.5">
              <InlineText
                value={config.regionalSurveyorTitle || 'Regional Surveyor,'}
                onChange={(val) => onUpdateConfig({ regionalSurveyorTitle: val })}
                className="font-semibold mr-1"
                isEditingGlobal={showEditHints}
              />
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
    </div>
  );
};
