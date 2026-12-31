import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";

/** Removes one group membership (K2); 204 has no envelope body. */
export async function requestRemoveGroupMember(params: {
  familyId: string;
  groupId: string;
  userId: string;
  expectedGroupRevision: number;
  idempotencyKey: string;
}): Promise<ApiEnvelope<null>> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/groups/${encodeURIComponent(params.groupId)}/memberships/${encodeURIComponent(params.userId)}`,
      {
        method: "DELETE",
        headers: withCsrfHeader({
          accept: "application/json",
          "content-type": "application/json",
          "Idempotency-Key": params.idempotencyKey,
        }),
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ expectedGroupRevision: params.expectedGroupRevision }),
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
