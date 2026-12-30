import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import type { SetTreeRootResponseData } from "../types";

/**
 * Calls PUT /api/families/{familyId}/tree/root with a fresh idempotency key
 * and expectedTreeRevision. Network/parse failures map to the shared generic
 * API error envelope.
 */
export async function requestSetTreeRoot(params: {
  familyId: string;
  groupId?: string | null;
  memberIds: readonly string[];
  expectedTreeRevision: number;
  idempotencyKey: string;
}): Promise<ApiEnvelope<SetTreeRootResponseData>> {
  try {
    const familyBase = `/api/families/${encodeURIComponent(params.familyId)}`;
    const endpoint = params.groupId
      ? `${familyBase}/groups/${encodeURIComponent(params.groupId)}/tree/root`
      : `${familyBase}/tree/root`;
    const response = await fetch(endpoint, {
      method: "PUT",
      headers: withCsrfHeader({
        "content-type": "application/json",
        accept: "application/json",
        "Idempotency-Key": params.idempotencyKey,
      }),
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({
        memberIds: params.memberIds,
        expectedTreeRevision: params.expectedTreeRevision,
      }),
    });
    return await readApiEnvelope<SetTreeRootResponseData>(response);
  } catch {
    return {
      ok: false,
      error: createFallbackApiErrorPayload(),
      requestId: "client-fallback",
    };
  }
}
