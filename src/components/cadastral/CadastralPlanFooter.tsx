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
  const [initialWidths, setInitialWidths] = useState<[number, number, number]>([38, 36, 26]);

  const sf = getPaperScaleRatio(config.paperSize);
  const borderThick = Math.max(2, Math.round(2.5 * sf));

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
          {/* Declaration Statement (Every single word/field is editable) */}
          <div
            style={{
              fontSize: `${Math.round(9.5 * sf)}px`,
              lineHeight: 1.35,
            }}
            className="text-justify text-neutral-950 font-serif"
          >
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
            <span style={{ fontSize: `${Math.round(9 * sf)}px` }} className="font-mono">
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
          <div style={{ paddingTop: `${Math.round(6 * sf)}px` }}>
            <div
              style={{ fontSize: `${Math.round(10 * sf)}px`, paddingRight: `${Math.round(8 * sf)}px` }}
              className="font-mono text-neutral-800 text-right"
            >
              <InlineText
                value={config.surveyorSignLine || '...................................................'}
                onChange={(val) => onUpdateConfig({ surveyorSignLine: val })}
                className="font-mono"
                isEditingGlobal={showEditHints}
              />
            </div>
            <div
              style={{
                fontSize: `${Math.round(9 * sf)}px`,
                marginTop: `${Math.round(2 * sf)}px`,
              }}
              className="flex items-center justify-between uppercase font-bold text-neutral-900"
            >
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
            <div
              style={{ fontSize: `${Math.round(10 * sf)}px` }}
              className="font-mono text-neutral-800 w-full text-center"
            >
              <InlineText
                value={config.regionalSignLine || '...................................................'}
                onChange={(val) => onUpdateConfig({ regionalSignLine: val })}
                className="font-mono"
                isEditingGlobal={showEditHints}
              />
            </div>
            <div
              style={{
                fontSize: `${Math.round(9 * sf)}px`,
                marginTop: `${Math.round(2 * sf)}px`,
              }}
              className="font-bold text-neutral-900"
            >
              <InlineText
                value={config.regionalSurveyorTitle || 'Regional Surveyor,'}
                onChange={(val) => onUpdateConfig({ regionalSurveyorTitle: val })}
                className="font-bold mr-1"
                isEditingGlobal={showEditHints}
              />
            </div>
            <div
              style={{
                fontSize: `${Math.round(8.5 * sf)}px`,
                marginTop: `${Math.round(1 * sf)}px`,
              }}
              className="font-semibold uppercase tracking-wider text-neutral-800"
            >
              <InlineText
                value={config.forDirectorTitle || 'for Director of Surveys'}
                onChange={(val) => onUpdateConfig({ forDirectorTitle: val })}
                className="font-semibold"
                isEditingGlobal={showEditHints}
              />
            </div>
            <div
              style={{
                fontSize: `${Math.round(9.5 * sf)}px`,
                marginTop: `${Math.round(2 * sf)}px`,
              }}
              className="font-black font-mono tracking-wider underline text-neutral-950"
            >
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
