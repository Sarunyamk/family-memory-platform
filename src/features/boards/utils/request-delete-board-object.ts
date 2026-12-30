import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";

/** Deletes one board object; 204 has no envelope body. */
export async function requestDeleteBoardObject(params: {
  familyId: string;
  boardId: string;
  objectId: string;
  expectedObjectRevision: number;
  editSessionId: string;
  clientInstanceId: string;
  idempotencyKey: string;
}): Promise<ApiEnvelope<null>> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects/${encodeURIComponent(params.objectId)}`,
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
          expectedObjectRevision: params.expectedObjectRevision,
          editSessionId: params.editSessionId,
          clientInstanceId: params.clientInstanceId,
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
