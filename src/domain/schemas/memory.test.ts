import { describe, expect, it } from "vitest";
import {
  addMemorySceneInputSchema,
  createMemoryInputSchema,
  deleteMemorySceneInputSchema,
  deleteMemoryInputSchema,
  grantMemoryTagConsentInputSchema,
  listMemoriesQuerySchema,
  memoryAudienceSchema,
  memoryDraftMediaUploadInputSchema,
  memoryEventDateSchema,
  memoryLifecycleInputSchema,
  normalizeMemoryAudience,
  normalizeMemoryEventDate,
  publishMemoryInputSchema,
  reorderMemoryScenesInputSchema,
  selfUntagMemoryInputSchema,
  toMemoryAudienceView,
  toMemoryEventDateView,
  updateMemoryDraftInputSchema,
  updateMemorySceneInputSchema,
} from "./memory";

describe("memory domain schemas", () => {
  it("accepts an empty create draft body and trims nullable text fields", () => {
    expect(createMemoryInputSchema.parse({})).toEqual({});
    expect(
      createMemoryInputSchema.parse({
        title: "  ทริปเชียงใหม่  ",
        description: "  ความทรงจำดีดี  ",
        coverMediaId: null,
      }),
    ).toEqual({ title: "ทริปเชียงใหม่", description: "ความทรงจำดีดี", coverMediaId: null });
  });

  it("rejects empty/too-long text and unknown create fields", () => {
    expect(() => createMemoryInputSchema.parse({ title: "   " })).toThrow();
    expect(() => createMemoryInputSchema.parse({ title: "ก".repeat(121) })).toThrow();
    expect(() => createMemoryInputSchema.parse({ description: "ก".repeat(2001) })).toThrow();
    expect(() => createMemoryInputSchema.parse({ tagMemberIds: [] })).toThrow();
  });

  it("validates event date precision and real calendar days", () => {
    expect(memoryEventDateSchema.parse({ precision: "unknown" })).toEqual({
      precision: "unknown",
    });
    expect(memoryEventDateSchema.parse({ precision: "year", year: 2567 })).toEqual({
      precision: "year",
      year: 2567,
    });
    expect(memoryEventDateSchema.parse({ precision: "month", year: 2567, month: 2 })).toEqual({
      precision: "month",
      year: 2567,
      month: 2,
    });
    expect(
      memoryEventDateSchema.parse({ precision: "day", year: 2567, month: 2, day: 29 }),
    ).toEqual({ precision: "day", year: 2567, month: 2, day: 29 });
    // B.E. 2566 = C.E. 2023, not a leap year.
    expect(() =>
      memoryEventDateSchema.parse({ precision: "day", year: 2566, month: 2, day: 29 }),
    ).toThrow();
    expect(() =>
      memoryEventDateSchema.parse({ precision: "day", year: 2567, month: 4, day: 31 }),
    ).toThrow();
    expect(() => memoryEventDateSchema.parse({ precision: "unknown", year: 2567 })).toThrow();
    expect(() =>
      memoryEventDateSchema.parse({ precision: "year", year: 2567, month: 1 }),
    ).toThrow();
  });

  it("accepts family or one group audience only", () => {
    expect(memoryAudienceSchema.parse("family")).toBe("family");
    expect(
      memoryAudienceSchema.parse({
        type: "group",
        groupId: "11111111-1111-4111-8111-111111111111",
      }),
    ).toEqual({ type: "group", groupId: "11111111-1111-4111-8111-111111111111" });
    expect(() => memoryAudienceSchema.parse({ type: "private" })).toThrow();
    expect(() =>
      memoryAudienceSchema.parse({
        type: "group",
        groupId: "not-a-uuid",
      }),
    ).toThrow();
    expect(() =>
      memoryAudienceSchema.parse({
        type: "group",
        groupId: "11111111-1111-4111-8111-111111111111",
        extra: true,
      }),
    ).toThrow();
  });

  it("requires expectedDraftRevision and at least one draft field on update", () => {
    expect(() => updateMemoryDraftInputSchema.parse({ expectedDraftRevision: 1 })).toThrow();
    expect(() => updateMemoryDraftInputSchema.parse({ title: "ชื่อ" })).toThrow();
    expect(updateMemoryDraftInputSchema.parse({ title: null, expectedDraftRevision: 2 })).toEqual({
      title: null,
      expectedDraftRevision: 2,
    });
    expect(
      updateMemoryDraftInputSchema.parse({
        eventDate: { precision: "day", year: 2567, month: 12, day: 25 },
        expectedDraftRevision: 3,
      }),
    ).toEqual({
      eventDate: { precision: "day", year: 2567, month: 12, day: 25 },
      expectedDraftRevision: 3,
    });
  });

  it("validates scene add/update/delete/reorder and draft media upload inputs", () => {
    const mediaId = "11111111-1111-4111-8111-111111111111";
    const uploadId = "22222222-2222-4222-8222-222222222222";
    const sceneId = "33333333-3333-4333-8333-333333333333";
    expect(
      addMemorySceneInputSchema.parse({ mediaId, text: "  ข้อความ  ", expectedDraftRevision: 1 }),
    ).toEqual({
      mediaId,
      text: "ข้อความ",
      expectedDraftRevision: 1,
    });
    expect(
      addMemorySceneInputSchema.parse({ uploadId, position: 0, expectedDraftRevision: 2 }),
    ).toEqual({
      uploadId,
      position: 0,
      expectedDraftRevision: 2,
    });
    expect(() => addMemorySceneInputSchema.parse({})).toThrow();
    expect(() => addMemorySceneInputSchema.parse({ mediaId, uploadId })).toThrow();
    expect(() => updateMemorySceneInputSchema.parse({ expectedDraftRevision: 1 })).toThrow();
    expect(
      updateMemorySceneInputSchema.parse({
        text: null,
        position: 2,
        expectedDraftRevision: 3,
      }),
    ).toEqual({ text: null, position: 2, expectedDraftRevision: 3 });
    expect(deleteMemorySceneInputSchema.parse({ expectedDraftRevision: 2 })).toEqual({
      expectedDraftRevision: 2,
    });
    expect(
      reorderMemoryScenesInputSchema.parse({
        orderedSceneIds: [sceneId],
        expectedDraftRevision: 2,
      }),
    ).toEqual({ orderedSceneIds: [sceneId], expectedDraftRevision: 2 });
    expect(() =>
      reorderMemoryScenesInputSchema.parse({
        orderedSceneIds: [sceneId, sceneId],
        expectedDraftRevision: 2,
      }),
    ).toThrow();
    expect(
      memoryDraftMediaUploadInputSchema.parse({
        purpose: "memory_scene_image",
        consentAttestation: true,
      }),
    ).toEqual({ purpose: "memory_scene_image", consentAttestation: true });
    expect(() =>
      memoryDraftMediaUploadInputSchema.parse({ purpose: "profile_portrait" }),
    ).toThrow();
  });

  it("validates tag lists, self-untag, and tag consent inputs", () => {
    const memberId = "11111111-1111-4111-8111-111111111111";
    expect(
      updateMemoryDraftInputSchema.parse({
        tagMemberIds: [memberId],
        expectedDraftRevision: 2,
      }),
    ).toEqual({ tagMemberIds: [memberId], expectedDraftRevision: 2 });
    expect(
      updateMemoryDraftInputSchema.parse({ tagMemberIds: [], expectedDraftRevision: 2 }),
    ).toEqual({ tagMemberIds: [], expectedDraftRevision: 2 });
    expect(() =>
      updateMemoryDraftInputSchema.parse({
        tagMemberIds: [memberId, memberId],
        expectedDraftRevision: 2,
      }),
    ).toThrow();
    expect(() =>
      updateMemoryDraftInputSchema.parse({
        tagMemberIds: Array.from(
          { length: 51 },
          (_, index) => `11111111-1111-4111-8111-${String(index).padStart(12, "0")}`,
        ),
        expectedDraftRevision: 2,
      }),
    ).toThrow();
    expect(selfUntagMemoryInputSchema.parse({ memberId })).toEqual({ memberId });
    expect(selfUntagMemoryInputSchema.parse({ memberId, expectedDraftRevision: 3 })).toEqual({
      memberId,
      expectedDraftRevision: 3,
    });
    expect(() => selfUntagMemoryInputSchema.parse({ memberId, extra: true })).toThrow();
    expect(grantMemoryTagConsentInputSchema.parse({ memberId })).toEqual({ memberId });
    expect(() => grantMemoryTagConsentInputSchema.parse({ memberId, extra: true })).toThrow();
  });

  it("maps event date and audience values between input, columns, and wire view", () => {
    expect(normalizeMemoryEventDate(null)).toEqual({
      eventPrecision: "unknown",
      eventYear: null,
      eventMonth: null,
      eventDay: null,
    });
    const columns = normalizeMemoryEventDate({ precision: "month", year: 2567, month: 5 });
    expect(columns).toEqual({
      eventPrecision: "month",
      eventYear: 2567,
      eventMonth: 5,
      eventDay: null,
    });
    expect(toMemoryEventDateView(columns)).toEqual({
      precision: "month",
      year: 2567,
      month: 5,
    });
    expect(
      toMemoryEventDateView({
        eventPrecision: "unknown",
        eventYear: null,
        eventMonth: null,
        eventDay: null,
      }),
    ).toEqual({ precision: "unknown" });
    expect(normalizeMemoryAudience("family")).toEqual({
      audienceType: "family",
      audienceGroupId: null,
    });
    expect(
      normalizeMemoryAudience({ type: "group", groupId: "11111111-1111-4111-8111-111111111111" }),
    ).toEqual({
      audienceType: "group",
      audienceGroupId: "11111111-1111-4111-8111-111111111111",
    });
    expect(
      toMemoryAudienceView({
        audienceType: "group",
        audienceGroupId: "11111111-1111-4111-8111-111111111111",
      }),
    ).toEqual({ type: "group", groupId: "11111111-1111-4111-8111-111111111111" });
    expect(toMemoryAudienceView({ audienceType: "family", audienceGroupId: null })).toBe("family");
  });

  it("validates publish, lifecycle, and list query inputs", () => {
    expect(publishMemoryInputSchema.parse({ expectedDraftRevision: 2 })).toEqual({
      expectedDraftRevision: 2,
    });
    expect(
      publishMemoryInputSchema.parse({ expectedDraftRevision: 2, confirmExpandAudience: true }),
    ).toEqual({ expectedDraftRevision: 2, confirmExpandAudience: true });
    expect(() => publishMemoryInputSchema.parse({ expectedDraftRevision: 0 })).toThrow();
    expect(() =>
      publishMemoryInputSchema.parse({ expectedDraftRevision: 2, extra: true }),
    ).toThrow();
    expect(memoryLifecycleInputSchema.parse({ expectedStatusRevision: 3 })).toEqual({
      expectedStatusRevision: 3,
    });
    expect(() => memoryLifecycleInputSchema.parse({ expectedStatusRevision: 1.5 })).toThrow();
    expect(
      deleteMemoryInputSchema.parse({ confirmPermanent: true, expectedStatusRevision: 4 }),
    ).toEqual({ confirmPermanent: true, expectedStatusRevision: 4 });
    expect(() =>
      deleteMemoryInputSchema.parse({ confirmPermanent: false, expectedStatusRevision: 4 }),
    ).toThrow();
    expect(() =>
      deleteMemoryInputSchema.parse({
        confirmPermanent: true,
        expectedStatusRevision: 4,
        extra: 1,
      }),
    ).toThrow();
    expect(listMemoriesQuerySchema.parse({})).toEqual({});
    expect(listMemoriesQuerySchema.parse({ limit: "20", status: "archived" })).toEqual({
      limit: 20,
      status: "archived",
    });
    expect(() => listMemoriesQuerySchema.parse({ limit: "51" })).toThrow();
    expect(() => listMemoriesQuerySchema.parse({ status: "draft" })).toThrow();
    expect(() => listMemoriesQuerySchema.parse({ extra: "1" })).toThrow();
  });
});
