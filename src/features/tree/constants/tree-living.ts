/**
 * Living Tree visual/motion constants (M6.1/M6.2, ADR-0128).
 * Geometry is shared between the SVG tree layer and member medallion nodes.
 */
export const TREE_LIVING = {
  trunkStrokeWidth: 11.5,
  minBranchWidth: 3.2,
  partnerStrokeWidth: 5.2,
  leafBudgetMax: 1200,
  leafBudgetMedium: 800,
  leafBudgetLarge: 600,
  leafSpacingRich: 58,
  leafSpacingMedium: 96,
  leafSpacingLarge: 140,
  leafFallCount: 9,
  leafFallDurationMs: 1500,
  branchBaseDelayMs: 420,
  partnerBranchBaseDelayMs: 240,
  branchRowStaggerMs: 300,
  branchGroupStaggerMs: 55,
  branchChildStaggerMs: 28,
  maxBranchDelayMs: 2100,
  branchDurationMs: 640,
  stemDurationMs: 700,
  arrivalBranchDelayMs: 120,
  arrivalBranchDurationMs: 620,
  arrivalHeartDelayMs: 220,
  heartDelayOffsetMs: 200,
} as const;
