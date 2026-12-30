import { BOARD_LIMITS } from "@/domain/constants/boards";

export function clampBoardSheetWidth(value: number): number {
  return Math.min(
    BOARD_LIMITS.sheetWidthMax,
    Math.max(BOARD_LIMITS.sheetWidthMin, Math.round(value)),
  );
}

export function clampBoardSheetHeight(value: number): number {
  return Math.min(
    BOARD_LIMITS.sheetHeightMax,
    Math.max(BOARD_LIMITS.sheetHeightMin, Math.round(value)),
  );
}

/** Bottom-right corner drag: delta pixels convert to world units via zoom. */
export function resizeBoardSheetByDelta(params: {
  width: number;
  height: number;
  deltaX: number;
  deltaY: number;
  zoom: number;
}): { width: number; height: number } {
  const zoom = params.zoom > 0 ? params.zoom : 1;
  return {
    width: clampBoardSheetWidth(params.width + params.deltaX / zoom),
    height: clampBoardSheetHeight(params.height + params.deltaY / zoom),
  };
}

/** Keyboard alternative: Right/Left grows/shrinks width, Down/Up grows/shrinks height. */
export function resizeBoardSheetByKeyboard(params: {
  width: number;
  height: number;
  key: string;
  step: number;
}): { width: number; height: number } | null {
  if (params.key === "ArrowRight") {
    return { width: clampBoardSheetWidth(params.width + params.step), height: params.height };
  }
  if (params.key === "ArrowLeft") {
    return { width: clampBoardSheetWidth(params.width - params.step), height: params.height };
  }
  if (params.key === "ArrowDown") {
    return { width: params.width, height: clampBoardSheetHeight(params.height + params.step) };
  }
  if (params.key === "ArrowUp") {
    return { width: params.width, height: clampBoardSheetHeight(params.height - params.step) };
  }
  return null;
}
