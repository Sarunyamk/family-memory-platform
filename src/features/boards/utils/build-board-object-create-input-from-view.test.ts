import { describe, expect, it } from "vitest";
import type { BoardObjectView } from "../types";
import { buildBoardObjectCreateInputFromView } from "./build-board-object-create-input-from-view";

const base = {
  boardId: "22222222-2222-4222-8222-222222222222",
  creatorUserId: "33333333-3333-4333-8333-333333333333",
  creator: { userId: "33333333-3333-4333-8333-333333333333", displayName: "owner" },
  transform: { x: 10, y: 20, width: 100, height: 60, rotation: 5 },
  layer: 3,
  locked: false,
  revision: 2,
  createdAt: "2026-12-30T00:00:00.000Z",
  updatedAt: "2026-12-30T00:00:00.000Z",
};

const reactions = {
  objectId: "11111111-1111-4111-8111-111111111111",
  viewerReaction: null,
  likeCount: 0,
  dislikeCount: 0,
  likedBy: [],
  dislikedBy: [],
};

describe("buildBoardObjectCreateInputFromView", () => {
  it("rebuilds create inputs for text, sticky, sticker, image and member tag", () => {
    expect(
      buildBoardObjectCreateInputFromView({
        ...base,
        objectId: "11111111-1111-4111-8111-111111111111",
        type: "text",
        payload: { text: "hello", color: "#223a30", fontSize: 24 },
        reactions,
      } as BoardObjectView),
    ).toEqual({
      type: "text",
      transform: base.transform,
      layer: 3,
      payload: { text: "hello", color: "#223a30", fontSize: 24 },
    });
    expect(
      buildBoardObjectCreateInputFromView({
        ...base,
        objectId: "11111111-1111-4111-8111-111111111112",
        type: "sticky",
        payload: {
          text: "note",
          backgroundColor: "#fff2dc",
          textColor: "#223a30",
          fontSize: 20,
        },
        reactions,
      } as BoardObjectView),
    ).toMatchObject({ type: "sticky", layer: 3 });
    expect(
      buildBoardObjectCreateInputFromView({
        ...base,
        objectId: "11111111-1111-4111-8111-111111111113",
        type: "sticker",
        payload: { stickerAssetId: "star" },
        reactions: null,
      } as BoardObjectView),
    ).toEqual({
      type: "sticker",
      transform: base.transform,
      layer: 3,
      payload: { stickerAssetId: "star" },
    });
    expect(
      buildBoardObjectCreateInputFromView({
        ...base,
        objectId: "11111111-1111-4111-8111-111111111114",
        type: "image",
        payload: {
          media: {
            mediaId: "44444444-4444-4444-8444-444444444444",
            placeholder: false,
            reason: null,
            width: 640,
            height: 800,
          },
          crop: { x: 0.1, y: 0.1, width: 0.6, height: 0.6 },
        },
        reactions,
      } as BoardObjectView),
    ).toEqual({
      type: "image",
      transform: base.transform,
      layer: 3,
      payload: {
        mediaId: "44444444-4444-4444-8444-444444444444",
        crop: { x: 0.1, y: 0.1, width: 0.6, height: 0.6 },
      },
    });
    expect(
      buildBoardObjectCreateInputFromView({
        ...base,
        objectId: "11111111-1111-4111-8111-111111111115",
        type: "member_tag",
        payload: {
          member: {
            memberId: "55555555-5555-4555-8555-555555555555",
            nickname: "มิ้น",
            alias: null,
            image: null,
            placeholder: false,
            reason: null,
          },
        },
        reactions,
      } as BoardObjectView),
    ).toEqual({
      type: "member_tag",
      transform: base.transform,
      layer: 3,
      payload: { memberId: "55555555-5555-4555-8555-555555555555" },
    });
  });

  it("returns null when placeholder media/member cannot be referenced", () => {
    expect(
      buildBoardObjectCreateInputFromView({
        ...base,
        objectId: "11111111-1111-4111-8111-111111111116",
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
      } as BoardObjectView),
    ).toBeNull();
    expect(
      buildBoardObjectCreateInputFromView({
        ...base,
        objectId: "11111111-1111-4111-8111-111111111117",
        type: "image",
        payload: {
          media: {
            mediaId: null,
            placeholder: true,
            reason: "hidden",
            width: null,
            height: null,
          },
          crop: null,
        },
        reactions,
      } as BoardObjectView),
    ).toBeNull();
  });
});
