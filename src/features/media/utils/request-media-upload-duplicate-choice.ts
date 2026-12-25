import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MediaUploadDuplicateChoiceResult } from "@/features/media/types";

export type DuplicateChoiceRequestInput =
  { choice: "use_existing"; existingMediaId: string } | { choice: "upload_new" };

/** Resolves an exact-duplicate upload with an explicit use-existing/upload-new choice. */
export function requestMediaUploadDuplicateChoice(params: {
  familyId: string;
  uploadId: string;
  input: DuplicateChoiceRequestInput;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MediaUploadDuplicateChoiceResult>> {
  return sendJsonEnvelope<MediaUploadDuplicateChoiceResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/media-uploads/${encodeURIComponent(params.uploadId)}/duplicate-choice`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
