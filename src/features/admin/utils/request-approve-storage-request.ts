import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { ApproveStorageRequestResult } from "../types";

export function requestApproveStorageRequest(params: {
  familyId: string;
  requestId: string;
  grantedBytes: number;
  expectedRequestRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<ApproveStorageRequestResult>> {
  return sendJsonEnvelope<ApproveStorageRequestResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/storage-requests/${encodeURIComponent(params.requestId)}/approve`,
    method: "POST",
    body: {
      grantedBytes: params.grantedBytes,
      expectedRequestRevision: params.expectedRequestRevision,
    },
    idempotencyKey: params.idempotencyKey,
  });
}
