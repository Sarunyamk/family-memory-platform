import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { QuotaRequestView } from "../types";

export function requestCancelQuotaRequest(params: {
  familyId: string;
  requestId: string;
  expectedRequestRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<QuotaRequestView>> {
  return sendJsonEnvelope<QuotaRequestView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/quota-requests/${encodeURIComponent(params.requestId)}/cancel`,
    method: "POST",
    body: { expectedRequestRevision: params.expectedRequestRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
