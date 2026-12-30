import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import type { MemberImageKind, MemberImageMutationResult } from "../types";

/** Attaches a ready Media row to the member's portrait/cardImage slot. */
export async function requestSetMemberImage(params: {
  familyId: string;
  memberId: string;
  kind: MemberImageKind;
  mediaId: string;
  expectedProfileRevision: number;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MemberImageMutationResult>> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}/images/${params.kind}`,
      {
        method: "PUT",
        headers: withCsrfHeader({
          "content-type": "application/json",
          accept: "application/json",
          "Idempotency-Key": params.idempotencyKey,
        }),
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          mediaId: params.mediaId,
          expectedProfileRevision: params.expectedProfileRevision,
        }),
      },
    );
    return await readApiEnvelope<MemberImageMutationResult>(response);
  } catch {
    return {
      ok: false,
      error: createFallbackApiErrorPayload(),
      requestId: "client-fallback",
    };
  }
}
