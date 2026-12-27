export type LifeBookTurnDirection = "next" | "prev" | null;

/** Resolves the page-curl direction when moving between Life Book pages. */
export function resolveLifeBookTurnDirection(
  fromIndex: number,
  toIndex: number,
): LifeBookTurnDirection {
  if (toIndex > fromIndex) return "next";
  if (toIndex < fromIndex) return "prev";
  return null;
}
