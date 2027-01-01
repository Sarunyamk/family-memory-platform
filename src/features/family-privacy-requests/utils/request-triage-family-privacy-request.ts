import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { FamilyPrivacyRequestView } from "../types";

export function requestTriageFamilyPrivacyRequest(params: {
  familyId: string;
  requestId: string;
  expectedRequestRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<FamilyPrivacyRequestView>> {
  return sendJsonEnvelope<FamilyPrivacyRequestView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/privacy-requests/${encodeURIComponent(params.requestId)}/triage`,
    method: "POST",
    body: { expectedRequestRevision: params.expectedRequestRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
