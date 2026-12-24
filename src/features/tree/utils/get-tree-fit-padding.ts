export type TreeFitPadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

const NARROW_MAX_WIDTH = 639;

/**
 * Pixel insets that keep fit-view cards clear of the floating hint, right-side
 * controls, and the bottom edge. React Flow treats numeric padding as pixels.
 */
export function getTreeFitPadding(): TreeFitPadding {
  const isNarrow = typeof window !== "undefined" && window.innerWidth <= NARROW_MAX_WIDTH;
  return isNarrow
    ? { top: 76, right: 14, bottom: 68, left: 14 }
    : { top: 56, right: 78, bottom: 18, left: 24 };
}
