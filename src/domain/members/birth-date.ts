import { resolveBirthYearState } from "./profile-rules";

export const MEMBER_BIRTH_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type MemberBirthMonth = (typeof MEMBER_BIRTH_MONTHS)[number];

export const MEMBER_BIRTH_MONTH_LABELS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
] as const;

export type MemberBirthDateState = {
  birthYear: number | null;
  birthYearUnknown: boolean;
  birthMonth: number | null;
  birthDay: number | null;
};

export type MemberBirthDatePatch = {
  birthYear?: number | null;
  birthYearUnknown?: boolean;
  birthMonth?: number | null;
  birthDay?: number | null;
};

export type MemberBirthDateResolution =
  | { ok: true; state: MemberBirthDateState }
  | {
      ok: false;
      field: "birthYear" | "birthYearUnknown" | "birthMonth" | "birthDay";
      code: string;
    };

export function memberBirthMonthLabel(month: number | null): string {
  if (month === null || month < 1 || month > 12) return "";
  return MEMBER_BIRTH_MONTH_LABELS[month - 1] ?? "";
}

export function isValidBirthMonth(month: number | null): month is MemberBirthMonth {
  return month !== null && Number.isInteger(month) && month >= 1 && month <= 12;
}

export function isLeapBuddhistYear(yearBE: number): boolean {
  const yearCE = yearBE - 543;
  return (yearCE % 4 === 0 && yearCE % 100 !== 0) || yearCE % 400 === 0;
}

export function daysInBirthMonth(yearBE: number, month: number): number {
  if (!isValidBirthMonth(month)) return 0;
  if (month === 2) return isLeapBuddhistYear(yearBE) ? 29 : 28;
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

export function isValidBirthDay(yearBE: number, month: number, day: number): boolean {
  if (!isValidBirthMonth(month) || !Number.isInteger(day)) return false;
  if (day < 1) return false;
  return day <= daysInBirthMonth(yearBE, month);
}

/**
 * Resolves the full birth-date state (year/month/day) for create or patch
 * updates. Known birth years require a month; day is optional and validated
 * against the month and Gregorian leap year derived from the B.E. year.
 */
export function resolveMemberBirthDateState(
  current: MemberBirthDateState,
  patch: MemberBirthDatePatch,
): MemberBirthDateResolution {
  const yearResolution = resolveBirthYearState(
    { birthYear: current.birthYear, birthYearUnknown: current.birthYearUnknown },
    { birthYear: patch.birthYear, birthYearUnknown: patch.birthYearUnknown },
  );
  if (!yearResolution.ok) return yearResolution;

  const yearState = yearResolution.state;
  if (yearState.birthYearUnknown) {
    if (patch.birthMonth !== undefined && patch.birthMonth !== null) {
      return { ok: false, field: "birthMonth", code: "CONFLICTS_WITH_BIRTH_UNKNOWN" };
    }
    if (patch.birthDay !== undefined && patch.birthDay !== null) {
      return { ok: false, field: "birthDay", code: "CONFLICTS_WITH_BIRTH_UNKNOWN" };
    }
    return {
      ok: true,
      state: {
        birthYear: null,
        birthYearUnknown: true,
        birthMonth: null,
        birthDay: null,
      },
    };
  }

  if (yearState.birthYear === null) {
    return { ok: false, field: "birthYear", code: "REQUIRED" };
  }

  const monthCandidate = patch.birthMonth !== undefined ? patch.birthMonth : current.birthMonth;
  if (monthCandidate === null || monthCandidate === undefined) {
    return { ok: false, field: "birthMonth", code: "REQUIRED" };
  }
  if (!isValidBirthMonth(monthCandidate)) {
    return { ok: false, field: "birthMonth", code: "INVALID" };
  }

  const dayCandidate = patch.birthDay !== undefined ? patch.birthDay : current.birthDay;
  if (
    dayCandidate !== null &&
    !isValidBirthDay(yearState.birthYear, monthCandidate, dayCandidate)
  ) {
    return { ok: false, field: "birthDay", code: "INVALID" };
  }

  return {
    ok: true,
    state: {
      birthYear: yearState.birthYear,
      birthYearUnknown: false,
      birthMonth: monthCandidate,
      birthDay: dayCandidate ?? null,
    },
  };
}

export function formatMemberBirthDate(
  member: Pick<MemberBirthDateState, "birthYear" | "birthYearUnknown" | "birthMonth" | "birthDay">,
): string {
  if (member.birthYearUnknown || member.birthYear === null) return "ไม่ทราบปีเกิด";
  const monthLabel = isValidBirthMonth(member.birthMonth)
    ? memberBirthMonthLabel(member.birthMonth)
    : "";
  if (monthLabel && member.birthDay !== null) {
    return `${member.birthDay} ${monthLabel} พ.ศ. ${member.birthYear}`;
  }
  if (monthLabel) return `${monthLabel} พ.ศ. ${member.birthYear}`;
  return `พ.ศ. ${member.birthYear}`;
}

export type BirthdayTriggerState = {
  active: boolean;
  mode: "exact_day" | "birth_month" | null;
};

export type CalendarDateParts = {
  year: number;
  month: number;
  day: number;
};

/** Calendar date parts for a fixed instant in the Family's IANA timezone. */
export function getDatePartsInTimeZone(date: Date, timeZone: string): CalendarDateParts {
  const resolvedTimeZone = timeZone || "Asia/Bangkok";
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: resolvedTimeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    const parts = formatter.formatToParts(date);
    const valueOf = (type: Intl.DateTimeFormatPartTypes): number =>
      Number(parts.find((part) => part.type === type)?.value ?? "0");
    const partsResult = {
      year: valueOf("year"),
      month: valueOf("month"),
      day: valueOf("day"),
    };
    if (partsResult.year > 0 && partsResult.month >= 1 && partsResult.day >= 1) {
      return partsResult;
    }
  } catch {
    // Fall back to UTC below if the runtime rejects the configured timezone.
  }
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

/** Stable YYYY-MM-DD key for once-per-day trigger storage. */
export function formatCalendarDateKey(parts: CalendarDateParts): string {
  const month = String(parts.month).padStart(2, "0");
  const day = String(parts.day).padStart(2, "0");
  return `${parts.year}-${month}-${day}`;
}

/**
 * Birthday eligibility per ADR-0130: day present → exact day; month-only →
 * eligible throughout the birth month; deceased members are excluded.
 */
export function resolveBirthdayTriggerOnDate(
  member: {
    lifeStatus: "living" | "deceased" | "unknown";
    birthMonth: number | null;
    birthDay: number | null;
  },
  date: { month: number; day: number },
): BirthdayTriggerState {
  if (member.lifeStatus === "deceased") return { active: false, mode: null };
  if (!isValidBirthMonth(member.birthMonth)) return { active: false, mode: null };
  if (member.birthMonth !== date.month) return { active: false, mode: null };
  if (member.birthDay !== null) {
    return member.birthDay === date.day
      ? { active: true, mode: "exact_day" }
      : { active: false, mode: null };
  }
  return { active: true, mode: "birth_month" };
}
