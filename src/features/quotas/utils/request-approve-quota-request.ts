import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { ApproveQuotaRequestResult } from "../types";

export function requestApproveQuotaRequest(params: {
  familyId: string;
  requestId: string;
  grantedCeiling: number;
  expectedRequestRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<ApproveQuotaRequestResult>> {
  return sendJsonEnvelope<ApproveQuotaRequestResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/quota-requests/${encodeURIComponent(params.requestId)}/approve`,
    method: "POST",
    body: {
      grantedCeiling: params.grantedCeiling,
      expectedRequestRevision: params.expectedRequestRevision,
    },
    idempotencyKey: params.idempotencyKey,
  });
}
