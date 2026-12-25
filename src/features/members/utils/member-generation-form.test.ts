import { describe, expect, it } from "vitest";
import {
  buildComputedGenerationPayload,
  buildOverrideGenerationPayload,
  parseGenerationOverride,
  readGenerationConflictDetails,
} from "./member-generation-form";

describe("member generation form helpers", () => {
  it("parses override generations only within 1..1,000,000 digits", () => {
    expect(parseGenerationOverride("1")).toBe(1);
    expect(parseGenerationOverride(" 3 ")).toBe(3);
    expect(parseGenerationOverride("1000000")).toBe(1000000);
    expect(parseGenerationOverride("0")).toBeNull();
    expect(parseGenerationOverride("1000001")).toBeNull();
    expect(parseGenerationOverride("-1")).toBeNull();
    expect(parseGenerationOverride("1.5")).toBeNull();
    expect(parseGenerationOverride("รุ่น 3")).toBeNull();
    expect(parseGenerationOverride("")).toBeNull();
  });

  it("builds computed and override PATCH payloads", () => {
    expect(buildComputedGenerationPayload(7)).toEqual({
      mode: "computed",
      expectedTreeRevision: 7,
    });
    expect(buildOverrideGenerationPayload("3", 7)).toEqual({
      mode: "override",
      overrideValue: 3,
      expectedTreeRevision: 7,
    });
    expect(buildOverrideGenerationPayload(" 5 ", 9, true)).toEqual({
      mode: "override",
      overrideValue: 5,
      expectedTreeRevision: 9,
      confirmConflict: true,
    });
    expect(() => buildOverrideGenerationPayload("0", 7)).toThrow(RangeError);
  });

  it("reads conflict confirmation details safely", () => {
    expect(
      readGenerationConflictDetails({
        computedGeneration: 2,
        effectiveGeneration: 5,
        overrideValue: 5,
      }),
    ).toEqual({ computedGeneration: 2, effectiveGeneration: 5, overrideValue: 5 });
    expect(readGenerationConflictDetails(undefined)).toBeNull();
    expect(
      readGenerationConflictDetails({
        computedGeneration: 2,
        effectiveGeneration: "5",
        overrideValue: 5,
      }),
    ).toBeNull();
    expect(
      readGenerationConflictDetails({
        computedGeneration: 0,
        effectiveGeneration: 5,
        overrideValue: 5,
      }),
    ).toBeNull();
  });
});
