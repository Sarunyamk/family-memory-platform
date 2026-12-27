"use client";

import { useEffect, type RefObject } from "react";
import {
  computeMascotPointerGazeOffset,
  isMascotPointerGazePointerType,
  resolveMascotPointerGazeAnchor,
} from "./mascot-pointer-gaze";

const MASCOT_GAZE_ATTRIBUTE = "data-mascot-gaze";
const GAZE_X_PROPERTY = "--attee-gaze-x";
const GAZE_Y_PROPERTY = "--attee-gaze-y";

export type UseMascotPointerGazeParams = {
  active: boolean;
  enabled: boolean;
  reduceMotion: boolean;
  containerRef: RefObject<HTMLElement | null>;
};

/**
 * Pointer-aware eye gaze for idle/longIdle mascots: mouse movement sets a
 * bounded CSS offset (≤4 SVG units), overriding the scripted `att-e-gaze`
 * animation until the pointer leaves, a non-mouse pointer takes over, the
 * mascot scrolls offscreen, or the tab is hidden. Touch and reduced motion
 * keep the scripted/static gaze.
 */
export function useMascotPointerGaze({
  active,
  enabled,
  reduceMotion,
  containerRef,
}: UseMascotPointerGazeParams): void {
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    let frame: number | null = null;
    let driven = false;
    let pendingX = 0;
    let pendingY = 0;

    const clear = (): void => {
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
      driven = false;
      node.removeAttribute(MASCOT_GAZE_ATTRIBUTE);
      node.style.removeProperty(GAZE_X_PROPERTY);
      node.style.removeProperty(GAZE_Y_PROPERTY);
    };

    if (!active || !enabled || reduceMotion) {
      clear();
      return clear;
    }

    const apply = (): void => {
      frame = null;
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        clear();
        return;
      }
      const anchor = resolveMascotPointerGazeAnchor(rect);
      const offset = computeMascotPointerGazeOffset({
        centerX: anchor.x,
        centerY: anchor.y,
        pointerX: pendingX,
        pointerY: pendingY,
      });
      driven = true;
      node.setAttribute(MASCOT_GAZE_ATTRIBUTE, "pointer");
      node.style.setProperty(GAZE_X_PROPERTY, `${offset.x.toFixed(2)}px`);
      node.style.setProperty(GAZE_Y_PROPERTY, `${offset.y.toFixed(2)}px`);
    };

    const schedule = (clientX: number, clientY: number): void => {
      pendingX = clientX;
      pendingY = clientY;
      if (frame === null) {
        frame = window.requestAnimationFrame(apply);
      }
    };

    const handlePointerMove = (event: PointerEvent): void => {
      if (!isMascotPointerGazePointerType(event.pointerType)) {
        if (driven || frame !== null) clear();
        return;
      }
      schedule(event.clientX, event.clientY);
    };

    const handlePointerDown = (event: PointerEvent): void => {
      if (!isMascotPointerGazePointerType(event.pointerType) && (driven || frame !== null)) {
        clear();
      }
    };

    const handleMouseOut = (event: MouseEvent): void => {
      if (event.relatedTarget === null && (driven || frame !== null)) {
        clear();
      }
    };

    const handleWindowBlur = (): void => {
      if (driven || frame !== null) clear();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("mouseout", handleMouseOut);
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("mouseout", handleMouseOut);
      window.removeEventListener("blur", handleWindowBlur);
      clear();
    };
  }, [active, containerRef, enabled, reduceMotion]);
}
