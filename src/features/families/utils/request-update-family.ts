import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { FamilySettingsUpdateResult } from "../types";

export function requestUpdateFamily(params: {
  familyId: string;
  input: {
    name: string;
    timezone: string;
    expectedRevision: number;
  };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<FamilySettingsUpdateResult>> {
  return sendJsonEnvelope<FamilySettingsUpdateResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}`,
    method: "PATCH",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
