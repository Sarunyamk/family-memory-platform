import { getAuditDateTimeParts } from "./get-audit-date-time-parts";

export function toAuditDateTimeInputValue(value: string, timeZone: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) return "";
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "";
  try {
    const parts = getAuditDateTimeParts(parsed.getTime(), timeZone);
    const year = String(parts.year).padStart(4, "0");
    const month = String(parts.month).padStart(2, "0");
    const day = String(parts.day).padStart(2, "0");
    const hour = String(parts.hour).padStart(2, "0");
    const minute = String(parts.minute).padStart(2, "0");
    return `${year}-${month}-${day}T${hour}:${minute}`;
  } catch {
    return "";
  }
}
