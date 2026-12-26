import { describe, expect, it } from "vitest";
import { filterVisibleMemoryLikers } from "./memory-likes";

const viewerId = "11111111-1111-4111-8111-111111111111";
const activeGroupMemberId = "22222222-2222-4222-8222-222222222222";
const inactiveUserId = "33333333-3333-4333-8333-333333333333";
const nonMemberUserId = "44444444-4444-4444-8444-444444444444";

const users = new Map([
  [activeGroupMemberId, { username: "mink", displayUsername: "mink", status: "active" } as const],
  [
    inactiveUserId,
    { username: "inactive_user", displayUsername: null, status: "inactive" } as const,
  ],
  [nonMemberUserId, { username: "outsider", displayUsername: null, status: "active" } as const],
  [viewerId, { username: "owner", displayUsername: "owner", status: "active" } as const],
]);

const likes = [
  { userId: viewerId, createdAt: new Date("2026-12-26T01:00:00.000Z") },
  { userId: activeGroupMemberId, createdAt: new Date("2026-12-26T02:00:00.000Z") },
  { userId: inactiveUserId, createdAt: new Date("2026-12-26T03:00:00.000Z") },
  { userId: nonMemberUserId, createdAt: new Date("2026-12-26T04:00:00.000Z") },
];

describe("filterVisibleMemoryLikers", () => {
  it("counts and names only active Family members for family-audience memories", () => {
    const result = filterVisibleMemoryLikers({
      likes,
      users,
      familyMemberUserIds: new Set([viewerId, activeGroupMemberId, inactiveUserId]),
      groupMemberUserIds: new Set(),
      audienceType: "family",
      viewerUserId: viewerId,
    });
    expect(result.count).toBe(2);
    expect(result.likedByViewer).toBe(true);
    expect(result.likedBy).toEqual([
      { userId: viewerId, username: "owner" },
      { userId: activeGroupMemberId, username: "mink" },
    ]);
  });

  it("hides likes from Family members outside the group audience", () => {
    const result = filterVisibleMemoryLikers({
      likes,
      users,
      familyMemberUserIds: new Set([viewerId, activeGroupMemberId, inactiveUserId]),
      groupMemberUserIds: new Set([activeGroupMemberId]),
      audienceType: "group",
      viewerUserId: viewerId,
    });
    expect(result.count).toBe(1);
    expect(result.likedByViewer).toBe(false);
    expect(result.likedBy).toEqual([{ userId: activeGroupMemberId, username: "mink" }]);
  });
});
