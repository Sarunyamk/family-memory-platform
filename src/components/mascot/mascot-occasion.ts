export const MASCOT_OCCASIONS = ["new_year", "songkran", "loy_krathong", "night"] as const;

export type MascotOccasion = (typeof MASCOT_OCCASIONS)[number];

const NEW_YEAR_START = { month: 12, day: 25 } as const;
const NEW_YEAR_END = { month: 1, day: 5 } as const;
const SONGKRAN_START = { month: 4, day: 13 } as const;
const SONGKRAN_END = { month: 4, day: 15 } as const;
const NIGHT_START_HOUR = 22;
const NIGHT_END_HOUR = 5;

/**
 * Verified Loy Krathong dates (15th waxing moon of the 12th Thai lunar month).
 * Unknown years intentionally fall through to the nighttime/null variant.
 */
const LOY_KRATHONG_DATES: Readonly<Record<number, { month: number; day: number }>> = {
  2025: { month: 11, day: 5 },
  2026: { month: 11, day: 24 },
  2027: { month: 11, day: 13 },
  2028: { month: 11, day: 1 },
  2029: { month: 11, day: 20 },
  2030: { month: 11, day: 9 },
};

function isNewYearDate(month: number, day: number): boolean {
  const afterStart = month === NEW_YEAR_START.month && day >= NEW_YEAR_START.day;
  const beforeEnd = month === NEW_YEAR_END.month && day <= NEW_YEAR_END.day;
  return afterStart || beforeEnd;
}

function isSongkranDate(month: number, day: number): boolean {
  return month === SONGKRAN_START.month && day >= SONGKRAN_START.day && day <= SONGKRAN_END.day;
}

function isLoyKrathongDate(year: number, month: number, day: number): boolean {
  const target = LOY_KRATHONG_DATES[year];
  return Boolean(target && month === target.month && day === target.day);
}

function isNightHour(hour: number): boolean {
  return hour >= NIGHT_START_HOUR || hour < NIGHT_END_HOUR;
}

/**
 * Resolves the optional seasonal/easter-egg mascot decoration from local time.
 * Festival windows take priority over the nighttime pajama variant.
 */
export function resolveMascotOccasion(date: Date): MascotOccasion | null {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (isNewYearDate(month, day)) return "new_year";
  if (isSongkranDate(month, day)) return "songkran";
  if (isLoyKrathongDate(year, month, day)) return "loy_krathong";
  if (isNightHour(date.getHours())) return "night";
  return null;
}
