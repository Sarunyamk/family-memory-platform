import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";

/** Revokes one family invitation (K2); 204 has no envelope body. */
export async function requestRevokeFamilyInvitation(params: {
  familyId: string;
  invitationId: string;
  idempotencyKey: string;
}): Promise<ApiEnvelope<null>> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/invitations/${encodeURIComponent(params.invitationId)}/revoke`,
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
