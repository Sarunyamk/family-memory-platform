import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import type { MediaUploadCompleteResult } from "@/features/media/types";

/** Completes upload processing (image validation/derivatives) and returns mediaId. */
export async function requestCompleteMediaUpload(params: {
  familyId: string;
  uploadId: string;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MediaUploadCompleteResult>> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/media-uploads/${encodeURIComponent(params.uploadId)}/complete`,
      {
        method: "POST",
        headers: withCsrfHeader({
          accept: "application/json",
          "Idempotency-Key": params.idempotencyKey,
        }),
        credentials: "same-origin",
        cache: "no-store",
      },
    );
    return await readApiEnvelope<MediaUploadCompleteResult>(response);
  } catch {
    return {
      ok: false,
      error: createFallbackApiErrorPayload(),
      requestId: "client-fallback",
    };
  }
}
