import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { StorageRequestCreateInput, StorageRequestView } from "../types";

export function requestCreateStorageRequest(params: {
  familyId: string;
  input: StorageRequestCreateInput;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<StorageRequestView>> {
  return sendJsonEnvelope<StorageRequestView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/storage-requests`,
    method: "POST",
    body: {
      requestedBytes: params.input.requestedBytes,
      ...(params.input.reason ? { reason: params.input.reason } : {}),
    },
    idempotencyKey: params.idempotencyKey,
  });
}
