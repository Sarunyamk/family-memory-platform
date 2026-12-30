import { BOARD_OBJECT_LIMITS, type BoardStickerAssetId } from "@/domain/constants/board-objects";
import { BOARDS_CONTENT } from "../constants/boards-content";

export function validateBoardObjectTextInput(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return BOARDS_CONTENT.objectTextRequired;
  if (trimmed.length > BOARD_OBJECT_LIMITS.textMaxLength) {
    return BOARDS_CONTENT.objectTextTooLong;
  }
  return null;
}

export function parseBoardObjectFontSizeInput(value: string): number | null {
  const parsed = Number.parseInt(value, 10);
  if (
    !Number.isFinite(parsed) ||
    parsed < BOARD_OBJECT_LIMITS.fontSizeMin ||
    parsed > BOARD_OBJECT_LIMITS.fontSizeMax
  ) {
    return null;
  }
  return parsed;
}

export function buildBoardTextPayloadSubmission(input: {
  disabled: boolean;
  dirty: boolean;
  validationError: string | null;
  parsedSize: number | null;
  trimmed: string;
  color: string;
}): Record<string, unknown> | null {
  if (input.disabled || !input.dirty || input.validationError || input.parsedSize === null) {
    return null;
  }
  return {
    text: input.trimmed,
    color: input.color.toLowerCase(),
    fontSize: input.parsedSize,
  };
}

export function buildBoardStickyPayloadSubmission(input: {
  disabled: boolean;
  dirty: boolean;
  validationError: string | null;
  parsedSize: number | null;
  trimmed: string;
  backgroundColor: string;
  textColor: string;
}): Record<string, unknown> | null {
  if (input.disabled || !input.dirty || input.validationError || input.parsedSize === null) {
    return null;
  }
  return {
    text: input.trimmed,
    backgroundColor: input.backgroundColor.toLowerCase(),
    textColor: input.textColor.toLowerCase(),
    fontSize: input.parsedSize,
  };
}

export function buildBoardMemberTagPayloadSubmission(input: {
  disabled: boolean;
  dirty: boolean;
  memberId: string;
}): Record<string, unknown> | null {
  if (input.disabled || !input.dirty || !input.memberId) return null;
  return { memberId: input.memberId };
}

export function buildBoardStickerPayloadSubmission(input: {
  disabled: boolean;
  dirty: boolean;
  assetId: BoardStickerAssetId;
}): Record<string, unknown> | null {
  if (input.disabled || !input.dirty) return null;
  return { stickerAssetId: input.assetId };
}
