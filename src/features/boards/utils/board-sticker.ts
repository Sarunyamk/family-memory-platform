import { BOARD_STICKER_LABELS, BOARDS_CONTENT } from "../constants/boards-content";
import { BOARD_STICKER_PATHS } from "../constants/board-sticker-paths";

const STICKER_PATHS_BY_ID: Partial<Record<string, readonly string[]>> = BOARD_STICKER_PATHS;

export function resolveBoardStickerPaths(stickerAssetId: string): readonly string[] {
  return STICKER_PATHS_BY_ID[stickerAssetId] ?? BOARD_STICKER_PATHS.heart;
}

export function resolveBoardStickerLabel(stickerAssetId: string): string {
  const labels: Partial<Record<string, string>> = BOARD_STICKER_LABELS;
  const label = labels[stickerAssetId] ?? stickerAssetId;
  return `${BOARDS_CONTENT.stickerLabelPrefix}: ${label}`;
}
