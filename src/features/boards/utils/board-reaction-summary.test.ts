import { describe, expect, it } from "vitest";
import type { BoardObjectView } from "../types";
import {
  buildBoardObjectReactionBadge,
  buildBoardReactionSummaryLines,
} from "./board-reaction-summary";

function textObject(objectId: string, likeCount: number, dislikeCount: number): BoardObjectView {
  return {
    objectId,
    boardId: "board-1",
    creatorUserId: "user-1",
    creator: { userId: "user-1", displayName: "Owner" },
    type: "text",
    transform: { x: 0, y: 0, width: 200, height: 80, rotation: 0 },
    layer: 1,
    locked: false,
    revision: 1,
    createdAt: "2026-12-29T00:00:00.000Z",
    updatedAt: "2026-12-29T00:00:00.000Z",
    payload: { text: "สวัสดี", color: "#ffffff", fontSize: 32 },
    reactions: {
      objectId,
      viewerReaction: null,
      likeCount,
      dislikeCount,
      likedBy: likeCount > 0 ? [{ userId: "user-2", displayName: "มะลิ" }] : [],
      dislikedBy: dislikeCount > 0 ? [{ userId: "user-3", displayName: "สมชาย" }] : [],
    },
  };
}

function stickerObject(): BoardObjectView {
  return {
    objectId: "sticker-1",
    boardId: "board-1",
    creatorUserId: "user-1",
    creator: { userId: "user-1", displayName: "Owner" },
    type: "sticker",
    transform: { x: 0, y: 0, width: 100, height: 100, rotation: 0 },
    layer: 2,
    locked: false,
    revision: 1,
    createdAt: "2026-12-29T00:00:00.000Z",
    updatedAt: "2026-12-29T00:00:00.000Z",
    payload: { stickerAssetId: "heart" },
    reactions: null,
  };
}

describe("board reaction summary helpers", () => {
  it("returns null for stickers and objects without reactions", () => {
    expect(buildBoardObjectReactionBadge(stickerObject())).toBeNull();
    expect(buildBoardObjectReactionBadge(textObject("o0", 0, 0))).toBeNull();
  });

  it("formats counts and accessible names for read-only previews", () => {
    const withReactions = textObject("o1", 2, 1);
    expect(buildBoardObjectReactionBadge(withReactions)).toEqual({
      text: "ถูกใจ 2 · ไม่ถูกใจ 1",
      ariaLabel: "ถูกใจ: มะลิ · ไม่ถูกใจ: สมชาย",
    });
    expect(
      buildBoardReactionSummaryLines([withReactions, stickerObject(), textObject("o2", 0, 0)]),
    ).toEqual(["ข้อความ: ถูกใจ 2 · ไม่ถูกใจ 1 (ถูกใจ: มะลิ; ไม่ถูกใจ: สมชาย)"]);
  });
});
