import { FAMILY_AUDIT_CONTENT } from "../constants/audit-content";

export function formatAuditChangeSummary(summary: unknown): string {
  if (summary === null || summary === undefined) {
    return FAMILY_AUDIT_CONTENT.occurredAtFallback;
  }
  if (typeof summary === "string") return summary;
  try {
    return JSON.stringify(summary, null, 2) ?? FAMILY_AUDIT_CONTENT.occurredAtFallback;
  } catch {
    return FAMILY_AUDIT_CONTENT.occurredAtFallback;
  }
}
