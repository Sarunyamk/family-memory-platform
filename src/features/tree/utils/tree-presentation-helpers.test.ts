import { describe, expect, it } from "vitest";
import { formatThaiDigits } from "./format-thai-digits";
import { formatTreeLifeYears } from "./format-tree-life-years";
import { groupTreeMembersByGeneration } from "./group-tree-members-by-generation";
import { resolveTreePortraitVariant } from "./resolve-tree-portrait-variant";
import type { TreeMemberView } from "../types";

function member(overrides: Partial<TreeMemberView>): TreeMemberView {
  return {
    memberId: "m",
    nickname: "ทดสอบ",
    alias: null,
    birthYear: 2490,
    birthYearUnknown: false,
    deathYear: null,
    lifeStatus: "living",
    effectiveGeneration: 1,
    computedGeneration: 1,
    hasOverride: false,
    generationConflict: false,
    position: { x: 0, y: 0 },
    ...overrides,
  };
}

describe("tree presentation helpers", () => {
  it("formats Thai generation numerals and falls back for invalid input", () => {
    expect(formatThaiDigits(0)).toBe("๐");
    expect(formatThaiDigits(12)).toBe("๑๒");
    expect(formatThaiDigits(-1)).toBe("-1");
    expect(formatThaiDigits(1.5)).toBe("1.5");
  });

  it("formats life years without guessing unknown birth years", () => {
    expect(formatTreeLifeYears(member({}))).toEqual({
      yearsLabel: "พ.ศ. 2490",
      isDeceased: false,
    });
    expect(formatTreeLifeYears(member({ deathYear: 2558, lifeStatus: "deceased" }))).toEqual({
      yearsLabel: "พ.ศ. 2490–2558",
      isDeceased: true,
    });
    expect(formatTreeLifeYears(member({ birthYear: null, birthYearUnknown: true }))).toEqual({
      yearsLabel: "ไม่ทราบปีเกิด",
      isDeceased: false,
    });
  });

  it("keeps portrait palette variants stable in the five decorative palettes", () => {
    const variant = resolveTreePortraitVariant("member-a");
    expect(resolveTreePortraitVariant("member-a")).toBe(variant);
    expect(variant).toBeGreaterThanOrEqual(0);
    expect(variant).toBeLessThan(5);
    expect(resolveTreePortraitVariant("member-b")).toBeGreaterThanOrEqual(0);
  });

  it("groups members by effective generation in ascending order", () => {
    const groups = groupTreeMembersByGeneration([
      member({ memberId: "b", effectiveGeneration: 2 }),
      member({ memberId: "a", effectiveGeneration: 1 }),
      member({ memberId: "c", effectiveGeneration: 2 }),
    ]);
    expect(groups.map((group) => group.heading)).toEqual(["รุ่นที่ 1 · ๑", "รุ่นที่ 2 · ๒"]);
    expect(groups[1]?.members.map((item) => item.memberId)).toEqual(["b", "c"]);
  });
});
