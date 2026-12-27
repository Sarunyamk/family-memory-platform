export const MASCOT_POINTER_GAZE_MAX_SVG_UNITS = 4;
export const MASCOT_POINTER_GAZE_FULL_DISTANCE_PX = 220;

const MASCOT_GAZE_ANCHOR_X_RATIO = 150 / 300;
const MASCOT_GAZE_ANCHOR_Y_RATIO = 160 / 420;

export type MascotPointerGazeRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type MascotPointerGazePoint = {
  x: number;
  y: number;
};

export type MascotPointerGazeOffsetInput = {
  centerX: number;
  centerY: number;
  pointerX: number;
  pointerY: number;
  maxOffset?: number;
  fullDistancePx?: number;
};

function clampValue(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// Truncate toward center so 2-decimal CSS offsets never round past the clamp.
function roundOffset(value: number): number {
  return Math.trunc(value * 100) / 100;
}

/**
 * Uses the eye line (160/420 of the SVG viewBox) as the gaze anchor so the
 * pupils look toward the pointer from where the eyes actually sit.
 */
export function resolveMascotPointerGazeAnchor(
  rect: MascotPointerGazeRect,
): MascotPointerGazePoint {
  return {
    x: rect.left + rect.width * MASCOT_GAZE_ANCHOR_X_RATIO,
    y: rect.top + rect.height * MASCOT_GAZE_ANCHOR_Y_RATIO,
  };
}

/**
 * Maps a pointer position to a bounded pupil offset in SVG user units. The
 * offset grows with distance and radially clamps to maxOffset (default 4), so
 * neither axis can exceed ±4 or move more than 4 units from center.
 */
export function computeMascotPointerGazeOffset({
  centerX,
  centerY,
  pointerX,
  pointerY,
  maxOffset = MASCOT_POINTER_GAZE_MAX_SVG_UNITS,
  fullDistancePx = MASCOT_POINTER_GAZE_FULL_DISTANCE_PX,
}: MascotPointerGazeOffsetInput): MascotPointerGazePoint {
  const deltaX = pointerX - centerX;
  const deltaY = pointerY - centerY;
  const distance = Math.hypot(deltaX, deltaY);
  const safeMax = Number.isFinite(maxOffset) && maxOffset > 0 ? maxOffset : 0;
  const safeFullDistance =
    Number.isFinite(fullDistancePx) && fullDistancePx > 0 ? fullDistancePx : 1;
  if (!Number.isFinite(distance) || distance <= 0 || safeMax === 0) {
    return { x: 0, y: 0 };
  }
  const magnitude = Math.min(safeMax, (distance / safeFullDistance) * safeMax);
  const offsetX = clampValue((deltaX / distance) * magnitude, -safeMax, safeMax);
  const offsetY = clampValue((deltaY / distance) * magnitude, -safeMax, safeMax);
  return { x: roundOffset(offsetX), y: roundOffset(offsetY) };
}

/** Pointer-aware gaze only follows real mouse pointers; touch/stylus keep scripted gaze. */
export function isMascotPointerGazePointerType(pointerType: string): boolean {
  return pointerType === "mouse";
}
