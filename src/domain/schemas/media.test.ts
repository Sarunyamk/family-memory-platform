import { describe, expect, it } from "vitest";
import {
  MEDIA_LIMITS,
  isPurposeAllowedForContext,
  isVariantAllowedForMediaType,
} from "@/domain/constants/media";
import {
  initiateMediaUploadInputSchema,
  mediaAccessInputSchema,
  mediaSourceMetadataSchema,
} from "./media";

const UUID = "11111111-1111-4111-8111-111111111111";

describe("media domain schemas", () => {
  it("validates context/purpose pairs and rejects mismatches", () => {
    expect(
      initiateMediaUploadInputSchema.safeParse({
        contextType: "board",
        contextId: UUID,
        purpose: "board_object_image",
      }).success,
    ).toBe(true);
    expect(
      initiateMediaUploadInputSchema.safeParse({
        contextType: "board",
        contextId: UUID,
        purpose: "memory_scene_video",
      }).success,
    ).toBe(false);
    expect(
      initiateMediaUploadInputSchema.safeParse({
        contextType: "capsule",
        contextId: UUID,
        purpose: "capsule_content",
        declaredByteSize: 50_000_000,
        declaredMimeType: "video/mp4",
        consentAttestation: true,
        aiGenerated: false,
      }).success,
    ).toBe(true);
    expect(isPurposeAllowedForContext("member", "profile_portrait")).toBe(true);
    expect(isPurposeAllowedForContext("member", "board_object_image")).toBe(false);
  });

  it("rejects unknown fields, bad ids, and invalid declared sizes/MIME", () => {
    expect(
      initiateMediaUploadInputSchema.safeParse({
        contextType: "board",
        contextId: "not-a-uuid",
        purpose: "board_object_image",
      }).success,
    ).toBe(false);
    expect(
      initiateMediaUploadInputSchema.safeParse({
        contextType: "board",
        contextId: UUID,
        purpose: "board_object_image",
        uploadLobby: true,
      }).success,
    ).toBe(false);
    expect(
      initiateMediaUploadInputSchema.safeParse({
        contextType: "board",
        contextId: UUID,
        purpose: "board_object_image",
        declaredByteSize: 0,
      }).success,
    ).toBe(false);
    expect(
      initiateMediaUploadInputSchema.safeParse({
        contextType: "board",
        contextId: UUID,
        purpose: "board_object_image",
        declaredMimeType: "not a mime",
      }).success,
    ).toBe(false);
  });

  it("validates optional source metadata without deriving dates", () => {
    expect(mediaSourceMetadataSchema.safeParse({}).success).toBe(true);
    expect(
      mediaSourceMetadataSchema.safeParse({
        name: "  รูปวันเกิด ",
        photoDate: "2026-12-24",
        tagMemberIds: [UUID],
      }).success,
    ).toBe(true);
    expect(
      mediaSourceMetadataSchema.safeParse({
        tagMemberIds: [UUID, UUID],
      }).success,
    ).toBe(false);
    expect(mediaSourceMetadataSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(
      mediaSourceMetadataSchema.safeParse({
        photoDate: "x".repeat(MEDIA_LIMITS.sourcePhotoDateMaxLength + 1),
      }).success,
    ).toBe(false);
    expect(mediaSourceMetadataSchema.safeParse({ hidden: true }).success).toBe(false);
  });

  it("validates access variants and type/variant pairing", () => {
    for (const variant of ["primary", "thumbnail", "preview", "poster", "download"]) {
      expect(mediaAccessInputSchema.safeParse({ variant }).success).toBe(true);
    }
    expect(mediaAccessInputSchema.safeParse({ variant: "raw" }).success).toBe(false);
    expect(mediaAccessInputSchema.safeParse({ variant: "primary", extra: 1 }).success).toBe(false);
    expect(isVariantAllowedForMediaType("image", "thumbnail")).toBe(true);
    expect(isVariantAllowedForMediaType("image", "poster")).toBe(false);
    expect(isVariantAllowedForMediaType("video", "poster")).toBe(true);
    expect(isVariantAllowedForMediaType("video", "preview")).toBe(false);
  });
});
