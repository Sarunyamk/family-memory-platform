import { describe, expect, it } from "vitest";
import {
  boardMediaUploadInputSchema,
  boardObjectCropSchema,
  boardObjectPayloadUpdateSchemaForType,
  boardObjectReactionInputSchema,
  boardObjectTransformPatchSchema,
  boardObjectTransformSchema,
  createBoardObjectInputSchema,
  deleteBoardObjectInputSchema,
  replaceBoardObjectMediaInputSchema,
  setBoardObjectLayerInputSchema,
  updateBoardObjectInputSchema,
} from "./board-object";

const mediaId = "11111111-1111-4111-8111-111111111111";
const memberId = "22222222-2222-4222-8222-222222222222";
const transform = { x: 10, y: 20, width: 320, height: 240, rotation: 15 };

describe("board object schemas", () => {
  it("accepts all five object types with strict payloads", () => {
    expect(
      createBoardObjectInputSchema.parse({
        type: "image",
        transform,
        layer: 2,
        payload: { mediaId, crop: { x: 0.1, y: 0.2, width: 0.5, height: 0.6 } },
      }),
    ).toMatchObject({ type: "image", layer: 2 });
    expect(
      createBoardObjectInputSchema.parse({
        type: "image",
        transform,
        payload: { mediaId, crop: null },
      }),
    ).toEqual({ type: "image", transform, payload: { mediaId, crop: null } });
    expect(
      createBoardObjectInputSchema.parse({
        type: "text",
        transform,
        payload: { text: "  สวัสดี\nครอบครัว  ", color: "#AABBCC", fontSize: 24 },
      }),
    ).toEqual({
      type: "text",
      transform,
      payload: { text: "สวัสดี\nครอบครัว", color: "#aabbcc", fontSize: 24 },
    });
    expect(
      createBoardObjectInputSchema.parse({
        type: "sticky",
        transform,
        payload: {
          text: "โน้ต",
          backgroundColor: "#FFF7CC",
          textColor: "#112233",
          fontSize: 18,
        },
      }),
    ).toMatchObject({
      type: "sticky",
      payload: { backgroundColor: "#fff7cc", textColor: "#112233" },
    });
    expect(
      createBoardObjectInputSchema.parse({
        type: "member_tag",
        transform,
        payload: { memberId },
      }),
    ).toMatchObject({ type: "member_tag", payload: { memberId } });
    expect(
      createBoardObjectInputSchema.parse({
        type: "sticker",
        transform,
        payload: { stickerAssetId: "heart" },
      }),
    ).toMatchObject({ type: "sticker", payload: { stickerAssetId: "heart" } });
  });

  it("rejects invalid type payloads, unknown fields, colors, text, font sizes, layers", () => {
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "text",
        transform,
        payload: { text: "x", color: "red", fontSize: 16 },
      }),
    ).toThrow();
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "text",
        transform,
        payload: { text: "   ", color: "#000000", fontSize: 16 },
      }),
    ).toThrow();
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "text",
        transform,
        payload: { text: "x".repeat(2001), color: "#000000", fontSize: 16 },
      }),
    ).toThrow();
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "text",
        transform,
        payload: { text: "a\u0000b", color: "#000000", fontSize: 16 },
      }),
    ).toThrow();
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "text",
        transform,
        payload: { text: "x", color: "#000000", fontSize: 7 },
      }),
    ).toThrow();
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "text",
        transform,
        payload: { text: "x", color: "#000000", fontSize: 257 },
      }),
    ).toThrow();
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "sticker",
        transform,
        payload: { stickerAssetId: "imported-paid-pack" },
      }),
    ).toThrow();
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "image",
        transform,
        payload: { mediaId, extra: true },
      }),
    ).toThrow();
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "text",
        transform,
        layer: 1_000_000_001,
        payload: { text: "x", color: "#000000", fontSize: 16 },
      }),
    ).toThrow();
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "text",
        transform: { ...transform, rotation: 361 },
        payload: { text: "x", color: "#000000", fontSize: 16 },
      }),
    ).toThrow();
    expect(() =>
      createBoardObjectInputSchema.parse({
        type: "text",
        transform: { ...transform, width: 15 },
        payload: { text: "x", color: "#000000", fontSize: 16 },
      }),
    ).toThrow();
  });

  it("validates crop rectangles and partial transform patches", () => {
    expect(boardObjectCropSchema.parse({ x: 0, y: 0, width: 1, height: 1 })).toEqual({
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    });
    expect(() => boardObjectCropSchema.parse({ x: 0.6, y: 0, width: 0.5, height: 1 })).toThrow();
    expect(() => boardObjectCropSchema.parse({ x: 0, y: 0.8, width: 1, height: 0.3 })).toThrow();
    expect(() => boardObjectCropSchema.parse({ x: 0, y: 0, width: 0.001, height: 1 })).toThrow();
    expect(boardObjectTransformSchema.parse(transform)).toEqual(transform);
    expect(boardObjectTransformPatchSchema.parse({ rotation: -45 })).toEqual({
      rotation: -45,
    });
    expect(() => boardObjectTransformPatchSchema.parse({})).toThrow();
    expect(() => boardObjectTransformPatchSchema.parse({ extra: 1 })).toThrow();
  });

  it("validates update, lock, delete, layer, replace, reaction and upload bodies", () => {
    expect(
      updateBoardObjectInputSchema.parse({
        expectedObjectRevision: 2,
        transform: { x: 5 },
        payload: { crop: null },
      }),
    ).toEqual({
      expectedObjectRevision: 2,
      transform: { x: 5 },
      payload: { crop: null },
    });
    expect(
      updateBoardObjectInputSchema.parse({
        expectedObjectRevision: 1,
        locked: true,
      }),
    ).toEqual({ expectedObjectRevision: 1, locked: true });
    expect(
      updateBoardObjectInputSchema.parse({
        expectedObjectRevision: 4,
        layer: -3,
      }),
    ).toEqual({ expectedObjectRevision: 4, layer: -3 });
    expect(() => updateBoardObjectInputSchema.parse({ expectedObjectRevision: 1 })).toThrow();
    expect(() =>
      updateBoardObjectInputSchema.parse({
        expectedObjectRevision: 1,
        locked: false,
        transform: { x: 1 },
      }),
    ).toThrow();
    expect(() =>
      updateBoardObjectInputSchema.parse({
        expectedObjectRevision: 1,
        locked: false,
        layer: 2,
      }),
    ).toThrow();
    expect(() =>
      updateBoardObjectInputSchema.parse({
        expectedObjectRevision: 1,
        layer: 1_000_000_001,
      }),
    ).toThrow();
    expect(() =>
      updateBoardObjectInputSchema.parse({
        expectedObjectRevision: 1,
        payload: ["not", "an", "object"],
      }),
    ).toThrow();
    expect(() =>
      updateBoardObjectInputSchema.parse({
        expectedObjectRevision: 1,
        extra: true,
      }),
    ).toThrow();

    expect(deleteBoardObjectInputSchema.parse({ expectedObjectRevision: 3 })).toEqual({
      expectedObjectRevision: 3,
    });
    expect(
      setBoardObjectLayerInputSchema.parse({
        expectedObjectRevision: 3,
        position: "front",
      }),
    ).toEqual({ expectedObjectRevision: 3, position: "front" });
    expect(() =>
      setBoardObjectLayerInputSchema.parse({
        expectedObjectRevision: 3,
        position: "forward",
      }),
    ).toThrow();
    expect(
      replaceBoardObjectMediaInputSchema.parse({
        mediaId,
        expectedObjectRevision: 4,
      }),
    ).toEqual({ mediaId, expectedObjectRevision: 4 });
    expect(boardObjectReactionInputSchema.parse({ reaction: "dislike" })).toEqual({
      reaction: "dislike",
    });
    expect(() => boardObjectReactionInputSchema.parse({ reaction: "love" })).toThrow();
    expect(
      boardMediaUploadInputSchema.parse({
        purpose: "board_object_image",
        declaredByteSize: 1234,
        consentAttestation: true,
      }),
    ).toMatchObject({ purpose: "board_object_image", declaredByteSize: 1234 });
    expect(() => boardMediaUploadInputSchema.parse({ purpose: "profile_portrait" })).toThrow();
    expect(() =>
      boardMediaUploadInputSchema.parse({
        purpose: "board_object_image",
        extra: true,
      }),
    ).toThrow();
  });

  it("validates type-specific payload patches per object type", () => {
    const image = boardObjectPayloadUpdateSchemaForType("image");
    expect(image.parse({ crop: null })).toEqual({ crop: null });
    expect(() => image.parse({})).toThrow();
    expect(() => image.parse({ mediaId })).toThrow();
    const text = boardObjectPayloadUpdateSchemaForType("text");
    expect(text.parse({ color: "#ABCDEF" })).toEqual({ color: "#abcdef" });
    expect(() => text.parse({})).toThrow();
    expect(() => text.parse({ backgroundColor: "#ffffff" })).toThrow();
    const sticky = boardObjectPayloadUpdateSchemaForType("sticky");
    expect(sticky.parse({ backgroundColor: "#FFFFFF" })).toEqual({
      backgroundColor: "#ffffff",
    });
    expect(() => sticky.parse({ color: "#ffffff" })).toThrow();
    const memberTag = boardObjectPayloadUpdateSchemaForType("member_tag");
    expect(memberTag.parse({ memberId })).toEqual({ memberId });
    expect(() => memberTag.parse({ nickname: "x" })).toThrow();
    const sticker = boardObjectPayloadUpdateSchemaForType("sticker");
    expect(sticker.parse({ stickerAssetId: "star" })).toEqual({
      stickerAssetId: "star",
    });
    expect(() => sticker.parse({})).toThrow();
    expect(() => sticker.parse({ stickerAssetId: "custom" })).toThrow();
  });
});
