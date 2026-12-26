import type { MemoryEventDateView } from "@/domain/schemas/memory";
import { MEMORIES_CONTENT } from "../constants/memories-content";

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

/** Formats a memory Event Date using only the precision sent by the API. */
export function formatMemoryEventDate(date: MemoryEventDateView): string {
  if (date.precision === "unknown") return MEMORIES_CONTENT.dateUnknown;
  if (date.precision === "year") return `พ.ศ. ${date.year}`;
  if (date.precision === "month") {
    return `${THAI_MONTH_ABBR[date.month - 1] ?? ""} ${date.year}`;
  }
  return `${date.day} ${THAI_MONTH_ABBR[date.month - 1] ?? ""} ${date.year}`;
}
