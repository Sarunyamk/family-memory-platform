import { describe, expect, it } from "vitest";
import {
  BOARD_OBJECT_LIMITS,
  BOARD_STICKY_BACKGROUND_PALETTE,
  BOARD_STICKY_TEXT_PALETTE,
  BOARD_TEXT_COLOR_PALETTE,
} from "@/domain/constants/board-objects";
import { BOARDS_CONTENT } from "../constants/boards-content";
import {
  buildBoardMemberTagPayloadSubmission,
  buildBoardStickerPayloadSubmission,
  buildBoardStickyPayloadSubmission,
  buildBoardTextPayloadSubmission,
  parseBoardObjectFontSizeInput,
  validateBoardObjectTextInput,
} from "./board-object-form-validation";

describe("board object form validation", () => {
  it("validates text length and required input", () => {
    expect(validateBoardObjectTextInput("   ")).toBe(BOARDS_CONTENT.objectTextRequired);
    expect(validateBoardObjectTextInput("ก".repeat(BOARD_OBJECT_LIMITS.textMaxLength + 1))).toBe(
      BOARDS_CONTENT.objectTextTooLong,
    );
    expect(validateBoardObjectTextInput("ความทรงจำ")).toBeNull();
  });

  it("parses font sizes within the allowed integer range", () => {
    expect(parseBoardObjectFontSizeInput("8")).toBe(BOARD_OBJECT_LIMITS.fontSizeMin);
    expect(parseBoardObjectFontSizeInput("256")).toBe(BOARD_OBJECT_LIMITS.fontSizeMax);
    expect(parseBoardObjectFontSizeInput("32")).toBe(32);
    expect(parseBoardObjectFontSizeInput("7")).toBeNull();
    expect(parseBoardObjectFontSizeInput("257")).toBeNull();
    expect(parseBoardObjectFontSizeInput("abc")).toBeNull();
  });

  it("builds text payload submissions only for valid dirty enabled forms", () => {
    const payload = buildBoardTextPayloadSubmission({
      disabled: false,
      dirty: true,
      validationError: null,
      parsedSize: 28,
      trimmed: "ข้อความ",
      color: BOARD_TEXT_COLOR_PALETTE[1].value.toUpperCase(),
    });
    expect(payload).toEqual({
      text: "ข้อความ",
      color: BOARD_TEXT_COLOR_PALETTE[1].value,
      fontSize: 28,
    });
    expect(
      buildBoardTextPayloadSubmission({
        disabled: true,
        dirty: true,
        validationError: null,
        parsedSize: 28,
        trimmed: "ข้อความ",
        color: BOARD_TEXT_COLOR_PALETTE[0].value,
      }),
    ).toBeNull();
    expect(
      buildBoardTextPayloadSubmission({
        disabled: false,
        dirty: false,
        validationError: null,
        parsedSize: 28,
        trimmed: "ข้อความ",
        color: BOARD_TEXT_COLOR_PALETTE[0].value,
      }),
    ).toBeNull();
    expect(
      buildBoardTextPayloadSubmission({
        disabled: false,
        dirty: true,
        validationError: BOARDS_CONTENT.objectTextRequired,
        parsedSize: 28,
        trimmed: "",
        color: BOARD_TEXT_COLOR_PALETTE[0].value,
      }),
    ).toBeNull();
    expect(
      buildBoardTextPayloadSubmission({
        disabled: false,
        dirty: true,
        validationError: null,
        parsedSize: null,
        trimmed: "ข้อความ",
        color: BOARD_TEXT_COLOR_PALETTE[0].value,
      }),
    ).toBeNull();
  });

  it("builds sticky payload submissions only for valid dirty enabled forms", () => {
    const payload = buildBoardStickyPayloadSubmission({
      disabled: false,
      dirty: true,
      validationError: null,
      parsedSize: 24,
      trimmed: "โน้ต",
      backgroundColor: BOARD_STICKY_BACKGROUND_PALETTE[1].value.toUpperCase(),
      textColor: BOARD_STICKY_TEXT_PALETTE[0].value.toUpperCase(),
    });
    expect(payload).toEqual({
      text: "โน้ต",
      backgroundColor: BOARD_STICKY_BACKGROUND_PALETTE[1].value,
      textColor: BOARD_STICKY_TEXT_PALETTE[0].value,
      fontSize: 24,
    });
    expect(
      buildBoardStickyPayloadSubmission({
        disabled: false,
        dirty: true,
        validationError: null,
        parsedSize: null,
        trimmed: "โน้ต",
        backgroundColor: BOARD_STICKY_BACKGROUND_PALETTE[0].value,
        textColor: BOARD_STICKY_TEXT_PALETTE[0].value,
      }),
    ).toBeNull();
    expect(
      buildBoardStickyPayloadSubmission({
        disabled: false,
        dirty: false,
        validationError: null,
        parsedSize: 24,
        trimmed: "โน้ต",
        backgroundColor: BOARD_STICKY_BACKGROUND_PALETTE[0].value,
        textColor: BOARD_STICKY_TEXT_PALETTE[0].value,
      }),
    ).toBeNull();
  });

  it("builds member tag and sticker submissions with guards", () => {
    expect(
      buildBoardMemberTagPayloadSubmission({
        disabled: false,
        dirty: true,
        memberId: "member-1",
      }),
    ).toEqual({ memberId: "member-1" });
    expect(
      buildBoardMemberTagPayloadSubmission({ disabled: false, dirty: true, memberId: "" }),
    ).toBeNull();
    expect(
      buildBoardMemberTagPayloadSubmission({
        disabled: true,
        dirty: true,
        memberId: "member-1",
      }),
    ).toBeNull();
    expect(
      buildBoardMemberTagPayloadSubmission({
        disabled: false,
        dirty: false,
        memberId: "member-1",
      }),
    ).toBeNull();

    expect(
      buildBoardStickerPayloadSubmission({ disabled: false, dirty: true, assetId: "star" }),
    ).toEqual({ stickerAssetId: "star" });
    expect(
      buildBoardStickerPayloadSubmission({ disabled: false, dirty: false, assetId: "star" }),
    ).toBeNull();
    expect(
      buildBoardStickerPayloadSubmission({ disabled: true, dirty: true, assetId: "star" }),
    ).toBeNull();
  });
});
