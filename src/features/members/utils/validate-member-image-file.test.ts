import { describe, expect, it } from "vitest";
import { MEDIA_LIMITS } from "@/domain/constants/media";
import { validateMemberImageFile } from "./validate-member-image-file";

describe("validateMemberImageFile", () => {
  it("accepts supported image types under the input size limit", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]) {
      expect(validateMemberImageFile({ type, size: 1024 })).toEqual({ ok: true });
    }
    expect(
      validateMemberImageFile({ type: "IMAGE/JPEG", size: MEDIA_LIMITS.imageInputMaxBytes }),
    ).toEqual({ ok: true });
  });

  it("rejects empty, non-image, and oversized files before upload", () => {
    expect(validateMemberImageFile({ type: "image/jpeg", size: 0 })).toEqual({
      ok: false,
      message: "ไม่พบไฟล์รูปภาพที่เลือก",
    });
    expect(validateMemberImageFile({ type: "application/pdf", size: 1024 })).toEqual({
      ok: false,
      message: "รองรับเฉพาะไฟล์ JPEG, PNG, WebP, HEIC หรือ HEIF เท่านั้น",
    });
    expect(
      validateMemberImageFile({
        type: "image/jpeg",
        size: MEDIA_LIMITS.imageInputMaxBytes + 1,
      }),
    ).toEqual({ ok: false, message: "รูปต้องมีขนาดไม่เกิน 20MB" });
  });
});
