import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";

/** Revokes one own account session (K0); 204 has no envelope body. */
export async function requestRevokeAccountSession(sessionId: string): Promise<ApiEnvelope<null>> {
  try {
    const response = await fetch(`/api/me/sessions/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
      headers: withCsrfHeader({ accept: "application/json" }),
      credentials: "same-origin",
      cache: "no-store",
    });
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
