import React from 'react';
import { InlineText } from './InlineText';
import { CadastralPlanConfig, getPaperScaleRatio } from '../../utils/cadastralPlan';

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
  const sf = getPaperScaleRatio(config.paperSize);
  const borderThick = Math.max(2, Math.round(2 * sf));

  return (
    <>
      {/* Plan Title & Client Header Section */}
      <div
        style={{
          borderBottomWidth: `${borderThick}px`,
          padding: `${Math.round(8 * sf)}px ${Math.round(10 * sf)}px`,
        }}
        className="border-black text-center flex-shrink-0"
      >
        <h1
          style={{ fontSize: `${Math.round(18 * sf)}px`, letterSpacing: `${Math.round(2 * sf)}px` }}
          className="font-black uppercase font-serif leading-tight text-neutral-950"
        >
          <InlineText
            value={config.title}
            onChange={(val) => onUpdateConfig({ title: val })}
            className="font-bold tracking-widest"
            isEditingGlobal={showEditHints}
          />
        </h1>

        <div
          style={{ fontSize: `${Math.round(13 * sf)}px`, marginTop: `${Math.round(2 * sf)}px` }}
          className="font-semibold uppercase font-serif text-neutral-900"
        >
          for{' '}
          <InlineText
            value={config.clientNames}
            onChange={(val) => onUpdateConfig({ clientNames: val })}
            className="font-bold underline decoration-1 underline-offset-2"
            isEditingGlobal={showEditHints}
          />
        </div>

        <div
          style={{ fontSize: `${Math.round(11 * sf)}px`, marginTop: `${Math.round(2 * sf)}px` }}
          className="italic font-serif text-neutral-800"
        >
          -{' '}
          <InlineText
            value={config.legendDescription}
            onChange={(val) => onUpdateConfig({ legendDescription: val })}
            className="italic"
            isEditingGlobal={showEditHints}
          />{' '}
          -
        </div>

        {/* Scale & Computed Area Bar */}
        <div
          style={{
            fontSize: `${Math.round(11 * sf)}px`,
            marginTop: `${Math.round(6 * sf)}px`,
            paddingTop: `${Math.round(4 * sf)}px`,
            paddingLeft: `${Math.round(8 * sf)}px`,
            paddingRight: `${Math.round(8 * sf)}px`,
            borderTopWidth: `${Math.max(1, Math.round(1 * sf))}px`,
          }}
          className="flex items-center justify-between font-serif border-neutral-400"
        >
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
      <div
        style={{
          borderBottomWidth: `${borderThick}px`,
          fontSize: `${Math.round(12 * sf)}px`,
        }}
        className="grid grid-cols-3 text-center border-black font-serif flex-shrink-0 divide-black"
      >
        <div
          style={{
            padding: `${Math.round(4 * sf)}px ${Math.round(8 * sf)}px`,
            borderRightWidth: `${borderThick}px`,
          }}
          className="border-black"
        >
          <div
            style={{ fontSize: `${Math.round(9.5 * sf)}px` }}
            className="font-bold uppercase tracking-wider text-neutral-700"
          >
            LOCALITY
          </div>
          <div
            style={{ fontSize: `${Math.round(13 * sf)}px`, marginTop: `${Math.round(2 * sf)}px` }}
            className="font-serif font-semibold uppercase text-neutral-950"
          >
            <InlineText
              value={config.locality}
              onChange={(val) => onUpdateConfig({ locality: val })}
              className="font-semibold"
              isEditingGlobal={showEditHints}
            />
          </div>
        </div>
        <div
          style={{
            padding: `${Math.round(4 * sf)}px ${Math.round(8 * sf)}px`,
            borderRightWidth: `${borderThick}px`,
          }}
          className="border-black"
        >
          <div
            style={{ fontSize: `${Math.round(9.5 * sf)}px` }}
            className="font-bold uppercase tracking-wider text-neutral-700"
          >
            DISTRICT
          </div>
          <div
            style={{ fontSize: `${Math.round(13 * sf)}px`, marginTop: `${Math.round(2 * sf)}px` }}
            className="font-serif font-semibold uppercase text-neutral-950"
          >
            <InlineText
              value={config.district}
              onChange={(val) => onUpdateConfig({ district: val })}
              className="font-semibold"
              isEditingGlobal={showEditHints}
            />
          </div>
        </div>
        <div
          style={{
            padding: `${Math.round(4 * sf)}px ${Math.round(8 * sf)}px`,
          }}
        >
          <div
            style={{ fontSize: `${Math.round(9.5 * sf)}px` }}
            className="font-bold uppercase tracking-wider text-neutral-700"
          >
            REGION
          </div>
          <div
            style={{ fontSize: `${Math.round(13 * sf)}px`, marginTop: `${Math.round(2 * sf)}px` }}
            className="font-serif font-semibold uppercase text-neutral-950"
          >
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
