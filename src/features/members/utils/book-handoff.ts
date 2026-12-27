import type { CardToBookRect } from "./card-to-book-intent";

/** Keeps the cover-handoff flight duration aligned across hook and tests. */
export const BOOK_HANDOFF_DURATION_MS = 420;
/** Maximum extra wait for smooth scrolling to settle before opening the book. */
export const BOOK_HANDOFF_SCROLL_SETTLE_MAX_MS = 900;

export type BookHandoffRect = CardToBookRect;

export type BookHandoffMode = "morph" | "open-scroll" | "focus-scroll" | "unhandled";

export type BookHandoffFrame = {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
};

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

export function isValidBookHandoffRect(
  rect: BookHandoffRect | null | undefined,
): rect is BookHandoffRect {
  if (!rect) return false;
  return (
    [rect.left, rect.top, rect.width, rect.height].every(
      (value) => typeof value === "number" && Number.isFinite(value),
    ) &&
    rect.width > 0 &&
    rect.height > 0
  );
}

export function toBookHandoffRect(
  rect: { left: number; top: number; width: number; height: number } | null | undefined,
): BookHandoffRect | null {
  if (!rect) return null;
  const candidate: BookHandoffRect = {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
  return isValidBookHandoffRect(candidate) ? candidate : null;
}

export function clampBookHandoffProgress(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  return Math.min(elapsedMs / BOOK_HANDOFF_DURATION_MS, 1);
}

export function easeBookHandoffProgress(progress: number): number {
  if (!Number.isFinite(progress)) return 0;
  const clamped = Math.min(Math.max(progress, 0), 1);
  return 1 - (1 - clamped) ** 3;
}

/**
 * Chooses how the profile card CTA should reach the Life Book: a continuous
 * card-to-cover morph when a closed reader cover and source rect exist,
 * otherwise a scroll/focus fallback (reduced motion jumps and opens instantly).
 */
export function resolveBookHandoffMode(params: {
  reduceMotion: boolean;
  isBookOpen: boolean;
  hasValidSource: boolean;
  hasReader: boolean;
  hasCover: boolean;
}): BookHandoffMode {
  if (!params.hasReader) return "unhandled";
  if (params.isBookOpen) return "focus-scroll";
  if (params.reduceMotion || !params.hasValidSource || !params.hasCover) return "open-scroll";
  return "morph";
}

/**
 * Builds the fixed-overlay transform that moves and scales the source card
 * surface onto the live Life Book cover rect.
 */
export function buildBookHandoffFrame(params: {
  sourceRect: BookHandoffRect;
  targetRect: BookHandoffRect;
  progress: number;
}): BookHandoffFrame | null {
  const { sourceRect, targetRect, progress } = params;
  if (!isValidBookHandoffRect(sourceRect) || !isValidBookHandoffRect(targetRect)) return null;
  const eased = easeBookHandoffProgress(progress);
  const left = lerp(sourceRect.left, targetRect.left, eased);
  const top = lerp(sourceRect.top, targetRect.top, eased);
  const width = lerp(sourceRect.width, targetRect.width, eased);
  const height = lerp(sourceRect.height, targetRect.height, eased);
  return {
    x: round(left),
    y: round(top),
    scaleX: round(width / sourceRect.width),
    scaleY: round(height / sourceRect.height),
  };
}
