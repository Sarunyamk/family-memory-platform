import type { CSSProperties, MouseEvent } from "react";

const CARD_TO_BOOK_STORAGE_PREFIX = "our-roots:card-to-book:";

/** Keeps the shared-element duration in sync with the CSS transition. */
export const CARD_TO_BOOK_DURATION_MS = 360;
/** A stored source rect is consumed once and expires to avoid stale flights. */
export const CARD_TO_BOOK_INTENT_TTL_MS = 30_000;

export type CardToBookRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type TreeCardToBookIntent = {
  sourceRect: CardToBookRect;
  capturedAt: number;
};

function storageKey(familyId: string, memberId: string): string {
  return `${CARD_TO_BOOK_STORAGE_PREFIX}${familyId}:${memberId}`;
}

function isFiniteRect(rect: CardToBookRect): boolean {
  return (
    [rect.left, rect.top, rect.width, rect.height].every(
      (value) => typeof value === "number" && Number.isFinite(value),
    ) &&
    rect.width > 0 &&
    rect.height > 0
  );
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Stores the tree card's viewport rect for the next profile page mount. */
export function storeTreeCardToBookIntent(params: {
  familyId: string;
  memberId: string;
  sourceRect: CardToBookRect;
  capturedAt?: number;
}): void {
  const { familyId, memberId, sourceRect, capturedAt = Date.now() } = params;
  if (typeof window === "undefined" || !isFiniteRect(sourceRect)) return;
  try {
    window.sessionStorage.setItem(
      storageKey(familyId, memberId),
      JSON.stringify({
        sourceRect: {
          left: round(sourceRect.left),
          top: round(sourceRect.top),
          width: round(sourceRect.width),
          height: round(sourceRect.height),
        },
        capturedAt,
      } satisfies TreeCardToBookIntent),
    );
  } catch {
    // Storage can be unavailable; the profile page falls back to its normal entrance.
  }
}

/**
 * Captures the selected member's Family Tree card when it is visible in the
 * viewport. Offscreen/hidden cards skip capture so the target uses fallback.
 */
export function captureTreeCardToBookIntent(params: {
  familyId: string;
  memberId: string;
}): boolean {
  const { familyId, memberId } = params;
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  const card = document.querySelector(`.react-flow__node[data-id="${memberId}"] .our-tree-card`);
  if (!card) return false;
  const rect = card.getBoundingClientRect();
  if (!(rect.width > 0 && rect.height > 0)) return false;
  // Keep the offscreen card's position when the user scrolled down to the
  // detail panel, but clamp its center to the viewport edge so the flight
  // starts from the nearest visible edge instead of far outside the screen.
  const centerX = Math.min(Math.max(rect.left + rect.width / 2, 0), window.innerWidth);
  const centerY = Math.min(Math.max(rect.top + rect.height / 2, 0), window.innerHeight);
  storeTreeCardToBookIntent({
    familyId,
    memberId,
    sourceRect: {
      left: centerX - rect.width / 2,
      top: centerY - rect.height / 2,
      width: rect.width,
      height: rect.height,
    },
  });
  return true;
}

/** Reads and removes the one-shot intent if it is valid and fresh. */
export function consumeTreeCardToBookIntent(params: {
  familyId: string;
  memberId: string;
  now?: number;
}): TreeCardToBookIntent | null {
  const { familyId, memberId, now = Date.now() } = params;
  if (typeof window === "undefined") return null;
  const key = storageKey(familyId, memberId);
  let raw: string | null = null;
  try {
    raw = window.sessionStorage.getItem(key);
    window.sessionStorage.removeItem(key);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Record<string, unknown>;
    if (typeof candidate.capturedAt !== "number" || !Number.isFinite(candidate.capturedAt)) {
      return null;
    }
    if (
      now - candidate.capturedAt > CARD_TO_BOOK_INTENT_TTL_MS ||
      candidate.capturedAt > now + 1000
    ) {
      return null;
    }
    if (typeof candidate.sourceRect !== "object" || candidate.sourceRect === null) return null;
    const source = candidate.sourceRect as Record<string, unknown>;
    const sourceRect: CardToBookRect = {
      left: Number(source.left),
      top: Number(source.top),
      width: Number(source.width),
      height: Number(source.height),
    };
    if (!isFiniteRect(sourceRect)) return null;
    return { sourceRect, capturedAt: candidate.capturedAt };
  } catch {
    return null;
  }
}

/**
 * Computes the FLIP inverse transform that places the target card over the
 * source tree-card viewport rect before it settles into its final layout.
 */
export function buildCardToBookStartStyle(params: {
  sourceRect: CardToBookRect;
  targetRect: CardToBookRect;
}): CSSProperties | null {
  const { sourceRect, targetRect } = params;
  if (!isFiniteRect(sourceRect) || !isFiniteRect(targetRect)) return null;
  const scaleX = sourceRect.width / targetRect.width;
  const scaleY = sourceRect.height / targetRect.height;
  const dx = sourceRect.left + sourceRect.width / 2 - (targetRect.left + targetRect.width / 2);
  const dy = sourceRect.top + sourceRect.height / 2 - (targetRect.top + targetRect.height / 2);
  if (![dx, dy, scaleX, scaleY].every(Number.isFinite)) return null;
  if (
    Math.abs(dx) < 1 &&
    Math.abs(dy) < 1 &&
    Math.abs(scaleX - 1) < 0.02 &&
    Math.abs(scaleY - 1) < 0.02
  ) {
    return null;
  }
  return {
    transform: `translate(${round(dx)}px, ${round(dy)}px) scale(${round(scaleX)}, ${round(scaleY)})`,
    opacity: 0.78,
  };
}

/**
 * Click handler for the tree profile link: captures the source card only for
 * a plain left click in the current tab; modifier/middle clicks keep native
 * browser behavior and use the fallback entrance in a new tab.
 */
export function handleTreeCardProfileLinkClick(
  event: MouseEvent<HTMLAnchorElement>,
  params: { familyId: string; memberId: string },
): void {
  const plainLeftClick =
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    !event.defaultPrevented;
  if (!plainLeftClick) return;
  captureTreeCardToBookIntent(params);
}
