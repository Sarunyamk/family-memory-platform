import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MediaLibraryDetailView } from "../types";

export type UpdateMediaMetadataInput = {
  name?: string | null;
  photoDate?: string | null;
  tagMemberIds?: string[] | null;
  expectedMediaRevision: number;
};

/** Updates optional source metadata; server enforces uploader/FO + revision. */
export function requestUpdateMediaMetadata(params: {
  familyId: string;
  mediaId: string;
  input: UpdateMediaMetadataInput;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MediaLibraryDetailView>> {
  return sendJsonEnvelope<MediaLibraryDetailView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/media/${encodeURIComponent(params.mediaId)}`,
    method: "PATCH",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
