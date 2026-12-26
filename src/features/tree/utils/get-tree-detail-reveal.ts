const DETAIL_REVEAL_MIN_ZOOM = 0.55;
const DETAIL_REVEAL_MAX_ZOOM = 0.85;
const DETAIL_SHIFT_PX = 4;

/** Maps viewport zoom to a continuous 0..1 detail reveal factor. */
export function getTreeDetailReveal(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  if (zoom <= DETAIL_REVEAL_MIN_ZOOM) return 0;
  if (zoom >= DETAIL_REVEAL_MAX_ZOOM) return 1;
  return (zoom - DETAIL_REVEAL_MIN_ZOOM) / (DETAIL_REVEAL_MAX_ZOOM - DETAIL_REVEAL_MIN_ZOOM);
}

/** Small vertical settle offset (px) while secondary card details fade in. */
export function getTreeDetailShiftPx(zoom: number): number {
  return Math.round((1 - getTreeDetailReveal(zoom)) * DETAIL_SHIFT_PX * 100) / 100;
}
