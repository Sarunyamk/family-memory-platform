import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { DeleteCapabilityOverrideResult } from "../types";

export function requestDeleteCapabilityOverride(params: {
  familyId: string;
  overrideId: string;
  expectedAuthorizationRevision: number;
  reason?: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<DeleteCapabilityOverrideResult>> {
  const body = {
    expectedAuthorizationRevision: params.expectedAuthorizationRevision,
    ...(params.reason ? { reason: params.reason } : {}),
  };
  return sendJsonEnvelope<DeleteCapabilityOverrideResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/capability-overrides/${encodeURIComponent(params.overrideId)}`,
    method: "DELETE",
    body,
    idempotencyKey: params.idempotencyKey,
  });
}
