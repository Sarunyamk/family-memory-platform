import type { MediaUploadAuthorizationData } from "@/features/media/types";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";

/** Starts a Board-context image upload and returns its presigned PUT URL. */
export function requestBoardMediaUpload(params: {
  familyId: string;
  boardId: string;
  file: File;
  consentAttestation: boolean;
  aiGenerated: boolean;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MediaUploadAuthorizationData>> {
  return sendJsonEnvelope<MediaUploadAuthorizationData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/media-uploads`,
    method: "POST",
    body: {
      purpose: "board_object_image",
      declaredByteSize: params.file.size,
      ...(params.file.type ? { declaredMimeType: params.file.type } : {}),
      consentAttestation: params.consentAttestation,
      aiGenerated: params.aiGenerated,
    },
    idempotencyKey: params.idempotencyKey,
  });
}
