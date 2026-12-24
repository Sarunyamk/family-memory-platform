import type { MediaLibraryDetailView } from "../types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Extracts `error.details.latest` from a media REVISION_CONFLICT response
 * after a shallow shape check so the UI can show the latest server state while
 * keeping the caller's unsaved form input.
 */
export function readConflictLatestMedia(
  details: Record<string, unknown> | undefined,
): MediaLibraryDetailView | null {
  const latest = details?.latest;
  if (!isRecord(latest)) return null;
  if (typeof latest.mediaId !== "string" || typeof latest.revision !== "number") return null;
  if (!isRecord(latest.sourceMetadata)) return null;
  if (!Array.isArray(latest.sourceMetadata.tagMemberIds)) return null;
  return latest as unknown as MediaLibraryDetailView;
}
