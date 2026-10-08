import React, { useEffect, useRef } from 'react';
import {
  CircleDot,
  Waypoints,
  Pentagon,
  Sliders,
  Move,
  Copy,
  RotateCcw,
  Scissors,
  Split,
  Layers,
  Trash2,
  Compass,
  Ruler,
  Maximize2,
  Plus,
  Frame,
  Edit3,
  Type,
} from 'lucide-react';
import { CadBeacon, CadLine, CadParcel, CadAnnotation } from '../../types/cadSurveyTypes';

export interface ContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  worldEasting: number;
  worldNorthing: number;
  targetType: 'beacon' | 'line' | 'parcel' | 'annotation' | 'canvas';
  targetId?: string;
}

interface CadContextMenuProps {
  contextMenu: ContextMenuState;
  onClose: () => void;
  beacons: CadBeacon[];
  lines: CadLine[];
  parcels: CadParcel[];
  annotations?: CadAnnotation[];
  onEditText?: (annotationId: string) => void;
  onOpenProperties: (type: 'beacon' | 'line' | 'parcel' | 'annotation', id: string) => void;
  onStartMove: (type: 'beacon' | 'line' | 'parcel' | 'annotation', id: string) => void;
  onStartCopy: (type: 'beacon' | 'line' | 'parcel' | 'annotation', id: string) => void;
  onStartRotate: (type: 'beacon' | 'line' | 'parcel' | 'annotation', id: string) => void;
  onStartTrim: (lineId: string) => void;
  onStartExtend: (lineId: string) => void;
  onStartOffset: (id: string, isParcel?: boolean) => void;
  onStartSplit: (lineId: string) => void;
  onStartJoin: (lineId: string) => void;
  onDeleteElement: (type: 'beacon' | 'line' | 'parcel' | 'annotation', id: string) => void;
  onAddBeaconAt: (easting: number, northing: number) => void;
  onStartFourCorner: () => void;
  onStartRadiationFrom: (beaconId: string) => void;
  onStartInverseFrom: (beaconId: string) => void;
  onZoomToExtents: () => void;
}

export const CadContextMenu: React.FC<CadContextMenuProps> = ({
  contextMenu,
  onClose,
  beacons,
  lines,
  parcels,
  annotations = [],
  onEditText,
  onOpenProperties,
  onStartMove,
  onStartCopy,
  onStartRotate,
  onStartTrim,
  onStartExtend,
  onStartOffset,
  onStartSplit,
  onStartJoin,
  onDeleteElement,
  onAddBeaconAt,
  onStartFourCorner,
  onStartRadiationFrom,
  onStartInverseFrom,
  onZoomToExtents,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  if (!contextMenu.isOpen) return null;

  const targetBeacon = contextMenu.targetType === 'beacon' && contextMenu.targetId
    ? beacons.find((b) => b.id === contextMenu.targetId)
    : null;

  const targetLine = contextMenu.targetType === 'line' && contextMenu.targetId
    ? lines.find((l) => l.id === contextMenu.targetId)
    : null;

  const targetParcel = contextMenu.targetType === 'parcel' && contextMenu.targetId
    ? parcels.find((p) => p.id === contextMenu.targetId)
    : null;

  const targetAnnotation = contextMenu.targetType === 'annotation' && contextMenu.targetId
    ? annotations.find((a) => a.id === contextMenu.targetId)
    : null;

  // Keep menu inside viewport
  const posX = Math.min(contextMenu.x, window.innerWidth - 240);
  const posY = Math.min(contextMenu.y, window.innerHeight - 320);

  return (
    <div
      ref={menuRef}
      style={{ left: `${posX}px`, top: `${posY}px` }}
      className="fixed z-50 w-56 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl shadow-2xl py-1.5 text-xs text-slate-200 animate-in fade-in zoom-in-95 select-none"
    >
      {/* Header Info */}
      <div className="px-3 py-1.5 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-bold">
          {contextMenu.targetType === 'beacon' && <CircleDot className="w-3.5 h-3.5 text-amber-400" />}
          {contextMenu.targetType === 'line' && <Waypoints className="w-3.5 h-3.5 text-emerald-400" />}
          {contextMenu.targetType === 'parcel' && <Pentagon className="w-3.5 h-3.5 text-pink-400" />}
          {contextMenu.targetType === 'annotation' && <Type className="w-3.5 h-3.5 text-purple-400" />}
          {contextMenu.targetType === 'canvas' && <Frame className="w-3.5 h-3.5 text-cyan-400" />}
          <span className="truncate max-w-[120px]">
            {targetBeacon?.name || targetLine?.name || targetParcel?.name || targetAnnotation?.text || 'CAD Canvas'}
          </span>
        </div>
        <span className="text-[10px] text-slate-500 font-mono">
          {contextMenu.worldEasting.toFixed(0)}, {contextMenu.worldNorthing.toFixed(0)}
        </span>
      </div>

      {/* BEACON CONTEXT ACTIONS */}
      {contextMenu.targetType === 'beacon' && targetBeacon && (
        <div className="py-1">
          <button
            onClick={() => {
              onOpenProperties('beacon', targetBeacon.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Sliders className="w-3.5 h-3.5 text-pink-400" />
            <span>Beacon Properties</span>
          </button>
          <button
            onClick={() => {
              onStartMove('beacon', targetBeacon.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Move className="w-3.5 h-3.5 text-amber-400" />
            <span>Move Beacon (Drag/Delta)</span>
          </button>
          <button
            onClick={() => {
              onStartCopy('beacon', targetBeacon.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Copy className="w-3.5 h-3.5 text-cyan-400" />
            <span>Duplicate Beacon</span>
          </button>
          <button
            onClick={() => {
              onStartRadiationFrom(targetBeacon.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-400" />
            <span>Radiate Station from Here</span>
          </button>
          <button
            onClick={() => {
              onStartInverseFrom(targetBeacon.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Ruler className="w-3.5 h-3.5 text-yellow-400" />
            <span>Compute Inverse from Here</span>
          </button>
          <div className="h-px bg-slate-800 my-1" />
          <button
            onClick={() => {
              onDeleteElement('beacon', targetBeacon.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-red-500/20 text-red-400 flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Beacon</span>
          </button>
        </div>
      )}

      {/* LINE CONTEXT ACTIONS */}
      {contextMenu.targetType === 'line' && targetLine && (
        <div className="py-1">
          <button
            onClick={() => {
              onOpenProperties('line', targetLine.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Sliders className="w-3.5 h-3.5 text-pink-400" />
            <span>Line Properties</span>
          </button>
          <button
            onClick={() => {
              onStartOffset(targetLine.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span>Offset Parallel (Setback)</span>
          </button>
          <button
            onClick={() => {
              onStartTrim(targetLine.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Scissors className="w-3.5 h-3.5 text-amber-400" />
            <span>Trim at Intersection</span>
          </button>
          <button
            onClick={() => {
              onStartExtend(targetLine.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Move className="w-3.5 h-3.5 text-emerald-400" />
            <span>Extend to Boundary</span>
          </button>
          <button
            onClick={() => {
              onStartSplit(targetLine.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Split className="w-3.5 h-3.5 text-purple-400" />
            <span>Split Line at Point</span>
          </button>
          <button
            onClick={() => {
              onStartJoin(targetLine.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Waypoints className="w-3.5 h-3.5 text-yellow-400" />
            <span>Join with Connected Line</span>
          </button>
          <div className="h-px bg-slate-800 my-1" />
          <button
            onClick={() => {
              onDeleteElement('line', targetLine.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-red-500/20 text-red-400 flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Line</span>
          </button>
        </div>
      )}

      {/* PARCEL CONTEXT ACTIONS */}
      {contextMenu.targetType === 'parcel' && targetParcel && (
        <div className="py-1">
          <button
            onClick={() => {
              onOpenProperties('parcel', targetParcel.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Sliders className="w-3.5 h-3.5 text-pink-400" />
            <span>Parcel Properties & Areas</span>
          </button>
          <button
            onClick={() => {
              onStartOffset(targetParcel.id, true);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            <span>Building / Road Setback</span>
          </button>
          <button
            onClick={() => {
              onStartMove('parcel', targetParcel.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Move className="w-3.5 h-3.5 text-amber-400" />
            <span>Move Whole Parcel</span>
          </button>
          <button
            onClick={() => {
              onStartRotate('parcel', targetParcel.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
            <span>Rotate Parcel</span>
          </button>
          <div className="h-px bg-slate-800 my-1" />
          <button
            onClick={() => {
              onDeleteElement('parcel', targetParcel.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-red-500/20 text-red-400 flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Parcel</span>
          </button>
        </div>
      )}

      {/* ANNOTATION CONTEXT ACTIONS */}
      {contextMenu.targetType === 'annotation' && targetAnnotation && (
        <div className="py-1">
          <button
            onClick={() => {
              if (onEditText) onEditText(targetAnnotation.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2 font-bold text-amber-300"
          >
            <Edit3 className="w-3.5 h-3.5 text-amber-400" />
            <span>Edit Text Content...</span>
          </button>
          <button
            onClick={() => {
              onOpenProperties('annotation', targetAnnotation.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Sliders className="w-3.5 h-3.5 text-purple-400" />
            <span>Text Properties</span>
          </button>
          <button
            onClick={() => {
              onStartMove('annotation', targetAnnotation.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Move className="w-3.5 h-3.5 text-cyan-400" />
            <span>Move Text (Drag/Reposition)</span>
          </button>
          <button
            onClick={() => {
              onStartCopy('annotation', targetAnnotation.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Copy className="w-3.5 h-3.5 text-emerald-400" />
            <span>Duplicate Text</span>
          </button>
          <div className="h-px bg-slate-800 my-1" />
          <button
            onClick={() => {
              onDeleteElement('annotation', targetAnnotation.id);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-red-500/20 text-red-400 flex items-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Text</span>
          </button>
        </div>
      )}

      {/* CANVAS BACKGROUND CONTEXT ACTIONS */}
      {contextMenu.targetType === 'canvas' && (
        <div className="py-1">
          <button
            onClick={() => {
              onAddBeaconAt(contextMenu.worldEasting, contextMenu.worldNorthing);
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2 font-semibold text-amber-300"
          >
            <Plus className="w-3.5 h-3.5 text-amber-400" />
            <span>Place Survey Beacon Here</span>
          </button>
          <button
            onClick={() => {
              onStartFourCorner();
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2 font-semibold text-cyan-300"
          >
            <Frame className="w-3.5 h-3.5 text-cyan-400" />
            <span>4-Corner Layout Positioning</span>
          </button>
          <div className="h-px bg-slate-800 my-1" />
          <button
            onClick={() => {
              onZoomToExtents();
              onClose();
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-slate-800 flex items-center gap-2"
          >
            <Maximize2 className="w-3.5 h-3.5 text-slate-300" />
            <span>Fit Extents / Zoom (1:1)</span>
          </button>
        </div>
      )}
    </div>
  );
};
