"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import type { BoardCssVariableStyle } from "../utils/board-object-preview-style";
import {
  BOARD_CANVAS_MAX_ZOOM,
  BOARD_CANVAS_MIN_ZOOM,
  BOARD_CANVAS_ZOOM_STEP,
  clampBoardCanvasZoom,
  computeBoardCanvasFitView,
  zoomBoardCanvasAtPoint,
  type BoardCanvasSheetBox,
  type BoardCanvasView,
} from "../utils/board-canvas-view";

type PointerPoint = { x: number; y: number };

type PanGesture = {
  mode: "pan";
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  originZoom: number;
};

type PinchGesture = {
  mode: "pinch";
  startDistance: number;
  startView: BoardCanvasView;
  worldCenterX: number;
  worldCenterY: number;
};

type CanvasGesture = PanGesture | PinchGesture | null;

const PAN_IGNORE_SELECTOR = "button, a, input, select, textarea, [data-board-canvas-ignore-pan]";

export type BoardViewportPointerHandlers = {
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void;
};

/**
 * Infinite-family-canvas viewport: wheel zoom around pointer, background drag
 * pan, two-finger pinch zoom/pan, and fit-to-all board sheets. All view math is
 * immediate (no motion dependency); reduced-motion users get the same direct
 * canvas behavior without transitions.
 */
export function useBoardViewport(params: {
  viewportRef: RefObject<HTMLDivElement | null>;
  sheets: readonly BoardCanvasSheetBox[];
  fitSignal: number;
}) {
  const { viewportRef, sheets, fitSignal } = params;
  const [view, setView] = useState<BoardCanvasView>({ x: 0, y: 0, zoom: 0.5 });
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const viewRef = useRef(view);
  const sheetsRef = useRef(sheets);
  const sizeRef = useRef(size);
  const pointersRef = useRef<Map<number, PointerPoint>>(new Map());
  const gestureRef = useRef<CanvasGesture>(null);
  const didInitialFitRef = useRef(false);
  const lastFitSignalRef = useRef(fitSignal);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    sheetsRef.current = sheets;
  }, [sheets]);

  useEffect(() => {
    sizeRef.current = size;
  }, [size]);

  const applyView = useCallback((next: BoardCanvasView) => {
    viewRef.current = next;
    setView(next);
  }, []);

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;
    const measure = (): void => {
      const width = node.clientWidth;
      const height = node.clientHeight;
      setSize((current) =>
        current.width === width && current.height === height ? current : { width, height },
      );
    };
    const frame = window.requestAnimationFrame(measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(node);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [viewportRef]);

  useEffect(() => {
    if (size.width <= 0 || size.height <= 0) return;
    const currentSheets = sheetsRef.current;
    if (currentSheets.length === 0) return;
    if (didInitialFitRef.current && lastFitSignalRef.current === fitSignal) return;
    didInitialFitRef.current = true;
    lastFitSignalRef.current = fitSignal;
    const timeout = window.setTimeout(() => {
      applyView(
        computeBoardCanvasFitView({
          sheets: currentSheets,
          viewportWidth: size.width,
          viewportHeight: size.height,
        }),
      );
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [size.width, size.height, fitSignal, sheets.length, applyView]);

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;
    function handleWheel(event: WheelEvent): void {
      event.preventDefault();
      const rect = node?.getBoundingClientRect();
      if (!rect) return;
      const current = viewRef.current;
      const factor = Math.exp(-event.deltaY * 0.0015);
      applyView(
        zoomBoardCanvasAtPoint({
          view: current,
          nextZoom: clampBoardCanvasZoom(current.zoom * factor),
          pointX: event.clientX - rect.left,
          pointY: event.clientY - rect.top,
        }),
      );
    }
    node.addEventListener("wheel", handleWheel, { passive: false });
    return () => node.removeEventListener("wheel", handleWheel);
  }, [viewportRef, applyView]);

  function buildGestureFromPointers(): CanvasGesture {
    const entries = Array.from(pointersRef.current.entries());
    if (entries.length >= 2) {
      const first = entries[0];
      const second = entries[1];
      if (!first || !second) return null;
      const a = first[1];
      const b = second[1];
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const distance = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const current = viewRef.current;
      return {
        mode: "pinch",
        startDistance: distance,
        startView: current,
        worldCenterX: (midX - current.x) / current.zoom,
        worldCenterY: (midY - current.y) / current.zoom,
      };
    }
    if (entries.length === 1) {
      const entry = entries[0];
      if (!entry) return null;
      const current = viewRef.current;
      return {
        mode: "pan",
        pointerId: entry[0],
        startX: entry[1].x,
        startY: entry[1].y,
        originX: current.x,
        originY: current.y,
        originZoom: current.zoom,
      };
    }
    return null;
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>): void {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(PAN_IGNORE_SELECTOR)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointersRef.current.set(event.pointerId, {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail for synthetic events; pan still works while inside.
    }
    gestureRef.current = buildGestureFromPointers();
    setIsPanning(true);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>): void {
    if (!pointersRef.current.has(event.pointerId)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointersRef.current.set(event.pointerId, {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
    const gesture = gestureRef.current;
    if (!gesture) return;
    if (gesture.mode === "pan" && pointersRef.current.size === 1) {
      const point = pointersRef.current.get(gesture.pointerId);
      if (!point) return;
      applyView({
        x: gesture.originX + (point.x - gesture.startX),
        y: gesture.originY + (point.y - gesture.startY),
        zoom: gesture.originZoom,
      });
      return;
    }
    if (gesture.mode === "pinch") {
      const entries = Array.from(pointersRef.current.values());
      const a = entries[0];
      const b = entries[1];
      if (!a || !b) return;
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const distance = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nextZoom = clampBoardCanvasZoom(
        gesture.startView.zoom * (distance / gesture.startDistance),
      );
      applyView({
        zoom: nextZoom,
        x: midX - gesture.worldCenterX * nextZoom,
        y: midY - gesture.worldCenterY * nextZoom,
      });
    }
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLDivElement>): void {
    pointersRef.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore capture release failures during cancel/unmount.
      }
    }
    if (pointersRef.current.size === 0) {
      gestureRef.current = null;
      setIsPanning(false);
      return;
    }
    gestureRef.current = buildGestureFromPointers();
  }

  function zoomBy(factor: number): void {
    const current = viewRef.current;
    const currentSize = sizeRef.current;
    const nextZoom = clampBoardCanvasZoom(current.zoom * factor);
    if (Math.abs(nextZoom - current.zoom) < 0.0001) return;
    applyView(
      zoomBoardCanvasAtPoint({
        view: current,
        nextZoom,
        pointX: currentSize.width / 2,
        pointY: currentSize.height / 2,
      }),
    );
  }

  function zoomIn(): void {
    zoomBy(BOARD_CANVAS_ZOOM_STEP);
  }

  function zoomOut(): void {
    zoomBy(1 / BOARD_CANVAS_ZOOM_STEP);
  }

  function fitView(): void {
    const currentSize = sizeRef.current;
    const currentSheets = sheetsRef.current;
    if (currentSize.width <= 0 || currentSize.height <= 0 || currentSheets.length === 0) return;
    applyView(
      computeBoardCanvasFitView({
        sheets: currentSheets,
        viewportWidth: currentSize.width,
        viewportHeight: currentSize.height,
      }),
    );
  }

  const canvasStyle: BoardCssVariableStyle = {
    "--canvas-zoom": view.zoom,
    "--canvas-inv-zoom": 1 / (view.zoom > 0 ? view.zoom : 1),
    "--canvas-pan-x": `${view.x}px`,
    "--canvas-pan-y": `${view.y}px`,
  };
  const worldStyle: CSSProperties = {
    transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.zoom})`,
  };
  const pointerHandlers: BoardViewportPointerHandlers = {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerEnd,
    onPointerCancel: handlePointerEnd,
  };

  return {
    view,
    canvasStyle,
    worldStyle,
    isPanning,
    zoomPercent: Math.round(view.zoom * 100),
    canZoomIn: view.zoom < BOARD_CANVAS_MAX_ZOOM - 0.001,
    canZoomOut: view.zoom > BOARD_CANVAS_MIN_ZOOM + 0.001,
    pointerHandlers,
    zoomIn,
    zoomOut,
    fitView,
  };
}
