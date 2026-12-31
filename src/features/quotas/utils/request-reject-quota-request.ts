import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { QuotaRequestView } from "../types";

export function requestRejectQuotaRequest(params: {
  familyId: string;
  requestId: string;
  expectedRequestRevision: number;
  reason?: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<QuotaRequestView>> {
  const body =
    params.reason === undefined
      ? { expectedRequestRevision: params.expectedRequestRevision }
      : {
          expectedRequestRevision: params.expectedRequestRevision,
          reason: params.reason,
        };
  return sendJsonEnvelope<QuotaRequestView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/quota-requests/${encodeURIComponent(params.requestId)}/reject`,
    method: "POST",
    body,
    idempotencyKey: params.idempotencyKey,
  });
}
