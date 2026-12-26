import { describe, expect, it } from "vitest";
import {
  duplicateCandidatePurposesForUpload,
  isDuplicateCandidateForUpload,
  supportsDuplicateImageCheck,
  type DuplicateCandidateMediaRow,
  type DuplicateUploadRef,
} from "./media-duplicate-policy";

const FAMILY_MEMORY_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_MEMORY_ID = "99999999-9999-4999-8999-999999999999";

const profileMedia: DuplicateCandidateMediaRow = {
  type: "image",
  status: "ready",
  visibility: "visible",
  consentHold: false,
  purpose: "profile_portrait",
  upload: { contextType: "member", contextId: "member-1", purpose: "profile_portrait" },
};

const memorySceneMedia: DuplicateCandidateMediaRow = {
  type: "image",
  status: "ready",
  visibility: "visible",
  consentHold: false,
  purpose: "memory_scene_image",
  upload: {
    contextType: "memory_draft",
    contextId: FAMILY_MEMORY_ID,
    purpose: "memory_scene_image",
  },
};

const sceneUpload: DuplicateUploadRef = {
  contextType: "memory_draft",
  contextId: FAMILY_MEMORY_ID,
  purpose: "memory_scene_image",
};

const profileUpload: DuplicateUploadRef = {
  contextType: "member",
  contextId: "member-1",
  purpose: "profile_portrait",
};

describe("media duplicate policy", () => {
  it("supports profile and memory image uploads but not memory video", () => {
    expect(supportsDuplicateImageCheck(profileUpload)).toBe(true);
    expect(supportsDuplicateImageCheck(sceneUpload)).toBe(true);
    expect(
      supportsDuplicateImageCheck({
        contextType: "memory_draft",
        purpose: "memory_scene_video",
      }),
    ).toBe(false);
  });

  it("accepts profile library media for memory cover and scene targets", () => {
    expect(isDuplicateCandidateForUpload(sceneUpload, profileMedia)).toBe(true);
    expect(
      isDuplicateCandidateForUpload({ ...sceneUpload, purpose: "memory_cover" }, profileMedia),
    ).toBe(true);
    expect(isDuplicateCandidateForUpload(profileUpload, profileMedia)).toBe(true);
    expect(
      isDuplicateCandidateForUpload(profileUpload, {
        ...memorySceneMedia,
        upload: { contextType: "member", contextId: "member-1", purpose: "profile_portrait" },
        purpose: "profile_portrait",
      }),
    ).toBe(true);
  });

  it("accepts only same-memory draft media with matching source purpose", () => {
    expect(isDuplicateCandidateForUpload(sceneUpload, memorySceneMedia)).toBe(true);
    expect(
      isDuplicateCandidateForUpload(
        { ...sceneUpload, contextId: OTHER_MEMORY_ID },
        memorySceneMedia,
      ),
    ).toBe(false);
    expect(
      isDuplicateCandidateForUpload(
        { ...sceneUpload, purpose: "memory_cover" },
        {
          ...memorySceneMedia,
          purpose: "memory_cover",
          upload: {
            contextType: "memory_draft",
            contextId: FAMILY_MEMORY_ID,
            purpose: "memory_cover",
          },
        },
      ),
    ).toBe(true);
    expect(
      isDuplicateCandidateForUpload(
        { ...sceneUpload, purpose: "memory_cover" },
        {
          ...memorySceneMedia,
          purpose: "memory_scene_image",
          upload: {
            contextType: "memory_draft",
            contextId: FAMILY_MEMORY_ID,
            purpose: "memory_cover",
          },
        },
      ),
    ).toBe(false);
  });

  it("rejects hidden, consent-hold, non-ready, and video candidates", () => {
    for (const override of [
      { status: "failed" },
      { visibility: "hidden" },
      { consentHold: true },
      { type: "video" },
    ]) {
      expect(isDuplicateCandidateForUpload(sceneUpload, { ...memorySceneMedia, ...override })).toBe(
        false,
      );
    }
    expect(duplicateCandidatePurposesForUpload(sceneUpload)).toEqual([
      "profile_portrait",
      "profile_card_image",
      "memory_scene_image",
    ]);
    expect(duplicateCandidatePurposesForUpload(profileUpload)).toEqual([
      "profile_portrait",
      "profile_card_image",
    ]);
  });
});
