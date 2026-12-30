import { BOARD_LIMITS } from "@/domain/constants/boards";

export type BoardSheetRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

const PLACEMENT_GAP = 96;
const PLACEMENT_MARGIN = 64;
const MAX_SEARCH_RADIUS = 12;

function clampSheetCoordinate(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sheetsOverlap(
  candidate: BoardSheetRect,
  existing: readonly BoardSheetRect[],
  margin: number,
): boolean {
  return existing.some(
    (sheet) =>
      candidate.x < sheet.x + sheet.width + margin &&
      candidate.x + candidate.width > sheet.x - margin &&
      candidate.y < sheet.y + sheet.height + margin &&
      candidate.y + candidate.height > sheet.y - margin,
  );
}

function placeJitter(gx: number, gy: number, width: number, height: number): [number, number] {
  const seed =
    ((gx * 73856093) ^ (gy * 19349663) ^ Math.round(width * 31) ^ Math.round(height * 17)) >>> 0;
  return [(seed % 97) - 48, ((seed >>> 9) % 81) - 40];
}

/**
 * Picks a deterministic, non-overlapping world position for a new board sheet
 * near the existing family cluster. Uses a spiral of generous grid steps plus
 * a small deterministic scatter offset so the family canvas stays organic
 * without stacking new sheets on top of older ones.
 */
export function findOpenBoardSheetPosition(params: {
  sheets: readonly BoardSheetRect[];
  width: number;
  height: number;
}): { x: number; y: number } {
  const { sheets, width, height } = params;
  if (sheets.length === 0) return { x: 0, y: 0 };
  const stepX = width + PLACEMENT_GAP;
  const stepY = height + PLACEMENT_GAP;
  for (let radius = 0; radius <= MAX_SEARCH_RADIUS; radius += 1) {
    for (let gx = -radius; gx <= radius; gx += 1) {
      for (let gy = -radius; gy <= radius; gy += 1) {
        if (Math.max(Math.abs(gx), Math.abs(gy)) !== radius) continue;
        const [jitterX, jitterY] = placeJitter(gx, gy, width, height);
        const candidate: BoardSheetRect = {
          x: clampSheetCoordinate(
            Math.round(gx * stepX + jitterX),
            BOARD_LIMITS.sheetXMin,
            BOARD_LIMITS.sheetXMax,
          ),
          y: clampSheetCoordinate(
            Math.round(gy * stepY + jitterY),
            BOARD_LIMITS.sheetYMin,
            BOARD_LIMITS.sheetYMax,
          ),
          width,
          height,
        };
        if (!sheetsOverlap(candidate, sheets, PLACEMENT_MARGIN)) {
          return { x: candidate.x, y: candidate.y };
        }
      }
    }
  }
  const rightMost = sheets.reduce(
    (max, sheet) => Math.max(max, sheet.x + sheet.width),
    -BOARD_LIMITS.sheetXMax,
  );
  return {
    x: clampSheetCoordinate(
      Math.round(rightMost + PLACEMENT_GAP),
      BOARD_LIMITS.sheetXMin,
      BOARD_LIMITS.sheetXMax,
    ),
    y: clampSheetCoordinate(0, BOARD_LIMITS.sheetYMin, BOARD_LIMITS.sheetYMax),
  };
}
