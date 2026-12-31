import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { StorageRequestView } from "../types";

export function requestCancelStorageRequest(params: {
  familyId: string;
  requestId: string;
  expectedRequestRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<StorageRequestView>> {
  return sendJsonEnvelope<StorageRequestView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/storage-requests/${encodeURIComponent(params.requestId)}/cancel`,
    method: "POST",
    body: { expectedRequestRevision: params.expectedRequestRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
