import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MediaLibraryDetailView } from "../types";

/** Restores a generally hidden source unless a consent hold blocks it (K2). */
export function requestUnhideMedia(params: {
  familyId: string;
  mediaId: string;
  expectedMediaRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MediaLibraryDetailView>> {
  return sendJsonEnvelope<MediaLibraryDetailView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/media/${encodeURIComponent(params.mediaId)}/unhide`,
    method: "POST",
    body: { confirmImpact: true, expectedMediaRevision: params.expectedMediaRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
