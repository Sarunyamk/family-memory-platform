import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import type { MediaUploadAuthorizationData } from "@/features/media/types";

export async function requestMemoryDraftMediaUpload(params: {
  familyId: string;
  memoryId: string;
  file: File;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MediaUploadAuthorizationData>> {
  const purpose = params.file.type.startsWith("video/")
    ? "memory_scene_video"
    : "memory_scene_image";
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/memories/${encodeURIComponent(params.memoryId)}/draft/media-uploads`,
      {
        method: "POST",
        headers: withCsrfHeader({
          "content-type": "application/json",
          accept: "application/json",
          "Idempotency-Key": params.idempotencyKey,
        }),
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          purpose,
          declaredByteSize: params.file.size,
          ...(params.file.type ? { declaredMimeType: params.file.type } : {}),
          consentAttestation: true,
          aiGenerated: false,
        }),
      },
    );
    return await readApiEnvelope<MediaUploadAuthorizationData>(response);
  } catch {
    return { ok: false, error: createFallbackApiErrorPayload(), requestId: "client-fallback" };
  }
}
