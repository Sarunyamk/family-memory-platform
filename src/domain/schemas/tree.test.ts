import { describe, expect, it } from "vitest";
import { treeReadQuerySchema } from "./tree";

const GROUP_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

describe("tree read query schema", () => {
  it("defaults to the family context and accepts explicit family context", () => {
    expect(treeReadQuerySchema.safeParse({}).success).toBe(true);
    expect(treeReadQuerySchema.safeParse({ rootContext: "family" }).success).toBe(true);
  });

  it("requires a UUID groupContext only for group context", () => {
    expect(
      treeReadQuerySchema.safeParse({ rootContext: "group", groupContext: GROUP_ID }).success,
    ).toBe(true);
    expect(treeReadQuerySchema.safeParse({ rootContext: "group" }).success).toBe(false);
    expect(
      treeReadQuerySchema.safeParse({ rootContext: "group", groupContext: "not-a-uuid" }).success,
    ).toBe(false);
    expect(
      treeReadQuerySchema.safeParse({ rootContext: "family", groupContext: GROUP_ID }).success,
    ).toBe(false);
    expect(treeReadQuerySchema.safeParse({ groupContext: GROUP_ID }).success).toBe(false);
  });

  it("rejects unknown query parameters such as cursor or personal view state", () => {
    expect(treeReadQuerySchema.safeParse({ cursor: "opaque" }).success).toBe(false);
    expect(treeReadQuerySchema.safeParse({ zoom: "2" }).success).toBe(false);
    expect(treeReadQuerySchema.safeParse({ rootContext: "branch" }).success).toBe(false);
  });
});
