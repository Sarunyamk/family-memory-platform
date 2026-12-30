import { describe, expect, it } from "vitest";
import { MEDIA_LIMITS } from "@/domain/constants/media";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { validateBoardImageFile } from "./validate-board-image-file";

describe("validateBoardImageFile", () => {
  it("accepts supported image types up to the Media limit", () => {
    expect(validateBoardImageFile({ type: "image/jpeg", size: 1024 })).toEqual({ ok: true });
    expect(validateBoardImageFile({ type: "image/heic", size: 1024 })).toEqual({ ok: true });
  });

  it("rejects empty files, unsupported types, and oversized images", () => {
    expect(validateBoardImageFile({ type: "image/png", size: 0 })).toEqual({
      ok: false,
      message: BOARDS_CONTENT.mediaEmptyFile,
    });
    expect(validateBoardImageFile({ type: "image/gif", size: 100 })).toEqual({
      ok: false,
      message: BOARDS_CONTENT.mediaInvalidType,
    });
    expect(
      validateBoardImageFile({
        type: "image/png",
        size: MEDIA_LIMITS.imageInputMaxBytes + 1,
      }),
    ).toEqual({
      ok: false,
      message: BOARDS_CONTENT.mediaTooLarge,
    });
  });
});
