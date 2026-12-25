import { describe, expect, it } from "vitest";
import {
  createMemoryInputSchema,
  memoryAudienceSchema,
  memoryEventDateSchema,
  normalizeMemoryAudience,
  normalizeMemoryEventDate,
  toMemoryAudienceView,
  toMemoryEventDateView,
  updateMemoryDraftInputSchema,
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
});
