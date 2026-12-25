import { describe, expect, it } from "vitest";
import type { Memory } from "@/generated/prisma/client";
import { projectMemory } from "./memories";

const MEMORY_ROW: Memory = {
  id: "11111111-1111-4111-8111-111111111111",
  familyId: "22222222-2222-4222-8222-222222222222",
  creatorUserId: "33333333-3333-4333-8333-333333333333",
  title: "ทริปเชียงใหม่",
  description: "ความทรงจำดีดี",
  eventPrecision: "day",
  eventYear: 2567,
  eventMonth: 12,
  eventDay: 25,
  category: "travel",
  theme: "polaroid",
  format: "scene",
  audienceType: "family",
  audienceGroupId: null,
  coverMediaId: null,
  status: "draft",
  draftRevision: 2,
  publishedRevision: null,
  statusRevision: 1,
  createdAt: new Date("2026-12-25T00:00:00.000Z"),
  updatedAt: new Date("2026-12-25T01:00:00.000Z"),
};

describe("projectMemory", () => {
  it("projects a draft row into the API wire view", () => {
    expect(projectMemory(MEMORY_ROW)).toEqual({
      memoryId: MEMORY_ROW.id,
      familyId: MEMORY_ROW.familyId,
      creatorUserId: MEMORY_ROW.creatorUserId,
      title: "ทริปเชียงใหม่",
      description: "ความทรงจำดีดี",
      eventDate: { precision: "day", year: 2567, month: 12, day: 25 },
      category: "travel",
      theme: "polaroid",
      format: "scene",
      audience: "family",
      coverMediaId: null,
      status: "draft",
      draftRevision: 2,
      publishedRevision: null,
      statusRevision: 1,
      createdAt: "2026-12-25T00:00:00.000Z",
      updatedAt: "2026-12-25T01:00:00.000Z",
    });
  });

  it("projects group audience and unknown event date defaults", () => {
    const groupMemory: Memory = {
      ...MEMORY_ROW,
      eventPrecision: "unknown",
      eventYear: null,
      eventMonth: null,
      eventDay: null,
      audienceType: "group",
      audienceGroupId: "44444444-4444-4444-8444-444444444444",
    };
    const view = projectMemory(groupMemory);
    expect(view.eventDate).toEqual({ precision: "unknown" });
    expect(view.audience).toEqual({
      type: "group",
      groupId: "44444444-4444-4444-8444-444444444444",
    });
  });
});
