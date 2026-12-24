import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MediaLibraryDetailView } from "../types";

/** Hides the source file everywhere after impact confirmation (K2 mutation). */
export function requestHideMedia(params: {
  familyId: string;
  mediaId: string;
  expectedMediaRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MediaLibraryDetailView>> {
  return sendJsonEnvelope<MediaLibraryDetailView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/media/${encodeURIComponent(params.mediaId)}/hide`,
    method: "POST",
    body: { confirmImpact: true, expectedMediaRevision: params.expectedMediaRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
