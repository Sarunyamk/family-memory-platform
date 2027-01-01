import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { CreateFamilyPrivacyRequestFormInput, FamilyPrivacyRequestView } from "../types";

export function requestCreateFamilyPrivacyRequest(params: {
  familyId: string;
  input: CreateFamilyPrivacyRequestFormInput;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<FamilyPrivacyRequestView>> {
  return sendJsonEnvelope<FamilyPrivacyRequestView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/privacy-requests`,
    method: "POST",
    body: {
      memberId: params.input.memberId,
      type: params.input.type,
      ...(params.input.summary ? { summary: params.input.summary } : {}),
    },
    idempotencyKey: params.idempotencyKey,
  });
}
