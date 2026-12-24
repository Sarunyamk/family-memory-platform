import { describe, expect, it } from "vitest";
import {
  memberMatchesSearchQuery,
  normalizeMemberSearchText,
  resolveBirthYearState,
} from "./profile-rules";

describe("member profile rules", () => {
  it("keeps either a known B.E. year or an explicit unknown marker", () => {
    expect(
      resolveBirthYearState({ birthYear: null, birthYearUnknown: true }, { birthYear: 2500 }),
    ).toEqual({ ok: true, state: { birthYear: 2500, birthYearUnknown: false } });
    expect(
      resolveBirthYearState(
        { birthYear: 2500, birthYearUnknown: false },
        { birthYearUnknown: true },
      ),
    ).toEqual({ ok: true, state: { birthYear: null, birthYearUnknown: true } });
    expect(
      resolveBirthYearState({ birthYear: 2500, birthYearUnknown: false }, { birthYear: null }).ok,
    ).toBe(false);
    expect(
      resolveBirthYearState(
        { birthYear: null, birthYearUnknown: true },
        { birthYearUnknown: false },
      ).ok,
    ).toBe(false);
    expect(
      resolveBirthYearState(
        { birthYear: null, birthYearUnknown: true },
        { birthYear: 2500, birthYearUnknown: true },
      ).ok,
    ).toBe(false);
    expect(resolveBirthYearState({ birthYear: 2500, birthYearUnknown: false }, {})).toEqual({
      ok: true,
      state: { birthYear: 2500, birthYearUnknown: false },
    });
  });

  it("searches nickname/alias with NFC and Latin case-insensitivity", () => {
    expect(normalizeMemberSearchText("  สมชาย ABC ")).toBe("สมชาย abc");
    expect(memberMatchesSearchQuery({ nickname: "สมชาย", alias: "Big Boss" }, "boss")).toBe(true);
    expect(memberMatchesSearchQuery({ nickname: "สมชาย", alias: null }, "สม")).toBe(true);
    expect(memberMatchesSearchQuery({ nickname: "สมชาย", alias: null }, "female")).toBe(false);
    expect(memberMatchesSearchQuery({ nickname: "éclair", alias: null }, "ÉCLAIR")).toBe(true);
  });
});
