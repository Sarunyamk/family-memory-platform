import type { MemoryEventDateView } from "@/domain/schemas/memory";

export const OLD_MEMORY_PHOTO_AGE_YEARS = 20;

export type MemoryTodayParts = {
  yearBE: number;
  month: number;
  day: number;
};

/**
 * Anniversary years for a memory whose event date has exact day precision and
 * matches today's day/month in the family timezone. Returns null otherwise.
 */
export function resolveMemoryAnniversaryYears(
  eventDate: MemoryEventDateView,
  today: MemoryTodayParts,
): number | null {
  if (eventDate.precision !== "day") return null;
  if (eventDate.month !== today.month || eventDate.day !== today.day) return null;
  const years = today.yearBE - eventDate.year;
  return years >= 1 ? years : null;
}

/** A memory is treated as an old photo reveal when its event year is ≥20 years old. */
export function isOldMemoryPhoto(eventDate: MemoryEventDateView, currentYearBE: number): boolean {
  if (eventDate.precision === "unknown") return false;
  return currentYearBE - eventDate.year >= OLD_MEMORY_PHOTO_AGE_YEARS;
}
