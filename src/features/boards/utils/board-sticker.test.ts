import { describe, expect, it } from "vitest";
import { BOARD_STICKER_LABELS, BOARDS_CONTENT } from "../constants/boards-content";
import { BOARD_STICKER_PATHS } from "../constants/board-sticker-paths";
import { resolveBoardStickerLabel, resolveBoardStickerPaths } from "./board-sticker";

describe("board sticker catalog helpers", () => {
  it("resolves known sticker geometry and Thai labels", () => {
    expect(resolveBoardStickerPaths("star")).toEqual(BOARD_STICKER_PATHS.star);
    expect(resolveBoardStickerLabel("cake")).toBe(
      `${BOARDS_CONTENT.stickerLabelPrefix}: ${BOARD_STICKER_LABELS.cake}`,
    );
  });

  it("falls back safely for an unknown sticker id", () => {
    expect(resolveBoardStickerPaths("not-a-sticker")).toEqual(BOARD_STICKER_PATHS.heart);
    expect(resolveBoardStickerLabel("not-a-sticker")).toBe(
      `${BOARDS_CONTENT.stickerLabelPrefix}: not-a-sticker`,
    );
  });
});
