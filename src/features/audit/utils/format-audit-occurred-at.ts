import { FAMILY_AUDIT_CONTENT } from "../constants/audit-content";

export function formatAuditOccurredAt(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return FAMILY_AUDIT_CONTENT.occurredAtFallback;
  try {
    return new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}
