import type { LifeBookEventDate } from "@/domain/life-book/life-book-order";

const THAI_MONTH_ABBR = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
] as const;

/** Formats a Life Book event date using only the precision the server sent. */
export function formatLifeBookEventDate(date: LifeBookEventDate): string {
  if (date.precision === "unknown" || date.eventYear === null) return "ไม่ทราบวันที่";
  const month = date.eventMonth !== null ? THAI_MONTH_ABBR[date.eventMonth - 1] : undefined;
  if (date.precision === "year") return `พ.ศ. ${date.eventYear}`;
  if (date.precision === "month") {
    return month ? `${month} ${date.eventYear}` : `พ.ศ. ${date.eventYear}`;
  }
  if (date.eventDay === null) {
    return month ? `${month} ${date.eventYear}` : `พ.ศ. ${date.eventYear}`;
  }
  return month
    ? `${date.eventDay} ${month} ${date.eventYear}`
    : `${date.eventDay} ${date.eventYear}`;
}
