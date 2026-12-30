import { BOARD_OBJECT_LIMITS } from "@/domain/constants/board-objects";
import type { BoardObjectTransform } from "../types";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Centers a fixed-size new object on the sheet, clamping it to the sheet box. */
export function buildDefaultBoardObjectTransform(params: {
  sheetWidth: number;
  sheetHeight: number;
  width: number;
  height: number;
  rotation?: number;
}): BoardObjectTransform {
  const sheetWidth = Math.max(1, params.sheetWidth);
  const sheetHeight = Math.max(1, params.sheetHeight);
  const width = Math.min(Math.max(BOARD_OBJECT_LIMITS.minSize, params.width), sheetWidth);
  const height = Math.min(Math.max(BOARD_OBJECT_LIMITS.minSize, params.height), sheetHeight);
  return {
    x: round2((sheetWidth - width) / 2),
    y: round2((sheetHeight - height) / 2),
    width: round2(width),
    height: round2(height),
    rotation: params.rotation ?? 0,
  };
}
