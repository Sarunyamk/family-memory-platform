import {
  BOARD_STICKER_ASSET_IDS,
  type BoardStickerAssetId,
} from "@/domain/constants/board-objects";
import type { CreateBoardObjectInput } from "@/domain/schemas/board-object";
import type { BoardObjectView } from "../types";

/**
 * Rebuilds a create-object input from a committed snapshot so Redo can
 * recreate an object after Undo of Create. Returns null when a referenced
 * Member/Media id is unavailable (caller treats it as an undo conflict).
 */
export function buildBoardObjectCreateInputFromView(
  object: BoardObjectView,
): CreateBoardObjectInput | null {
  const base = { transform: { ...object.transform }, layer: object.layer };
  if (object.type === "text") {
    return {
      type: "text",
      ...base,
      payload: {
        text: object.payload.text,
        color: object.payload.color,
        fontSize: object.payload.fontSize,
      },
    };
  }
  if (object.type === "sticky") {
    return {
      type: "sticky",
      ...base,
      payload: {
        text: object.payload.text,
        backgroundColor: object.payload.backgroundColor,
        textColor: object.payload.textColor,
        fontSize: object.payload.fontSize,
      },
    };
  }
  if (object.type === "sticker") {
    const stickerAssetId = object.payload.stickerAssetId;
    if (!(BOARD_STICKER_ASSET_IDS as readonly string[]).includes(stickerAssetId)) return null;
    return {
      type: "sticker",
      ...base,
      payload: { stickerAssetId: stickerAssetId as BoardStickerAssetId },
    };
  }
  if (object.type === "member_tag") {
    const memberId = object.payload.member.memberId;
    if (!memberId) return null;
    return { type: "member_tag", ...base, payload: { memberId } };
  }
  const mediaId = object.payload.media.placeholder ? null : object.payload.media.mediaId;
  if (!mediaId) return null;
  return {
    type: "image",
    ...base,
    payload: {
      mediaId,
      crop: object.payload.crop ? { ...object.payload.crop } : null,
    },
  };
}
