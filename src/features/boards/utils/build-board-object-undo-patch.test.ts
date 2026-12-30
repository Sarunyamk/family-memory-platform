import { describe, expect, it } from "vitest";
import {
  BOARD_STICKY_BACKGROUND_PALETTE,
  BOARD_STICKY_TEXT_PALETTE,
  BOARD_TEXT_COLOR_PALETTE,
} from "@/domain/constants/board-objects";
import type { BoardObjectView } from "../types";
import { buildBoardObjectUndoPatch } from "./build-board-object-undo-patch";

const textColor = BOARD_TEXT_COLOR_PALETTE[1].value;
const stickyBackground = BOARD_STICKY_BACKGROUND_PALETTE[1].value;
const stickyTextColor = BOARD_STICKY_TEXT_PALETTE[0].value;

const base = {
  objectId: "11111111-1111-4111-8111-111111111111",
  boardId: "22222222-2222-4222-8222-222222222222",
  creatorUserId: "33333333-3333-4333-8333-333333333333",
  creator: { userId: "33333333-3333-4333-8333-333333333333", displayName: "owner" },
  transform: { x: 10, y: 20, width: 300, height: 120, rotation: 15 },
  layer: 1,
  locked: true,
  revision: 3,
  createdAt: "2026-12-30T00:00:00.000Z",
  updatedAt: "2026-12-30T00:00:00.000Z",
};

const reactions = {
  objectId: base.objectId,
  viewerReaction: null,
  likeCount: 0,
  dislikeCount: 0,
  likedBy: [],
  dislikedBy: [],
};

describe("buildBoardObjectUndoPatch", () => {
  it("restores transforms and lock states", () => {
    const text = {
      ...base,
      type: "text",
      payload: { text: "hello", color: textColor, fontSize: 28 },
      reactions,
    } as BoardObjectView;
    expect(buildBoardObjectUndoPatch("transform", text)).toEqual({
      transform: { ...base.transform },
    });
    expect(buildBoardObjectUndoPatch("lock", text)).toEqual({ locked: true });
    expect(buildBoardObjectUndoPatch("layer", text)).toEqual({ layer: 1 });
  });

  it("restores image crop payloads", () => {
    const image = {
      ...base,
      type: "image",
      payload: {
        media: {
          mediaId: "44444444-4444-4444-8444-444444444444",
          placeholder: false,
          reason: null,
          width: 640,
          height: 800,
        },
        crop: { x: 0.1, y: 0.2, width: 0.6, height: 0.5 },
      },
      reactions,
    } as BoardObjectView;
    expect(buildBoardObjectUndoPatch("payload", image)).toEqual({
      payload: { crop: { x: 0.1, y: 0.2, width: 0.6, height: 0.5 } },
    });
    const uncropped = {
      ...image,
      payload: { ...image.payload, crop: null },
    } as BoardObjectView;
    expect(buildBoardObjectUndoPatch("payload", uncropped)).toEqual({
      payload: { crop: null },
    });
  });

  it("builds type-specific payload patches", () => {
    const text = {
      ...base,
      type: "text",
      payload: { text: "hello", color: textColor, fontSize: 28 },
      reactions,
    } as BoardObjectView;
    expect(buildBoardObjectUndoPatch("payload", text)).toEqual({
      payload: { text: "hello", color: textColor, fontSize: 28 },
    });

    const sticky = {
      ...base,
      type: "sticky",
      payload: {
        text: "note",
        backgroundColor: stickyBackground,
        textColor: stickyTextColor,
        fontSize: 24,
      },
      reactions,
    } as BoardObjectView;
    expect(buildBoardObjectUndoPatch("payload", sticky)).toEqual({
      payload: {
        text: "note",
        backgroundColor: stickyBackground,
        textColor: stickyTextColor,
        fontSize: 24,
      },
    });

    const sticker = {
      ...base,
      type: "sticker",
      payload: { stickerAssetId: "star" },
      reactions: null,
    } as BoardObjectView;
    expect(buildBoardObjectUndoPatch("payload", sticker)).toEqual({
      payload: { stickerAssetId: "star" },
    });
  });

  it("returns null for deleted member tags", () => {
    const deletedMember = {
      ...base,
      type: "member_tag",
      payload: {
        member: {
          memberId: null,
          nickname: null,
          alias: null,
          image: null,
          placeholder: true,
          reason: "deleted",
        },
      },
      reactions,
    } as BoardObjectView;
    expect(buildBoardObjectUndoPatch("payload", deletedMember)).toBeNull();
  });

  it("restores a member tag member id", () => {
    const memberTag = {
      ...base,
      type: "member_tag",
      payload: {
        member: {
          memberId: "44444444-4444-4444-8444-444444444444",
          nickname: "mink",
          alias: null,
          image: null,
          placeholder: false,
          reason: null,
        },
      },
      reactions,
    } as BoardObjectView;
    expect(buildBoardObjectUndoPatch("payload", memberTag)).toEqual({
      payload: { memberId: "44444444-4444-4444-8444-444444444444" },
    });
  });
});
