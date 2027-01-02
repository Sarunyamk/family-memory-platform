import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";

/** Revokes one unused creation grant (K2); 204 has no envelope body. */
export async function requestRevokeCreationGrant(params: {
  familyId: string;
  grantId: string;
  idempotencyKey: string;
}): Promise<ApiEnvelope<null>> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/creation-grants/${encodeURIComponent(params.grantId)}`,
      {
        method: "DELETE",
        headers: withCsrfHeader({
          accept: "application/json",
          "Idempotency-Key": params.idempotencyKey,
        }),
        credentials: "same-origin",
        cache: "no-store",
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
