import { describe, expect, it } from "vitest";
import { summarizeBoardObjectReactions } from "./board-object-reactions";

const objectId = "11111111-1111-4111-8111-111111111111";

describe("board object reaction visibility", () => {
  it("counts and names only active Users who are current Family members", () => {
    const summary = summarizeBoardObjectReactions({
      objectId,
      reactions: [
        {
          objectId,
          userId: "viewer",
          reaction: "like",
          createdAt: new Date("2026-12-29T01:00:00.000Z"),
        },
        {
          objectId,
          userId: "active-member",
          reaction: "dislike",
          createdAt: new Date("2026-12-29T02:00:00.000Z"),
        },
        {
          objectId,
          userId: "removed-member",
          reaction: "like",
          createdAt: new Date("2026-12-29T03:00:00.000Z"),
        },
        {
          objectId,
          userId: "inactive-user",
          reaction: "like",
          createdAt: new Date("2026-12-29T04:00:00.000Z"),
        },
      ],
      users: new Map([
        ["viewer", { username: "mink", displayUsername: "Mink", status: "active" }],
        ["active-member", { username: null, displayUsername: "Display Only", status: "active" }],
        ["removed-member", { username: "gone", displayUsername: "Gone", status: "active" }],
        ["inactive-user", { username: "sleep", displayUsername: "Sleep", status: "inactive" }],
      ]),
      familyMemberUserIds: new Set(["viewer", "active-member", "inactive-user"]),
      viewerUserId: "viewer",
    });
    expect(summary).toEqual({
      objectId,
      viewerReaction: "like",
      likeCount: 1,
      dislikeCount: 1,
      likedBy: [{ userId: "viewer", displayName: "mink" }],
      dislikedBy: [{ userId: "active-member", displayName: "Display Only" }],
    });
  });

  it("returns empty visible state when the viewer has no reaction or user row", () => {
    expect(
      summarizeBoardObjectReactions({
        objectId,
        reactions: [
          {
            objectId,
            userId: "unknown-user",
            reaction: "like",
            createdAt: new Date("2026-12-29T01:00:00.000Z"),
          },
        ],
        users: new Map(),
        familyMemberUserIds: new Set(["unknown-user"]),
        viewerUserId: "viewer",
      }),
    ).toEqual({
      objectId,
      viewerReaction: null,
      likeCount: 0,
      dislikeCount: 0,
      likedBy: [],
      dislikedBy: [],
    });
  });

  it("falls back display name and orders people deterministically", () => {
    const summary = summarizeBoardObjectReactions({
      objectId,
      reactions: [
        {
          objectId,
          userId: "b-user",
          reaction: "like",
          createdAt: new Date("2026-12-29T01:00:00.000Z"),
        },
        {
          objectId,
          userId: "a-user",
          reaction: "like",
          createdAt: new Date("2026-12-29T01:00:00.000Z"),
        },
        {
          objectId,
          userId: "c-user",
          reaction: "like",
          createdAt: new Date("2026-12-29T00:00:00.000Z"),
        },
      ],
      users: new Map([
        ["a-user", { username: "a", displayUsername: null, status: "active" }],
        ["b-user", { username: "b", displayUsername: null, status: "active" }],
        ["c-user", { username: null, displayUsername: null, status: "active" }],
      ]),
      familyMemberUserIds: new Set(["a-user", "b-user", "c-user"]),
      viewerUserId: "viewer",
    });
    expect(summary.likedBy.map((person) => person.userId)).toEqual(["c-user", "a-user", "b-user"]);
    expect(summary.likedBy[0]?.displayName).toBe("ผู้ใช้");
    expect(summary.likeCount).toBe(3);
  });
});
