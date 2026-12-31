import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { UpdateStorageCapResult } from "../types";

export function requestUpdateStorageCap(params: {
  familyId: string;
  storageCapBytes: number;
  expectedRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<UpdateStorageCapResult>> {
  return sendJsonEnvelope<UpdateStorageCapResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/storage-cap`,
    method: "PATCH",
    body: {
      storageCapBytes: params.storageCapBytes,
      expectedRevision: params.expectedRevision,
    },
    idempotencyKey: params.idempotencyKey,
  });
}
