import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";

/** Permanently deletes a memory (K2); 204 has no envelope body. */
export async function requestDeleteMemory(params: {
  familyId: string;
  memoryId: string;
  expectedStatusRevision: number;
  idempotencyKey: string;
}): Promise<ApiEnvelope<null>> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/memories/${encodeURIComponent(params.memoryId)}`,
      {
        method: "DELETE",
        headers: withCsrfHeader({
          accept: "application/json",
          "content-type": "application/json",
          "Idempotency-Key": params.idempotencyKey,
        }),
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          confirmPermanent: true,
          expectedStatusRevision: params.expectedStatusRevision,
        }),
      },
    );
    if (response.status === 204) {
      return { ok: true, data: null, requestId: "no-content" };
    }
    return await readApiEnvelope<null>(response);
  } catch {
    return {
      ok: false,
      error: createFallbackApiErrorPayload(),
      requestId: "client-fallback",
    };
  }
}
