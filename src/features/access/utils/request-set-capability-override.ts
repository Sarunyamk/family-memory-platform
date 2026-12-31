import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { CapabilityOverrideInput, SetCapabilityOverrideResult } from "../types";

export function requestSetCapabilityOverride(params: {
  familyId: string;
  userId: string;
  input: CapabilityOverrideInput;
  expectedAuthorizationRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<SetCapabilityOverrideResult>> {
  const body = {
    capability: params.input.capability,
    scope: params.input.scope,
    ...(params.input.scope === "group" ? { groupId: params.input.groupId } : {}),
    effect: params.input.effect,
    expectedAuthorizationRevision: params.expectedAuthorizationRevision,
    ...(params.input.reason ? { reason: params.input.reason } : {}),
  };
  return sendJsonEnvelope<SetCapabilityOverrideResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/capability-overrides/${encodeURIComponent(params.userId)}`,
    method: "PUT",
    body,
    idempotencyKey: params.idempotencyKey,
  });
}
