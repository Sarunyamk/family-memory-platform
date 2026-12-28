import type { MemberProfileApiView } from "../types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Extracts `error.details.latest` from a profile REVISION_CONFLICT response
 * after a shallow shape check so the form can show the latest server state
 * while preserving the user's unsaved input.
 */
export function readConflictLatestMember(
  details: Record<string, unknown> | undefined,
): MemberProfileApiView | null {
  const latest = details?.latest;
  if (!isRecord(latest)) return null;
  if (
    typeof latest.memberId !== "string" ||
    typeof latest.familyId !== "string" ||
    typeof latest.nickname !== "string" ||
    typeof latest.profileRevision !== "number" ||
    typeof latest.birthYearUnknown !== "boolean" ||
    (latest.birthYear !== null && typeof latest.birthYear !== "number") ||
    (latest.birthMonth !== null && typeof latest.birthMonth !== "number") ||
    (latest.birthDay !== null && typeof latest.birthDay !== "number") ||
    (latest.lifeBookColor !== null && typeof latest.lifeBookColor !== "string") ||
    (latest.deathYear !== null && typeof latest.deathYear !== "number") ||
    typeof latest.lifeStatus !== "string" ||
    !["living", "deceased", "unknown"].includes(latest.lifeStatus)
  ) {
    return null;
  }
  return latest as unknown as MemberProfileApiView;
}
