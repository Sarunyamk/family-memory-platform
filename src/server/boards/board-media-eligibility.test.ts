import { describe, expect, it } from "vitest";
import {
  resolveBoardImageMediaEligibility,
  type BoardImageMediaCandidate,
} from "./board-media-eligibility";

const familyId = "11111111-1111-4111-8111-111111111111";
const boardId = "22222222-2222-4222-8222-222222222222";

const profileImage: BoardImageMediaCandidate = {
  id: "33333333-3333-4333-8333-333333333333",
  familyId,
  type: "image",
  purpose: "profile_portrait",
  status: "ready",
  visibility: "visible",
  consentHold: false,
  width: 640,
  height: 800,
  upload: {
    contextType: "member",
    contextId: "44444444-4444-4444-8444-444444444444",
    purpose: "profile_portrait",
  },
};

const boardImage = (overrides: Partial<BoardImageMediaCandidate> = {}) => ({
  ...profileImage,
  id: "55555555-5555-4555-8555-555555555555",
  purpose: "board_object_image" as const,
  upload: {
    contextType: "board" as const,
    contextId: boardId,
    purpose: "board_object_image" as const,
  },
  ...overrides,
});

describe("Board image media eligibility", () => {
  it("accepts ready Family profile-library images and same-Board uploads", () => {
    expect(resolveBoardImageMediaEligibility({ media: profileImage, familyId, boardId })).toEqual({
      ok: true,
      media: {
        id: profileImage.id,
        width: 640,
        height: 800,
        aspectRatio: 0.8,
      },
    });
    expect(
      resolveBoardImageMediaEligibility({
        media: boardImage(),
        familyId,
        boardId,
      }),
    ).toMatchObject({ ok: true, media: { aspectRatio: 0.8 } });
  });

  it("rejects missing, other-family, non-image, and non-Family sources", () => {
    expect(resolveBoardImageMediaEligibility({ media: null, familyId, boardId })).toEqual({
      ok: false,
      code: "INVALID_MEDIA_SOURCE",
    });
    expect(
      resolveBoardImageMediaEligibility({
        media: { ...profileImage, familyId: "other-family" },
        familyId,
        boardId,
      }),
    ).toEqual({ ok: false, code: "INVALID_MEDIA_SOURCE" });
    expect(
      resolveBoardImageMediaEligibility({
        media: { ...profileImage, type: "video" },
        familyId,
        boardId,
      }),
    ).toEqual({ ok: false, code: "INVALID_MEDIA_TYPE" });
    expect(
      resolveBoardImageMediaEligibility({
        media: { ...profileImage, purpose: "memory_cover" },
        familyId,
        boardId,
      }),
    ).toEqual({ ok: false, code: "INVALID_MEDIA_SOURCE" });
    expect(
      resolveBoardImageMediaEligibility({
        media: {
          ...profileImage,
          upload: {
            contextType: "memory_draft",
            contextId: "memory",
            purpose: "profile_portrait",
          },
        },
        familyId,
        boardId,
      }),
    ).toEqual({ ok: false, code: "INVALID_MEDIA_SOURCE" });
    expect(
      resolveBoardImageMediaEligibility({
        media: boardImage({
          upload: {
            contextType: "board",
            contextId: "66666666-6666-4666-8666-666666666666",
            purpose: "board_object_image",
          },
        }),
        familyId,
        boardId,
      }),
    ).toEqual({ ok: false, code: "INVALID_MEDIA_SOURCE" });
  });

  it("reports hidden, consent-hold, and not-ready states before use", () => {
    expect(
      resolveBoardImageMediaEligibility({
        media: { ...profileImage, visibility: "hidden" },
        familyId,
        boardId,
      }),
    ).toEqual({ ok: false, code: "MEDIA_HIDDEN" });
    expect(
      resolveBoardImageMediaEligibility({
        media: { ...profileImage, consentHold: true },
        familyId,
        boardId,
      }),
    ).toEqual({ ok: false, code: "MEDIA_CONSENT_HOLD" });
    expect(
      resolveBoardImageMediaEligibility({
        media: { ...profileImage, status: "processing" },
        familyId,
        boardId,
      }),
    ).toEqual({ ok: false, code: "MEDIA_NOT_READY" });
    expect(
      resolveBoardImageMediaEligibility({
        media: { ...profileImage, width: null, height: null },
        familyId,
        boardId,
      }),
    ).toEqual({
      ok: true,
      media: { id: profileImage.id, width: null, height: null, aspectRatio: null },
    });
  });
});
