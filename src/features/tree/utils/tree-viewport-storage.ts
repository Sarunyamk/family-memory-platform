import type { Viewport } from "@xyflow/react";
import { TREE_MOTION_DURATION_MS, TREE_STORAGE_PREFIX } from "../constants/tree-display";

const MIN_STORED_ZOOM = 0.2;
const MAX_STORED_ZOOM = 1.8;

export function getTreeStorageScopeKey(context: {
  rootContext: "family" | "group";
  groupContext: string | null;
}): string {
  return context.rootContext === "group" && context.groupContext
    ? `group:${context.groupContext}`
    : "family";
}

function viewportStorageKey(familyId: string, scopeKey: string): string {
  return `${TREE_STORAGE_PREFIX}${familyId}:${scopeKey}`;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Reads the last viewport saved on this device only; malformed data is ignored. */
export function readStoredTreeViewport(familyId: string, scopeKey = "family"): Viewport | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(viewportStorageKey(familyId, scopeKey));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Record<string, unknown>;
    const x = candidate.x;
    const y = candidate.y;
    const zoom = candidate.zoom;
    if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(zoom)) return null;
    if (zoom < MIN_STORED_ZOOM || zoom > MAX_STORED_ZOOM) return null;
    return { x, y, zoom };
  } catch {
    return null;
  }
}

/** Saves zoom/pan for this device; storage errors never block tree use. */
export function saveStoredTreeViewport(
  familyId: string,
  viewport: Viewport,
  scopeKey = "family",
): void {
  if (typeof window === "undefined") return;
  if (
    !isFiniteNumber(viewport.x) ||
    !isFiniteNumber(viewport.y) ||
    !isFiniteNumber(viewport.zoom)
  ) {
    return;
  }
  try {
    window.localStorage.setItem(viewportStorageKey(familyId, scopeKey), JSON.stringify(viewport));
  } catch {
    // Private mode or full storage: keep the in-memory viewport only.
  }
}

export function getTreeMotionDuration(): number {
  if (typeof window === "undefined") return 0;
  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return reduceMotion ? 0 : TREE_MOTION_DURATION_MS;
}
