export const BUDDHIST_YEAR_MIN = 1;
export const BUDDHIST_YEAR_MAX = 9999;
export const YEARS_PER_DECADE = 10;

export type BuddhistYearPurpose = "birth" | "death" | "partnerStart" | "partnerEnd";

const BASE_YEAR_OFFSETS: Record<BuddhistYearPurpose, number> = {
  birth: 40,
  death: 10,
  partnerStart: 30,
  partnerEnd: 20,
};

export function currentBuddhistYear(): number {
  return new Date().getFullYear() + 543;
}

/** Picks a practical opening decade for a purpose without storing a year. */
export function defaultBuddhistBaseYear(
  purpose: BuddhistYearPurpose,
  current = currentBuddhistYear(),
): number {
  return current - BASE_YEAR_OFFSETS[purpose];
}

export function decadeStartFor(baseYear: number): number {
  const clamped = Math.min(BUDDHIST_YEAR_MAX, Math.max(BUDDHIST_YEAR_MIN, baseYear));
  const start = Math.floor(clamped / YEARS_PER_DECADE) * YEARS_PER_DECADE;
  return start < BUDDHIST_YEAR_MIN ? BUDDHIST_YEAR_MIN : start;
}

export function yearsInDecade(start: number): number[] {
  const years: number[] = [];
  for (let year = start; year < start + YEARS_PER_DECADE && year <= BUDDHIST_YEAR_MAX; year += 1) {
    if (year >= BUDDHIST_YEAR_MIN) years.push(year);
  }
  return years;
}

export function isValidBuddhistYear(year: number | null): year is number {
  return year !== null && year >= BUDDHIST_YEAR_MIN && year <= BUDDHIST_YEAR_MAX;
}

export function parseManualBuddhistYear(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) return null;
  return isValidBuddhistYear(parsed) ? parsed : null;
}

export function applyManualBuddhistYear(
  raw: string,
  onValid: (year: number) => void,
  onInvalid: () => void,
): void {
  const parsed = parseManualBuddhistYear(raw);
  if (parsed === null) {
    onInvalid();
    return;
  }
  onValid(parsed);
}

export function handleYearPickerEscape(
  key: string,
  event: { stopPropagation(): void },
  onClose: () => void,
): void {
  if (key === "Escape") {
    event.stopPropagation();
    onClose();
  }
}

export function handleYearPickerEnter(
  key: string,
  event: { preventDefault(): void },
  onApply: () => void,
): void {
  if (key === "Enter") {
    event.preventDefault();
    onApply();
  }
}

export function lastYearInDecade(decadeStart: number): number {
  return Math.min(BUDDHIST_YEAR_MAX, decadeStart + YEARS_PER_DECADE - 1);
}
