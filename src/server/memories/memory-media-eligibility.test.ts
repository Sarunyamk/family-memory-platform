import { describe, expect, it } from "vitest";
import { ApiError } from "@/server/http/api-error";
import { assertMemoryMediaEligible } from "./memory-media-eligibility";

const FAMILY_ID = "11111111-1111-4111-8111-111111111111";
const MEMORY_ID = "22222222-2222-4222-8222-222222222222";
const MEDIA_ID = "33333333-3333-4333-8333-333333333333";

type MediaRow = {
  id: string;
  familyId: string | null;
  type: "image" | "video";
  purpose: string;
  status: string;
  visibility: string;
  consentHold: boolean;
  durationSeconds: number | null;
  upload: { contextType: string; contextId: string; purpose: string | null } | null;
};

function mockDb(row: MediaRow | null) {
  return {
    media: {
      findUnique: async () => row,
    },
  } as unknown as Parameters<typeof assertMemoryMediaEligible>[0]["db"];
}

const PROFILE_MEDIA: MediaRow = {
  id: MEDIA_ID,
  familyId: FAMILY_ID,
  type: "image",
  purpose: "profile_portrait",
  status: "ready",
  visibility: "visible",
  consentHold: false,
  durationSeconds: null,
  upload: { contextType: "member", contextId: "member-1", purpose: "profile_portrait" },
};

const SAME_DRAFT_SCENE_MEDIA: MediaRow = {
  ...PROFILE_MEDIA,
  purpose: "memory_scene_image",
  upload: { contextType: "memory_draft", contextId: MEMORY_ID, purpose: "memory_scene_image" },
};

async function expectFieldError(promise: Promise<unknown>, code: string): Promise<void> {
  try {
    await promise;
    throw new Error("expected failure");
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).fieldErrors).toContainEqual(
      expect.objectContaining({ field: "mediaId", code }),
    );
  }
}

describe("memory media eligibility", () => {
  it("accepts family library profile media for cover and scene", async () => {
    await expect(
      assertMemoryMediaEligible({
        db: mockDb(PROFILE_MEDIA),
        familyId: FAMILY_ID,
        memoryId: null,
        mediaId: MEDIA_ID,
        role: "cover",
      }),
    ).resolves.toMatchObject({ id: MEDIA_ID, type: "image" });
    await expect(
      assertMemoryMediaEligible({
        db: mockDb(PROFILE_MEDIA),
        familyId: FAMILY_ID,
        memoryId: MEMORY_ID,
        mediaId: MEDIA_ID,
        role: "scene",
      }),
    ).resolves.toMatchObject({ id: MEDIA_ID, type: "image" });
  });

  it("accepts same-memory draft media and rejects other memory/cover sources", async () => {
    await expect(
      assertMemoryMediaEligible({
        db: mockDb(SAME_DRAFT_SCENE_MEDIA),
        familyId: FAMILY_ID,
        memoryId: MEMORY_ID,
        mediaId: MEDIA_ID,
        role: "scene",
      }),
    ).resolves.toMatchObject({ id: MEDIA_ID });
    await expectFieldError(
      assertMemoryMediaEligible({
        db: mockDb(SAME_DRAFT_SCENE_MEDIA),
        familyId: FAMILY_ID,
        memoryId: "99999999-9999-4999-8999-999999999999",
        mediaId: MEDIA_ID,
        role: "scene",
      }),
      "INVALID_MEDIA_SOURCE",
    );
    await expectFieldError(
      assertMemoryMediaEligible({
        db: mockDb({
          ...SAME_DRAFT_SCENE_MEDIA,
          purpose: "memory_cover",
          upload: { contextType: "memory_draft", contextId: MEMORY_ID, purpose: "memory_cover" },
        }),
        familyId: FAMILY_ID,
        memoryId: MEMORY_ID,
        mediaId: MEDIA_ID,
        role: "scene",
      }),
      "INVALID_MEDIA_SOURCE",
    );
  });

  it("enforces family, visibility, consent, readiness, and video duration", async () => {
    await expectFieldError(
      assertMemoryMediaEligible({
        db: mockDb(null),
        familyId: FAMILY_ID,
        memoryId: null,
        mediaId: MEDIA_ID,
        role: "cover",
      }),
      "INVALID_MEDIA",
    );
    await expectFieldError(
      assertMemoryMediaEligible({
        db: mockDb({ ...PROFILE_MEDIA, familyId: "other" }),
        familyId: FAMILY_ID,
        memoryId: null,
        mediaId: MEDIA_ID,
        role: "cover",
      }),
      "INVALID_MEDIA",
    );
    await expectFieldError(
      assertMemoryMediaEligible({
        db: mockDb({ ...PROFILE_MEDIA, visibility: "hidden" }),
        familyId: FAMILY_ID,
        memoryId: null,
        mediaId: MEDIA_ID,
        role: "cover",
      }),
      "MEDIA_HIDDEN",
    );
    await expectFieldError(
      assertMemoryMediaEligible({
        db: mockDb({ ...PROFILE_MEDIA, consentHold: true }),
        familyId: FAMILY_ID,
        memoryId: null,
        mediaId: MEDIA_ID,
        role: "cover",
      }),
      "MEDIA_CONSENT_HOLD",
    );
    await expectFieldError(
      assertMemoryMediaEligible({
        db: mockDb({ ...PROFILE_MEDIA, status: "failed" }),
        familyId: FAMILY_ID,
        memoryId: null,
        mediaId: MEDIA_ID,
        role: "cover",
      }),
      "MEDIA_NOT_READY",
    );
    await expectFieldError(
      assertMemoryMediaEligible({
        db: mockDb({
          ...SAME_DRAFT_SCENE_MEDIA,
          type: "video",
          purpose: "memory_scene_video",
          durationSeconds: 601,
          upload: {
            contextType: "memory_draft",
            contextId: MEMORY_ID,
            purpose: "memory_scene_video",
          },
        }),
        familyId: FAMILY_ID,
        memoryId: MEMORY_ID,
        mediaId: MEDIA_ID,
        role: "scene",
      }),
      "VIDEO_TOO_LONG",
    );
  });
});
