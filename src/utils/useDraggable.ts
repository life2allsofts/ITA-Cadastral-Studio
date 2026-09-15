import { useState, useRef, useCallback, useEffect } from 'react';

export interface Position {
  x: number;
  y: number;
}

export interface UseDraggableOptions {
  initialPosition?: Position | null;
  storageKey?: string;
  boundMargin?: number;
  handleSelector?: string;
  onDragStart?: () => void;
  onDragEnd?: (pos: Position) => void;
}

export function useDraggable(options: UseDraggableOptions = {}) {
  const {
    initialPosition = null,
    storageKey,
    boundMargin = 10,
    onDragStart,
    onDragEnd,
  } = options;

  const [position, setPosition] = useState<Position | null>(() => {
    if (storageKey && typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
            // Verify within current window bounds
            const maxX = Math.max(100, window.innerWidth - 60);
            const maxY = Math.max(100, window.innerHeight - 60);
            const clampedX = Math.max(boundMargin, Math.min(maxX, parsed.x));
            const clampedY = Math.max(boundMargin, Math.min(maxY, parsed.y));
            return { x: clampedX, y: clampedY };
          }
        }
      } catch (e) {
        console.warn('Failed to load saved draggable position:', e);
      }
    }
    return initialPosition;
  });

  const [isDragging, setIsDragging] = useState(false);
  const elementRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    elemX: number;
    elemY: number;
  }>({ pointerX: 0, pointerY: 0, elemX: 0, elemY: 0 });

  const activePointerIdRef = useRef<number | null>(null);

  const resetPosition = useCallback(() => {
    setPosition(initialPosition);
    if (storageKey && typeof window !== 'undefined') {
      try {
        localStorage.removeItem(storageKey);
      } catch (e) {}
    }
  }, [initialPosition, storageKey]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      // Only handle primary button
      if (e.button !== 0) return;

      // Prevent dragging when clicking interactive controls inside handle
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.closest('button, input, select, textarea, a, [role="button"]') ||
          target.hasAttribute('data-no-drag'))
      ) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      const element = elementRef.current;
      if (!element) return;

      const rect = element.getBoundingClientRect();
      const currentElemX = position ? position.x : rect.left;
      const currentElemY = position ? position.y : rect.top;

      dragStartRef.current = {
        pointerX: e.clientX,
        pointerY: e.clientY,
        elemX: currentElemX,
        elemY: currentElemY,
      };

      activePointerIdRef.current = e.pointerId;
      try {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      } catch (err) {}

      setIsDragging(true);
      onDragStart?.();
    },
    [position, onDragStart]
  );

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
        return;
      }

      const dx = e.clientX - dragStartRef.current.pointerX;
      const dy = e.clientY - dragStartRef.current.pointerY;

      let newX = dragStartRef.current.elemX + dx;
      let newY = dragStartRef.current.elemY + dy;

      // Viewport boundaries clamping
      const element = elementRef.current;
      const elemWidth = element ? element.offsetWidth : 300;
      const elemHeight = element ? element.offsetHeight : 200;

      const minX = boundMargin;
      const maxX = Math.max(minX, window.innerWidth - elemWidth - boundMargin);
      const minY = boundMargin;
      const maxY = Math.max(minY, window.innerHeight - 50); // Keep at least 50px of header reachable

      newX = Math.max(minX, Math.min(maxX, newX));
      newY = Math.max(minY, Math.min(maxY, newY));

      setPosition({ x: newX, y: newY });
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
        return;
      }

      setIsDragging(false);
      activePointerIdRef.current = null;

      if (position) {
        if (storageKey && typeof window !== 'undefined') {
          try {
            localStorage.setItem(storageKey, JSON.stringify(position));
          } catch (err) {}
        }
        onDragEnd?.(position);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging, boundMargin, onDragEnd, position, storageKey]);

  return {
    position,
    setPosition,
    isDragging,
    elementRef,
    handlePointerDown,
    resetPosition,
    dragHandleProps: {
      onPointerDown: handlePointerDown,
      style: {
        touchAction: 'none' as const,
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none' as const,
      },
    },
    // Helper to get element style object
    draggableStyle: position
      ? {
          position: 'fixed' as const,
          left: `${position.x}px`,
          top: `${position.y}px`,
          right: 'auto',
          bottom: 'auto',
          transform: 'none',
          zIndex: isDragging ? 100002 : 100001,
        }
      : undefined,
  };
}
