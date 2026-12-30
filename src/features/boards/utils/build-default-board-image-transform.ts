import { BOARD_OBJECT_LIMITS } from "@/domain/constants/board-objects";
import type { BoardObjectTransform } from "../types";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Centers a newly added image inside the sheet while preserving source aspect
 * ratio. Uses up to 55% of sheet width/height; respects the API minimum object
 * size and keeps the result inside the sheet for the server bounds guard.
 */
export function buildDefaultBoardImageTransform(params: {
  sheetWidth: number;
  sheetHeight: number;
  mediaWidth: number | null;
  mediaHeight: number | null;
}): BoardObjectTransform {
  const { sheetWidth, sheetHeight, mediaWidth, mediaHeight } = params;
  const aspectRatio =
    mediaWidth !== null && mediaHeight !== null && mediaWidth > 0 && mediaHeight > 0
      ? mediaWidth / mediaHeight
      : 1;
  const maxWidth = Math.max(BOARD_OBJECT_LIMITS.minSize, sheetWidth * 0.55);
  const maxHeight = Math.max(BOARD_OBJECT_LIMITS.minSize, sheetHeight * 0.55);
  let width = aspectRatio >= 1 ? Math.min(maxWidth, maxHeight * aspectRatio) : maxWidth;
  let height = width / aspectRatio;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspectRatio;
  }
  if (width < BOARD_OBJECT_LIMITS.minSize) {
    width = BOARD_OBJECT_LIMITS.minSize;
    height = width / aspectRatio;
  }
  if (height < BOARD_OBJECT_LIMITS.minSize) {
    height = BOARD_OBJECT_LIMITS.minSize;
    width = height * aspectRatio;
  }
  width = Math.min(width, Math.max(BOARD_OBJECT_LIMITS.minSize, sheetWidth));
  height = Math.min(height, Math.max(BOARD_OBJECT_LIMITS.minSize, sheetHeight));
  const roundedWidth = round2(width);
  const roundedHeight = round2(height);
  const x = round2(Math.max(0, (sheetWidth - roundedWidth) / 2));
  const y = round2(Math.max(0, (sheetHeight - roundedHeight) / 2));
  return { x, y, width: roundedWidth, height: roundedHeight, rotation: 0 };
}
