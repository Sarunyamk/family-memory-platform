import { describe, expect, it } from "vitest";
import {
  projectMemoryMedia,
  projectPublishedEditionView,
  type MemoryMediaProjectionRow,
  type PublishedEditionProjectionInput,
} from "./memory-published-view";

const familyId = "22222222-2222-4222-8222-222222222222";
const memoryId = "11111111-1111-4111-8111-111111111111";
const creatorUserId = "33333333-3333-4333-8333-333333333333";
const mediaId = "44444444-4444-4444-8444-444444444444";
const sceneId = "55555555-5555-4555-8555-555555555555";
const activeMemberId = "66666666-6666-4666-8666-666666666666";
const inactiveMemberId = "77777777-7777-4777-8777-777777777777";

const readyMedia: MemoryMediaProjectionRow = {
  id: mediaId,
  familyId,
  type: "image",
  status: "ready",
  visibility: "visible",
  consentHold: false,
};

describe("projectMemoryMedia", () => {
  it("projects ready visible media and placeholders for unavailable media", () => {
    expect(projectMemoryMedia(readyMedia, familyId)).toEqual({
      mediaId,
      placeholder: false,
      reason: null,
    });
    expect(projectMemoryMedia({ ...readyMedia, visibility: "hidden" }, familyId)).toEqual({
      mediaId: null,
      placeholder: true,
      reason: "hidden",
    });
    expect(projectMemoryMedia({ ...readyMedia, consentHold: true }, familyId)).toEqual({
      mediaId: null,
      placeholder: true,
      reason: "consent_hold",
    });
    expect(projectMemoryMedia({ ...readyMedia, status: "processing" }, familyId)).toEqual({
      mediaId: null,
      placeholder: true,
      reason: "not_ready",
    });
    expect(projectMemoryMedia({ ...readyMedia, familyId: "other" }, familyId)).toEqual({
      mediaId: null,
      placeholder: true,
      reason: "not_ready",
    });
    expect(projectMemoryMedia(null, familyId)).toEqual({
      mediaId: null,
      placeholder: true,
      reason: "not_ready",
    });
  });
});

describe("projectPublishedEditionView", () => {
  it("projects the snapshot with first-scene cover fallback and active tags only", () => {
    const publishedAt = new Date("2026-12-26T00:00:00.000Z");
    const edition: PublishedEditionProjectionInput = {
      memoryId,
      publishedRevision: 2,
      title: "ทริปเชียงใหม่",
      description: "ความทรงจำดีดี",
      eventPrecision: "year",
      eventYear: 2567,
      eventMonth: null,
      eventDay: null,
      category: "travel",
      theme: "polaroid",
      format: "scene",
      audienceType: "family",
      audienceGroupId: null,
      coverMediaId: null,
      tagMemberIds: [activeMemberId, inactiveMemberId],
      publishedAt,
      updatedAt: publishedAt,
      scenes: [
        {
          id: sceneId,
          position: 0,
          mediaId,
          text: "ภาพแรก",
        },
      ],
    };
    const view = projectPublishedEditionView({
      edition,
      memory: {
        id: memoryId,
        familyId,
        creatorUserId,
        status: "published",
        statusRevision: 3,
      },
      mediaById: new Map([[mediaId, readyMedia]]),
      activeTagMemberIds: new Set([activeMemberId]),
    });
    expect(view.title).toBe("ทริปเชียงใหม่");
    expect(view.status).toBe("published");
    expect(view.archived).toBe(false);
    expect(view.publishedRevision).toBe(2);
    expect(view.tagMemberIds).toEqual([activeMemberId]);
    expect(view.coverMedia).toEqual({ mediaId, placeholder: false, reason: null });
    expect(view.scenes).toEqual([
      {
        sceneId,
        position: 0,
        mediaType: "image",
        text: "ภาพแรก",
        media: { mediaId, placeholder: false, reason: null },
      },
    ]);
  });
});
