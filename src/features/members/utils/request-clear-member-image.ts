import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import type { MemberImageKind, MemberImageMutationResult } from "../types";

/** Removes the member portrait/cardImage reference without deleting the media file. */
export async function requestClearMemberImage(params: {
  familyId: string;
  memberId: string;
  kind: MemberImageKind;
  expectedProfileRevision: number;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MemberImageMutationResult>> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}/images/${params.kind}`,
      {
        method: "DELETE",
        headers: withCsrfHeader({
          "content-type": "application/json",
          accept: "application/json",
          "Idempotency-Key": params.idempotencyKey,
        }),
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ expectedProfileRevision: params.expectedProfileRevision }),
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
