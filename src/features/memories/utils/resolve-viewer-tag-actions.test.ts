import { describe, expect, it } from "vitest";
import { resolveViewerTagActions } from "./resolve-viewer-tag-actions";

const OWNED = [
  { memberId: "member-tagged", nickname: "มิ้น" },
  { memberId: "member-blocked", nickname: "ชว" },
  { memberId: "member-free", nickname: "สมปอง" },
];

describe("resolveViewerTagActions", () => {
  it("offers self-untag only for owned Members shown as tagged", () => {
    const result = resolveViewerTagActions({
      ownedMembers: OWNED,
      visibleTagMemberIds: ["member-tagged", "someone-else"],
      guards: [],
    });
    expect(result.selfUntagMembers).toEqual([{ memberId: "member-tagged", nickname: "มิ้น" }]);
    expect(result.pendingTagConsents).toEqual([]);
  });

  it("lists pending consent only while a re-tag is still blocked", () => {
    const earlier = new Date("2026-12-25T00:00:00.000Z");
    const result = resolveViewerTagActions({
      ownedMembers: OWNED,
      visibleTagMemberIds: ["member-tagged"],
      guards: [
        { memberId: "member-blocked", selfUntaggedAt: earlier, reconsentedAt: null },
        { memberId: "member-tagged", selfUntaggedAt: earlier, reconsentedAt: earlier },
      ],
    });
    expect(result.pendingTagConsents).toEqual([{ memberId: "member-blocked", nickname: "ชว" }]);
  });
});
