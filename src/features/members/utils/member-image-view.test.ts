import { describe, expect, it } from "vitest";
import { buildMemberCardView } from "./build-member-card-view";
import { buildMemberProfileDetailView } from "./build-member-profile-detail-view";
import type { MemberProfileSource } from "../types";

const BASE: MemberProfileSource = {
  memberId: "m1",
  nickname: "สมชาย",
  alias: null,
  birthYear: 2480,
  birthYearUnknown: false,
  birthMonth: 1,
  birthDay: null,
  deathYear: null,
  lifeStatus: "living",
  occupation: null,
  hobbies: null,
  catchphrase: null,
  bio: null,
  likes: null,
  dislikes: null,
  lifeBookColor: null,
  effectiveGeneration: 1,
  computedGeneration: 1,
  hasOverride: false,
  generationConflict: false,
  ownerLinked: false,
  profileRevision: 4,
  portrait: { mediaId: "media-portrait", placeholder: false, reason: null },
  cardImage: { mediaId: null, placeholder: true, reason: "not_ready" },
  displayImage: { source: "portrait", mediaId: "media-portrait" },
};

describe("member image view projection", () => {
  it("shows a ready display image instead of the initial placeholder", () => {
    const card = buildMemberCardView(BASE);
    expect(card.displayImage).toEqual({
      source: "portrait",
      mediaId: "media-portrait",
      isPlaceholder: false,
      reason: null,
    });
  });

  it("falls back to a placeholder when no display media is eligible", () => {
    const hidden = buildMemberCardView({
      ...BASE,
      portrait: { mediaId: null, placeholder: true, reason: "hidden" },
      displayImage: { source: "placeholder", mediaId: null },
    });
    expect(hidden.displayImage).toEqual({
      source: "placeholder",
      mediaId: null,
      isPlaceholder: true,
      reason: "hidden",
    });
  });

  it("keeps slot media ids and revision for profile editing", () => {
    const profile = buildMemberProfileDetailView(BASE);
    expect(profile.portraitMediaId).toBe("media-portrait");
    expect(profile.cardImageMediaId).toBeNull();
    expect(profile.profileRevision).toBe(4);
    expect(profile.displayImage.mediaId).toBe("media-portrait");
  });
});
