import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { AdminStorageRequestRecord } from "../types";

export function requestRejectStorageRequest(params: {
  familyId: string;
  requestId: string;
  expectedRequestRevision: number;
  reason?: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<AdminStorageRequestRecord>> {
  return sendJsonEnvelope<AdminStorageRequestRecord>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/storage-requests/${encodeURIComponent(params.requestId)}/reject`,
    method: "POST",
    body: {
      expectedRequestRevision: params.expectedRequestRevision,
      ...(params.reason ? { reason: params.reason } : {}),
    },
    idempotencyKey: params.idempotencyKey,
  });
}
