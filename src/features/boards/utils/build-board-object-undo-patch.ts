import type { BoardObjectView } from "../types";

export type BoardObjectUndoKind = "transform" | "payload" | "lock";

export type BoardObjectUndoPatch = {
  transform?: BoardObjectView["transform"];
  payload?: Record<string, unknown>;
  locked?: boolean;
};

/** Builds the inverse PATCH body fields for the supported undoable object actions. */
export function buildBoardObjectUndoPatch(
  kind: BoardObjectUndoKind,
  target: BoardObjectView,
): BoardObjectUndoPatch | null {
  if (kind === "transform") {
    return { transform: { ...target.transform } };
  }
  if (kind === "lock") {
    return { locked: target.locked };
  }
  if (target.type === "image") {
    return {
      payload: {
        crop: target.payload.crop ? { ...target.payload.crop } : null,
      },
    };
  }
  if (target.type === "text") {
    return {
      payload: {
        text: target.payload.text,
        color: target.payload.color,
        fontSize: target.payload.fontSize,
      },
    };
  }
  if (target.type === "sticky") {
    return {
      payload: {
        text: target.payload.text,
        backgroundColor: target.payload.backgroundColor,
        textColor: target.payload.textColor,
        fontSize: target.payload.fontSize,
      },
    };
  }
  if (target.type === "member_tag") {
    const memberId = target.payload.member.memberId;
    if (!memberId) return null;
    return { payload: { memberId } };
  }
  if (target.type === "sticker") {
    return { payload: { stickerAssetId: target.payload.stickerAssetId } };
  }
  return null;
}
