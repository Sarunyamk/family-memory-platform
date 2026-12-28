import { describe, expect, it } from "vitest";
import { createMemberInputSchema, updateMemberProfileInputSchema } from "./member";
import {
  createRelationshipInputSchema,
  restoreRelationshipInputSchema,
  setSiblingOrderInputSchema,
  setTreeRootInputSchema,
} from "./relationship";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

describe("member domain schemas", () => {
  it("requires nickname and either B.E. birthYear or explicit unknown", () => {
    expect(
      createMemberInputSchema.safeParse({ nickname: " สมชาย ", birthYear: 2500, birthMonth: 1 })
        .success,
    ).toBe(true);
    const parsed = createMemberInputSchema.parse({
      nickname: "สมชาย",
      birthYear: 2500,
      birthMonth: 1,
    });
    expect(parsed.birthYear).toBe(2500);
    expect(parsed.birthMonth).toBe(1);
    expect(
      createMemberInputSchema.safeParse({ nickname: "สมชาย", birthYearUnknown: true }).success,
    ).toBe(true);
    expect(createMemberInputSchema.safeParse({ nickname: "สมชาย" }).success).toBe(false);
    expect(
      createMemberInputSchema.safeParse({
        nickname: "สมชาย",
        birthYear: 2500,
        birthMonth: 1,
        birthYearUnknown: true,
      }).success,
    ).toBe(false);
    expect(
      createMemberInputSchema.safeParse({
        nickname: "สมชาย",
        birthYear: 2500,
        birthMonth: 1,
        deathYear: 2499,
      }).success,
    ).toBe(false);
    expect(
      createMemberInputSchema.safeParse({
        nickname: "สมชาย",
        birthYearUnknown: true,
        fullName: "not allowed",
      }).success,
    ).toBe(false);
    expect(createMemberInputSchema.safeParse({ nickname: "สมชาย", birthYear: 2500 }).success).toBe(
      false,
    );
    expect(
      createMemberInputSchema.safeParse({
        nickname: "สมชาย",
        birthYear: 2500,
        birthMonth: 2,
        birthDay: 30,
      }).success,
    ).toBe(false);
    expect(
      createMemberInputSchema.safeParse({
        nickname: "สมชาย",
        birthYear: 2543,
        birthMonth: 2,
        birthDay: 29,
      }).success,
    ).toBe(true);
    expect(
      createMemberInputSchema.safeParse({
        nickname: "สมชาย",
        birthYear: 2544,
        birthMonth: 2,
        birthDay: 29,
      }).success,
    ).toBe(false);
    expect(
      createMemberInputSchema.safeParse({
        nickname: "สมชาย",
        birthYearUnknown: true,
        birthMonth: 5,
      }).success,
    ).toBe(false);
  });

  it("validates optional life book color as #RRGGBB and canonicalizes it", () => {
    const parsed = createMemberInputSchema.parse({
      nickname: "สมชาย",
      birthYearUnknown: true,
      lifeBookColor: " A1B2C3 ",
    });
    expect(parsed.lifeBookColor).toBe("#a1b2c3");
    expect(
      createMemberInputSchema.parse({
        nickname: "สมชาย",
        birthYearUnknown: true,
        lifeBookColor: null,
      }).lifeBookColor,
    ).toBeNull();
    expect(
      createMemberInputSchema.safeParse({
        nickname: "สมชาย",
        birthYearUnknown: true,
        lifeBookColor: "rgb(1,2,3)",
      }).success,
    ).toBe(false);
    expect(
      updateMemberProfileInputSchema.safeParse({
        lifeBookColor: "#12ABef",
        expectedProfileRevision: 2,
      }).success,
    ).toBe(true);
    expect(
      updateMemberProfileInputSchema.safeParse({
        lifeBookColor: "#abc",
        expectedProfileRevision: 2,
      }).success,
    ).toBe(false);
  });

  it("validates profile updates and revision preconditions", () => {
    expect(updateMemberProfileInputSchema.safeParse({ expectedProfileRevision: 1 }).success).toBe(
      false,
    );
    expect(
      updateMemberProfileInputSchema.safeParse({
        birthYearUnknown: true,
        expectedProfileRevision: 1,
      }).success,
    ).toBe(true);
    expect(
      updateMemberProfileInputSchema.safeParse({
        birthYear: 2500,
        birthYearUnknown: true,
        expectedProfileRevision: 1,
      }).success,
    ).toBe(false);
  });
});

describe("relationship, sibling and tree root schemas", () => {
  it("validates kind/subtype combinations and rejects years for parent-child", () => {
    expect(
      createRelationshipInputSchema.safeParse({
        kind: "parent_child",
        fromMemberId: A,
        toMemberId: B,
        subtype: "biological",
        expectedTreeRevision: 1,
      }).success,
    ).toBe(true);
    expect(
      createRelationshipInputSchema.safeParse({
        kind: "parent_child",
        fromMemberId: A,
        toMemberId: B,
        subtype: "married",
        expectedTreeRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      createRelationshipInputSchema.safeParse({
        kind: "parent_child",
        fromMemberId: A,
        toMemberId: B,
        subtype: "biological",
        startedYear: 2500,
        expectedTreeRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      createRelationshipInputSchema.safeParse({
        kind: "partner",
        fromMemberId: A,
        toMemberId: B,
        subtype: "married",
        startedYear: 2500,
        endedYear: 2499,
        expectedTreeRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      createRelationshipInputSchema.safeParse({
        kind: "partner",
        fromMemberId: A,
        toMemberId: A,
        subtype: "married",
        expectedTreeRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      restoreRelationshipInputSchema.safeParse({ expectedTreeRevision: 1, confirmWarnings: true })
        .success,
    ).toBe(true);
  });

  it("validates sibling order permutations and root cardinality", () => {
    expect(
      setSiblingOrderInputSchema.safeParse({
        orderedChildMemberIds: [A, B],
        expectedTreeRevision: 1,
      }).success,
    ).toBe(true);
    expect(
      setSiblingOrderInputSchema.safeParse({
        orderedChildMemberIds: [A, A],
        expectedTreeRevision: 1,
      }).success,
    ).toBe(false);
    expect(
      setTreeRootInputSchema.safeParse({ memberIds: [A], expectedTreeRevision: 1 }).success,
    ).toBe(true);
    expect(
      setTreeRootInputSchema.safeParse({ memberIds: [A, B], expectedTreeRevision: 1 }).success,
    ).toBe(true);
    expect(
      setTreeRootInputSchema.safeParse({ memberIds: [A, B, C], expectedTreeRevision: 1 }).success,
    ).toBe(false);
    expect(
      setTreeRootInputSchema.safeParse({ memberIds: [A, A], expectedTreeRevision: 1 }).success,
    ).toBe(false);
  });
});
