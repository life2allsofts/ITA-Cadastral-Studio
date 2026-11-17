import { useState, useRef, useCallback, useEffect } from 'react';
import { CadastralPlanConfig } from '../../utils/cadastralPlan';

interface UseCadastralDragAndDropProps {
  config: CadastralPlanConfig;
  setConfig: React.Dispatch<React.SetStateAction<CadastralPlanConfig>>;
  layout: any;
  gridInfo: any;
  scaleFactor: number;
  previewZoom?: number;
  setPreviewZoom: React.Dispatch<React.SetStateAction<number>>;
}

export function useCadastralDragAndDrop({
  config,
  setConfig,
  layout,
  gridInfo,
  scaleFactor,
  previewZoom = 1,
  setPreviewZoom,
}: UseCadastralDragAndDropProps) {
  const previewViewportRef = useRef<HTMLDivElement>(null);
  const touchStartDistRef = useRef<number | null>(null);
  const touchStartZoomRef = useRef<number>(1);

  // Wheel zoom
  const handlePreviewWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const zoomDelta = e.deltaY < 0 ? 0.08 : -0.08;
      setPreviewZoom((prev) => Math.min(3.0, Math.max(0.15, prev + zoomDelta)));
    }
  };

  // State for dragging beacon labels
  const [draggingBeaconId, setDraggingBeaconId] = useState<string | null>(null);
  const [dragStartPos, setDragStartPos] = useState<{ x: number; y: number } | null>(null);
  const [initialOffset, setInitialOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hasMovedDuringDrag, setHasMovedDuringDrag] = useState(false);

  // State for dragging Plan Data Table, North Arrow, and Layout Frame
  const [draggingElement, setDraggingElement] = useState<'table' | 'northArrow' | 'layout' | null>(null);
  const [elementDragStartPos, setElementDragStartPos] = useState<{ x: number; y: number } | null>(null);
  const [elementInitialPos, setElementInitialPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Pan states
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const initialPanRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleStartPan = (e: React.MouseEvent) => {
    setIsPanning(true);
    panStartRef.current = { x: e.clientX, y: e.clientY };
    initialPanRef.current = { ...panOffset };
  };

  // Reset all movable element and label positions back to default
  const handleResetLabelOffsets = () => {
    setConfig((prev) => ({
      ...prev,
      tablePosition: undefined,
      northArrowPosition: undefined,
      layoutShiftX: 0,
      layoutShiftY: 0,
      beacons: prev.beacons.map((b) => ({ ...b, offsetX: 0, offsetY: 0 })),
    }));
    setPanOffset({ x: 0, y: 0 });
  };

  // Dragging event handlers for Beacon Labels
  const handleLabelMouseDown = (beaconId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const beacon = config.beacons.find((b) => b.id === beaconId);
    setDraggingBeaconId(beaconId);
    setDragStartPos({ x: e.clientX, y: e.clientY });
    setInitialOffset({ x: beacon?.offsetX || 0, y: beacon?.offsetY || 0 });
    setHasMovedDuringDrag(false);
  };

  // Dragging handler for Plan Data Table
  const handleTableMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraggingElement('table');
    setElementDragStartPos({ x: e.clientX, y: e.clientY });

    const tableEl = (e.currentTarget as HTMLElement)?.closest?.('[data-plan-data-table="true"]') as HTMLElement | null;
    const defaultTableW = Math.min(Math.round(layout.gridInnerWidth * 0.94), 950);
    const tableW = config.tableCustomWidth !== undefined ? config.tableCustomWidth : defaultTableW;
    const fallbackPos = {
      x: tableEl ? tableEl.offsetLeft : Math.round(layout.gridLeft + (layout.gridInnerWidth - tableW) / 2),
      y: tableEl ? tableEl.offsetTop : Math.round(layout.gridTop + 8 * scaleFactor),
    };
    const curPos = config.tablePosition || fallbackPos;
    setElementInitialPos(curPos);
  };

  // Dragging handler for North Arrow
  const handleNorthArrowMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraggingElement('northArrow');
    setElementDragStartPos({ x: e.clientX, y: e.clientY });
    const defaultArrowPos = {
      x: Math.round(layout.toSvgX(gridInfo.gridEastingMin - 118)),
      y: Math.round((layout.gridTop + layout.gridBottom) / 2 - 36 * scaleFactor),
    };
    const curPos = config.northArrowPosition || defaultArrowPos;
    setElementInitialPos(curPos);
  };

  // Dragging handler for Layout Frame
  const handleLayoutMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraggingElement('layout');
    setElementDragStartPos({ x: e.clientX, y: e.clientY });
    const curPos = {
      x: config.layoutShiftX || 0,
      y: config.layoutShiftY || 0,
    };
    setElementInitialPos(curPos);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPanOffset({
        x: initialPanRef.current.x + dx,
        y: initialPanRef.current.y + dy,
      });
      return;
    }

    const zoom = previewZoom && previewZoom > 0 ? previewZoom : 1;

    if (draggingBeaconId && dragStartPos) {
      const dx = (e.clientX - dragStartPos.x) / zoom;
      const dy = (e.clientY - dragStartPos.y) / zoom;

      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        setHasMovedDuringDrag(true);
      }

      const newOffsetX = initialOffset.x + dx;
      const newOffsetY = initialOffset.y + dy;

      setConfig((prev) => ({
        ...prev,
        beacons: prev.beacons.map((b) =>
          b.id === draggingBeaconId
            ? { ...b, offsetX: newOffsetX, offsetY: newOffsetY }
            : b
        ),
      }));
      return;
    }

    if (draggingElement && elementDragStartPos) {
      const dx = (e.clientX - elementDragStartPos.x) / zoom;
      const dy = (e.clientY - elementDragStartPos.y) / zoom;

      const newX = elementInitialPos.x + dx;
      const newY = elementInitialPos.y + dy;

      if (draggingElement === 'table') {
        setConfig((prev) => ({
          ...prev,
          tablePosition: { x: Math.round(newX), y: Math.round(newY) },
        }));
      } else if (draggingElement === 'northArrow') {
        setConfig((prev) => ({
          ...prev,
          northArrowPosition: { x: Math.round(newX), y: Math.round(newY) },
        }));
      } else if (draggingElement === 'layout') {
        setConfig((prev) => ({
          ...prev,
          layoutShiftX: Math.round(newX),
          layoutShiftY: Math.round(newY),
        }));
      }
    }
  }, [isPanning, draggingBeaconId, dragStartPos, initialOffset, draggingElement, elementDragStartPos, elementInitialPos, previewZoom, setConfig]);

  const handleMouseUp = useCallback(() => {
    if (isPanning) {
      setIsPanning(false);
    }
    if (draggingBeaconId) {
      setDraggingBeaconId(null);
      setDragStartPos(null);
    }
    if (draggingElement) {
      setDraggingElement(null);
      setElementDragStartPos(null);
    }
  }, [isPanning, draggingBeaconId, draggingElement]);

  useEffect(() => {
    if (draggingBeaconId || draggingElement || isPanning) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [draggingBeaconId, draggingElement, isPanning, handleMouseMove, handleMouseUp]);

  return {
    previewViewportRef,
    touchStartDistRef,
    touchStartZoomRef,
    handlePreviewWheel,
    draggingBeaconId,
    hasMovedDuringDrag,
    draggingElement,
    panOffset,
    isPanning,
    handleStartPan,
    handleResetLabelOffsets,
    handleLabelMouseDown,
    handleTableMouseDown,
    handleNorthArrowMouseDown,
    handleLayoutMouseDown,
  };
}
