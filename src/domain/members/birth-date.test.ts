import { describe, expect, it } from "vitest";
import {
  daysInBirthMonth,
  formatCalendarDateKey,
  formatMemberBirthDate,
  getDatePartsInTimeZone,
  isLeapBuddhistYear,
  isValidBirthDay,
  isValidBirthMonth,
  resolveBirthdayTriggerOnDate,
  resolveMemberBirthDateState,
} from "./birth-date";

describe("member birth date domain rules", () => {
  it("validates birth months and days with Gregorian leap years from B.E.", () => {
    expect(isValidBirthMonth(1)).toBe(true);
    expect(isValidBirthMonth(12)).toBe(true);
    expect(isValidBirthMonth(0)).toBe(false);
    expect(isValidBirthMonth(13)).toBe(false);
    expect(isValidBirthMonth(null)).toBe(false);

    expect(isLeapBuddhistYear(2543)).toBe(true); // 2000 CE
    expect(isLeapBuddhistYear(2544)).toBe(false); // 2001 CE
    expect(isLeapBuddhistYear(2523)).toBe(true); // 1980 CE
    expect(isLeapBuddhistYear(2524)).toBe(false); // 1981 CE
    expect(daysInBirthMonth(2543, 2)).toBe(29);
    expect(daysInBirthMonth(2544, 2)).toBe(28);
    expect(daysInBirthMonth(2505, 4)).toBe(30);
    expect(daysInBirthMonth(2505, 1)).toBe(31);
    expect(isValidBirthDay(2543, 2, 29)).toBe(true);
    expect(isValidBirthDay(2544, 2, 29)).toBe(false);
    expect(isValidBirthDay(2505, 4, 31)).toBe(false);
    expect(isValidBirthDay(2505, 12, 31)).toBe(true);
  });

  it("resolves known/unknown birth date states and rejects invalid combinations", () => {
    expect(
      resolveMemberBirthDateState(
        { birthYear: null, birthYearUnknown: true, birthMonth: null, birthDay: null },
        { birthYear: 2505, birthMonth: 3, birthDay: 12 },
      ),
    ).toEqual({
      ok: true,
      state: { birthYear: 2505, birthYearUnknown: false, birthMonth: 3, birthDay: 12 },
    });

    expect(
      resolveMemberBirthDateState(
        { birthYear: 2505, birthYearUnknown: false, birthMonth: 3, birthDay: 12 },
        { birthYearUnknown: true },
      ),
    ).toEqual({
      ok: true,
      state: { birthYear: null, birthYearUnknown: true, birthMonth: null, birthDay: null },
    });

    expect(
      resolveMemberBirthDateState(
        { birthYear: null, birthYearUnknown: true, birthMonth: null, birthDay: null },
        { birthYear: 2505 },
      ),
    ).toEqual({ ok: false, field: "birthMonth", code: "REQUIRED" });

    expect(
      resolveMemberBirthDateState(
        { birthYear: 2505, birthYearUnknown: false, birthMonth: 1, birthDay: null },
        { birthMonth: 2, birthDay: 30 },
      ),
    ).toEqual({ ok: false, field: "birthDay", code: "INVALID" });

    expect(
      resolveMemberBirthDateState(
        { birthYear: 2543, birthYearUnknown: false, birthMonth: 2, birthDay: null },
        { birthDay: 29 },
      ).ok,
    ).toBe(true);
    expect(
      resolveMemberBirthDateState(
        { birthYear: 2544, birthYearUnknown: false, birthMonth: 2, birthDay: null },
        { birthDay: 29 },
      ).ok,
    ).toBe(false);

    expect(
      resolveMemberBirthDateState(
        { birthYear: null, birthYearUnknown: true, birthMonth: null, birthDay: null },
        { birthYearUnknown: true, birthMonth: 5 },
      ),
    ).toEqual({ ok: false, field: "birthMonth", code: "CONFLICTS_WITH_BIRTH_UNKNOWN" });

    expect(
      resolveMemberBirthDateState(
        { birthYear: 2505, birthYearUnknown: false, birthMonth: null, birthDay: null },
        { birthMonth: 1, birthDay: null },
      ).ok,
    ).toBe(true);
  });

  it("formats known, month-only, day+month, and unknown dates without guessing", () => {
    expect(
      formatMemberBirthDate({
        birthYear: 2567,
        birthYearUnknown: false,
        birthMonth: 12,
        birthDay: 25,
      }),
    ).toBe("25 ธันวาคม พ.ศ. 2567");
    expect(
      formatMemberBirthDate({
        birthYear: 2566,
        birthYearUnknown: false,
        birthMonth: 3,
        birthDay: null,
      }),
    ).toBe("มีนาคม พ.ศ. 2566");
    expect(
      formatMemberBirthDate({
        birthYear: 2505,
        birthYearUnknown: false,
        birthMonth: null,
        birthDay: null,
      }),
    ).toBe("พ.ศ. 2505");
    expect(
      formatMemberBirthDate({
        birthYear: null,
        birthYearUnknown: true,
        birthMonth: null,
        birthDay: null,
      }),
    ).toBe("ไม่ทราบปีเกิด");
  });

  it("implements ADR-0130 birthday trigger eligibility", () => {
    const living = { lifeStatus: "living" as const };
    expect(
      resolveBirthdayTriggerOnDate(
        { ...living, birthMonth: 3, birthDay: 15 },
        { month: 3, day: 15 },
      ),
    ).toEqual({ active: true, mode: "exact_day" });
    expect(
      resolveBirthdayTriggerOnDate(
        { ...living, birthMonth: 3, birthDay: 15 },
        { month: 3, day: 16 },
      ),
    ).toEqual({ active: false, mode: null });
    expect(
      resolveBirthdayTriggerOnDate(
        { ...living, birthMonth: 3, birthDay: null },
        { month: 3, day: 20 },
      ),
    ).toEqual({ active: true, mode: "birth_month" });
    expect(
      resolveBirthdayTriggerOnDate(
        { ...living, birthMonth: 3, birthDay: null },
        { month: 4, day: 1 },
      ),
    ).toEqual({ active: false, mode: null });
    expect(
      resolveBirthdayTriggerOnDate(
        { lifeStatus: "deceased", birthMonth: 3, birthDay: 15 },
        { month: 3, day: 15 },
      ),
    ).toEqual({ active: false, mode: null });
    expect(
      resolveBirthdayTriggerOnDate(
        { lifeStatus: "unknown", birthMonth: 3, birthDay: 15 },
        { month: 3, day: 15 },
      ),
    ).toEqual({ active: true, mode: "exact_day" });
    expect(
      resolveBirthdayTriggerOnDate(
        { ...living, birthMonth: null, birthDay: null },
        { month: 3, day: 15 },
      ),
    ).toEqual({ active: false, mode: null });
  });

  it("resolves calendar date parts and daily keys in the family timezone", () => {
    const instantNearNewYear = new Date("2026-12-31T18:30:00.000Z");
    expect(getDatePartsInTimeZone(instantNearNewYear, "Asia/Bangkok")).toEqual({
      year: 2027,
      month: 1,
      day: 1,
    });
    expect(getDatePartsInTimeZone(instantNearNewYear, "UTC")).toEqual({
      year: 2026,
      month: 12,
      day: 31,
    });
    expect(formatCalendarDateKey(getDatePartsInTimeZone(instantNearNewYear, "Asia/Bangkok"))).toBe(
      "2027-01-01",
    );
    expect(formatCalendarDateKey({ year: 2026, month: 3, day: 5 })).toBe("2026-03-05");
  });
});
