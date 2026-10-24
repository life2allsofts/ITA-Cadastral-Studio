import React, { useState, useRef, useCallback, useEffect } from 'react';
import { InlineText } from './InlineText';
import { CadastralPlanConfig, getPaperScaleRatio } from '../../utils/cadastralPlan';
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
  const [initialWidths, setInitialWidths] = useState<[number, number, number]>([56, 18, 26]);

  const sf = getPaperScaleRatio(config.paperSize);
  const borderThick = Math.max(2, Math.round(2.5 * sf));

  // Current column widths (percentages: Column 1 Surveyor, Column 2 Approved Seal, Column 3 Regional Approval)
  // Default Statutory division: Surveyor 56%, APPROVED SEAL 18%, APPROVED BY 26%
  const columnWidths: [number, number, number] = config.footerColumnWidths || [56, 18, 26];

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

        // Boundaries: col1 min 18%, col2 min 12%
        if (newW1 < 18) {
          newW1 = 18;
          newW2 = 100 - newW1 - w3;
        } else if (newW2 < 12) {
          newW2 = 12;
          newW1 = 100 - newW2 - w3;
        }

        onUpdateConfig({ footerColumnWidths: [newW1, newW2, w3] });
      } else if (resizingDivider === 2) {
        // Adjusting divider between Column 2 and Column 3
        const w1 = initialWidths[0];
        let newW2 = Math.round(initialWidths[1] + deltaPercent);
        let newW3 = Math.round(initialWidths[2] - deltaPercent);

        // Boundaries: col2 min 12%, col3 min 16%
        if (newW2 < 12) {
          newW2 = 12;
          newW3 = 100 - w1 - newW2;
        } else if (newW3 < 16) {
          newW3 = 16;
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
            {columnWidths[0]}% (Surveyor) | {columnWidths[1]}% (Seal) | {columnWidths[2]}% (Approved)
          </span>
          <span className="text-[8px] text-slate-400 italic hidden sm:inline">
            (Drag vertical borders to resize)
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onUpdateConfig({ footerColumnWidths: [56, 18, 26] })}
            className="px-1.5 py-0.2 rounded bg-white hover:bg-slate-200 border border-slate-300 text-slate-700 text-[8px] flex items-center gap-0.5 transition-colors cursor-pointer"
            title="Statutory Standard: Surveyor 56%, Approved Seal 18%, Approved By 26%"
          >
            Statutory Default (56/18/26)
          </button>
          <button
            onClick={() => onUpdateConfig({ footerColumnWidths: [48, 26, 26] })}
            className="px-1.5 py-0.2 rounded bg-white hover:bg-slate-200 border border-slate-300 text-slate-700 text-[8px] flex items-center gap-0.5 transition-colors cursor-pointer"
            title="Expanded Approved Seal Column to 26%"
          >
            <Maximize2 className="w-2.5 h-2.5" /> Expanded Seal (48/26/26)
          </button>
          <button
            onClick={() => onUpdateConfig({ footerColumnWidths: [56, 18, 26] })}
            className="px-1.5 py-0.2 rounded bg-white hover:bg-slate-200 border border-slate-300 text-slate-500 hover:text-slate-800 text-[8px] flex items-center gap-0.5 transition-colors cursor-pointer"
            title="Reset footer columns to standard statutory width (56% / 18% / 26%)"
          >
            <RotateCcw className="w-2.5 h-2.5" /> Reset (56/18/26)
          </button>
        </div>
      </div>

      {/* Statutory Footnote Bar (v3.3.5: Placed right above the footer) */}
      <div className="w-full px-2 py-0.5 flex items-center justify-start select-text bg-white">
        <span
          style={{ fontSize: `${Math.max(7, Math.round(8.5 * sf))}px` }}
          className="font-serif font-bold tracking-wider text-black uppercase"
        >
          <InlineText
            value={config.footnoteText || 'NB: COORDINATES ARE BASED ON NEW CORS'}
            onChange={(val) => onUpdateConfig({ footnoteText: val })}
            isEditingGlobal={showEditHints}
          />
        </span>
      </div>

      {/* Main Footer 3-Column Layout */}
      <div
        ref={containerRef}
        style={{
          borderTopWidth: `${borderThick}px`,
          minHeight: `${Math.round(140 * sf)}px`,
        }}
        className="flex border-black font-serif flex-shrink-0 relative select-text"
      >
        {/* Column 1: Licensed Surveyor Declaration Block */}
        <div
          style={{
            width: `${columnWidths[0]}%`,
            borderRightWidth: `${borderThick}px`,
            padding: `${Math.round(8 * sf)}px`,
          }}
          className="border-black flex flex-col justify-between relative overflow-hidden"
        >
          {/* Declaration Statement: Exactly 5 lines matching statutory format and user reference image */}
          <div
            style={{
              fontSize: `${Math.round(9.5 * sf)}px`,
              lineHeight: 1.45,
            }}
            className="text-left text-neutral-950 font-serif"
          >
            <div>
              <InlineText
                value={config.surveyorDeclarationPrefix || 'I,'}
                onChange={(val) => onUpdateConfig({ surveyorDeclarationPrefix: val })}
                className="font-serif italic mr-1.5"
                isEditingGlobal={showEditHints}
              />
              <span className="font-bold underline decoration-1 not-italic">
                <InlineText
                  value={config.surveyorName || 'DANIEL ODOTEI BROWN'}
                  onChange={(val) => onUpdateConfig({ surveyorName: val })}
                  className="font-bold uppercase"
                  isEditingGlobal={showEditHints}
                />
              </span>
              <span className="italic font-serif">,  licensed surveyor,</span>
            </div>
            <div className="italic font-serif">certify that this plan is faithfully and correctly</div>
            <div className="italic font-serif">executed and accurately shows the land</div>
            <div className="italic font-serif">within the limits of the description given</div>
            <div className="italic font-serif">to me by my client.</div>
          </div>

          {/* Surveyor Signing Section: Date at bottom-left, Signature line & License No. at right */}
          <div
            style={{
              paddingTop: `${Math.round(8 * sf)}px`,
            }}
            className="flex items-end justify-between w-full"
          >
            {/* Bottom Left Corner: Date.19/07/2022 */}
            <div
              style={{
                fontSize: `${Math.round(9.5 * sf)}px`,
              }}
              className="font-serif font-bold text-neutral-900 pb-0.5 whitespace-nowrap"
            >
              <InlineText
                value={config.surveyorDateLabel || 'Date.'}
                onChange={(val) => onUpdateConfig({ surveyorDateLabel: val })}
                className="font-bold mr-0.5"
                isEditingGlobal={showEditHints}
              />
              <span className="font-semibold">
                <InlineText
                  value={config.surveyDate || '19/07/2022'}
                  onChange={(val) => onUpdateConfig({ surveyDate: val })}
                  className="font-semibold"
                  isEditingGlobal={showEditHints}
                />
              </span>
            </div>

            {/* Bottom Right: Signature Dotted Line & LICENSED SURVEYOR NO; 275 */}
            <div className="flex flex-col items-center text-center">
              <div
                style={{
                  fontSize: `${Math.round(9.5 * sf)}px`,
                }}
                className="font-mono text-neutral-800 tracking-wider mb-0.5 whitespace-nowrap"
              >
                <InlineText
                  value={config.surveyorSignLine || '...................................'}
                  onChange={(val) => onUpdateConfig({ surveyorSignLine: val })}
                  className="font-mono"
                  isEditingGlobal={showEditHints}
                />
              </div>
              <div
                style={{
                  fontSize: `${Math.round(8.5 * sf)}px`,
                }}
                className="uppercase font-bold text-neutral-900 flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <InlineText
                  value={config.surveyorLicenseLabel || 'LICENSED SURVEYOR NO;'}
                  onChange={(val) => onUpdateConfig({ surveyorLicenseLabel: val })}
                  className="font-bold"
                  isEditingGlobal={showEditHints}
                />
                <InlineText
                  value={config.surveyorLicenseNo || '275'}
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

        {/* Column 2: Approved Seal Official Stamping Box */}
        <div
          style={{
            width: `${columnWidths[1]}%`,
            borderRightWidth: `${borderThick}px`,
            padding: `${Math.round(8 * sf)}px`,
          }}
          className="border-black flex flex-col justify-between relative select-none overflow-hidden"
        >
          {/* Top Header: APPROVED SEAL */}
          <div
            style={{
              fontSize: `${Math.round(9.5 * sf)}px`,
              paddingBottom: `${Math.round(4 * sf)}px`,
              borderBottomWidth: `${Math.max(1, Math.round(1 * sf))}px`,
            }}
            className="font-black uppercase tracking-wider text-neutral-900 border-black text-center"
          >
            <InlineText
              value={config.approvedSealTitle || 'APPROVED SEAL'}
              onChange={(val) => onUpdateConfig({ approvedSealTitle: val })}
              className="font-black"
              isEditingGlobal={showEditHints}
            />
          </div>

          {/* Stamp area: Empty per statutory standard for physical Lands Commission seal stamp */}
          <div className="flex-1 flex flex-col items-center justify-center py-1">
            {config.approvedSealText ? (
              <div
                style={{ fontSize: `${Math.round(9 * sf)}px` }}
                className="font-serif text-neutral-800 text-center"
              >
                <InlineText
                  value={config.approvedSealText}
                  onChange={(val) => onUpdateConfig({ approvedSealText: val })}
                  isEditingGlobal={showEditHints}
                />
              </div>
            ) : null}
          </div>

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

        {/* Column 3: APPROVED BY, Regional Surveyor, for Director of surveys, GAR */}
        <div
          style={{
            width: `${columnWidths[2]}%`,
            padding: `${Math.round(8 * sf)}px`,
          }}
          className="flex flex-col justify-between relative overflow-hidden"
        >
          {/* Top Approval Header: APPROVED BY */}
          <div
            style={{
              fontSize: `${Math.round(9.5 * sf)}px`,
              paddingBottom: `${Math.round(4 * sf)}px`,
              borderBottomWidth: `${Math.max(1, Math.round(1 * sf))}px`,
            }}
            className="font-black uppercase tracking-wider text-neutral-900 border-black text-center"
          >
            <InlineText
              value={config.approvedHeaderText || 'APPROVED BY'}
              onChange={(val) => onUpdateConfig({ approvedHeaderText: val })}
              className="font-black"
              isEditingGlobal={showEditHints}
            />
          </div>

          {/* Approval Signature Line & Subtitle Hierarchy */}
          <div style={{ paddingTop: `${Math.round(8 * sf)}px` }} className="flex flex-col items-center text-center">
            {/* 1. Dotted Signature Line */}
            <div
              style={{ fontSize: `${Math.round(9.5 * sf)}px` }}
              className="font-mono text-neutral-800 w-full text-center whitespace-nowrap"
            >
              <InlineText
                value={config.regionalSignLine || '.......................................'}
                onChange={(val) => onUpdateConfig({ regionalSignLine: val })}
                className="font-mono"
                isEditingGlobal={showEditHints}
              />
            </div>

            {/* 2. Regional Surveyor, GAR (GAR is beside Regional Surveyor on same line) */}
            <div
              style={{
                fontSize: `${Math.round(9 * sf)}px`,
                marginTop: `${Math.round(3 * sf)}px`,
              }}
              className="font-bold text-neutral-900 flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <InlineText
                value={config.regionalSurveyorTitle || 'Regional Surveyor,'}
                onChange={(val) => onUpdateConfig({ regionalSurveyorTitle: val })}
                className="font-bold"
                isEditingGlobal={showEditHints}
              />
              <span className="font-bold underline decoration-1">
                <InlineText
                  value={config.regionalSurveyorCode || 'GAR'}
                  onChange={(val) => onUpdateConfig({ regionalSurveyorCode: val })}
                  className="font-bold font-mono"
                  isEditingGlobal={showEditHints}
                  title="Double-click to edit Regional Surveyor Code"
                />
              </span>
            </div>

            {/* 3. For Director of Surveys (Capitalize Each Word, NOT all caps) */}
            <div
              style={{
                fontSize: `${Math.round(8.5 * sf)}px`,
                marginTop: `${Math.round(2 * sf)}px`,
              }}
              className="font-medium text-neutral-800 text-center whitespace-nowrap"
            >
              <InlineText
                value={config.forDirectorTitle || 'For Director of Surveys'}
                onChange={(val) => onUpdateConfig({ forDirectorTitle: val })}
                className="font-medium"
                isEditingGlobal={showEditHints}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
