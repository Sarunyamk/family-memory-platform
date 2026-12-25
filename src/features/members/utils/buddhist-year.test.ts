import { describe, expect, it } from "vitest";
import {
  BUDDHIST_YEAR_MAX,
  decadeStartFor,
  defaultBuddhistBaseYear,
  isValidBuddhistYear,
  lastYearInDecade,
  parseManualBuddhistYear,
  yearsInDecade,
} from "./buddhist-year";

describe("buddhist year picker helpers", () => {
  it("builds bounded decade ranges and clamps historical years", () => {
    expect(decadeStartFor(2505)).toBe(2500);
    expect(decadeStartFor(1)).toBe(1);
    expect(decadeStartFor(9999)).toBe(9990);
    expect(yearsInDecade(2500)).toHaveLength(10);
    expect(yearsInDecade(2500)[0]).toBe(2500);
    expect(yearsInDecade(2500).at(-1)).toBe(2509);
    expect(yearsInDecade(9995)).toEqual([9995, 9996, 9997, 9998, 9999]);
    expect(yearsInDecade(1)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(lastYearInDecade(9995)).toBe(BUDDHIST_YEAR_MAX);
  });

  it("picks default opening bases for birth, death, and partner years", () => {
    expect(defaultBuddhistBaseYear("birth", 2570)).toBe(2530);
    expect(defaultBuddhistBaseYear("death", 2570)).toBe(2560);
    expect(defaultBuddhistBaseYear("partnerStart", 2570)).toBe(2540);
    expect(defaultBuddhistBaseYear("partnerEnd", 2570)).toBe(2550);
  });

  it("validates manual B.E. years only within 1..9999 digits", () => {
    expect(parseManualBuddhistYear("2505")).toBe(2505);
    expect(parseManualBuddhistYear(" 2505 ")).toBe(2505);
    expect(parseManualBuddhistYear("0")).toBeNull();
    expect(parseManualBuddhistYear("10000")).toBeNull();
    expect(parseManualBuddhistYear("25.5")).toBeNull();
    expect(parseManualBuddhistYear("")).toBeNull();
    expect(isValidBuddhistYear(1)).toBe(true);
    expect(isValidBuddhistYear(9999)).toBe(true);
    expect(isValidBuddhistYear(null)).toBe(false);
  });
});
