import { describe, expect, it } from "vitest";
import { TREE_FILTER_ALL_VALUE, TREE_LIFE_STATUS_FILTER_OPTIONS } from "../constants/tree-display";
import type { TreeDirectoryMember, TreeMemberView } from "../types";
import {
  buildTreeGenerationFilterOptions,
  filterTreeDirectoryMembers,
  filterTreeMembers,
} from "./filter-tree-members";

const MEMBERS: readonly TreeMemberView[] = [
  {
    memberId: "m1",
    nickname: "สมชาย",
    alias: "ปู่ใหญ่",
    birthYear: 2480,
    birthYearUnknown: false,
    deathYear: null,
    lifeStatus: "living",
    effectiveGeneration: 1,
    computedGeneration: 1,
    hasOverride: false,
    generationConflict: false,
    position: { x: 0, y: 0 },
  },
  {
    memberId: "m2",
    nickname: "SomSri",
    alias: null,
    birthYear: 2482,
    birthYearUnknown: false,
    deathYear: null,
    lifeStatus: "deceased",
    effectiveGeneration: 2,
    computedGeneration: 2,
    hasOverride: false,
    generationConflict: false,
    position: { x: 0, y: 0 },
  },
  {
    memberId: "m3",
    nickname: "สมปอง",
    alias: "ปอง",
    birthYear: null,
    birthYearUnknown: true,
    deathYear: null,
    lifeStatus: "unknown",
    effectiveGeneration: 2,
    computedGeneration: 1,
    hasOverride: true,
    generationConflict: true,
    position: { x: 0, y: 0 },
  },
];

describe("filterTreeMembers", () => {
  it("matches nickname or alias without case sensitivity and ignores surrounding space", () => {
    expect(
      filterTreeMembers(MEMBERS, {
        query: "  สมชาย ",
        generation: TREE_FILTER_ALL_VALUE,
        lifeStatus: TREE_FILTER_ALL_VALUE,
      }).map((member) => member.memberId),
    ).toEqual(["m1"]);
    expect(
      filterTreeMembers(MEMBERS, {
        query: "ปอง",
        generation: TREE_FILTER_ALL_VALUE,
        lifeStatus: TREE_FILTER_ALL_VALUE,
      }).map((member) => member.memberId),
    ).toEqual(["m3"]);
    expect(
      filterTreeMembers(MEMBERS, {
        query: "somsri",
        generation: TREE_FILTER_ALL_VALUE,
        lifeStatus: TREE_FILTER_ALL_VALUE,
      }).map((member) => member.memberId),
    ).toEqual(["m2"]);
  });

  it("combines generation and life-status filters", () => {
    expect(
      filterTreeMembers(MEMBERS, {
        query: "",
        generation: "2",
        lifeStatus: "deceased",
      }).map((member) => member.memberId),
    ).toEqual(["m2"]);
    expect(
      filterTreeMembers(MEMBERS, {
        query: "ไม่พบ",
        generation: "all",
        lifeStatus: "all",
      }),
    ).toEqual([]);
    expect(
      filterTreeMembers(MEMBERS, {
        query: "",
        generation: "9",
        lifeStatus: "living",
      }),
    ).toEqual([]);
  });

  it("searches outside-branch directory members only for a non-empty query", () => {
    const outside: readonly TreeDirectoryMember[] = [
      {
        memberId: "o1",
        nickname: "วิภา",
        alias: "ป้านา",
        birthYear: 2503,
        birthYearUnknown: false,
        deathYear: null,
        lifeStatus: "living",
        effectiveGeneration: 2,
        computedGeneration: 2,
        hasOverride: false,
        generationConflict: false,
      },
      {
        memberId: "o2",
        nickname: "Somchai",
        alias: null,
        birthYear: null,
        birthYearUnknown: true,
        deathYear: null,
        lifeStatus: "unknown",
        effectiveGeneration: 1,
        computedGeneration: 1,
        hasOverride: false,
        generationConflict: false,
      },
    ];
    expect(filterTreeDirectoryMembers(outside, "")).toEqual([]);
    expect(filterTreeDirectoryMembers(outside, "   ")).toEqual([]);
    expect(filterTreeDirectoryMembers(outside, "วิภา").map((member) => member.memberId)).toEqual([
      "o1",
    ]);
    expect(filterTreeDirectoryMembers(outside, "ป้านา").map((member) => member.memberId)).toEqual([
      "o1",
    ]);
    expect(
      filterTreeDirectoryMembers(outside, " somchai ").map((member) => member.memberId),
    ).toEqual(["o2"]);
    expect(filterTreeDirectoryMembers(outside, "ไม่มี")).toEqual([]);
  });

  it("builds sorted generation filter options plus the real all option", () => {
    expect(buildTreeGenerationFilterOptions(MEMBERS)).toEqual([
      { value: "all", label: "ทุกรุ่น" },
      { value: "1", label: "รุ่น 1" },
      { value: "2", label: "รุ่น 2" },
    ]);
    expect(TREE_LIFE_STATUS_FILTER_OPTIONS.map((option) => option.value)).toEqual([
      "living",
      "deceased",
      "unknown",
    ]);
  });
});
