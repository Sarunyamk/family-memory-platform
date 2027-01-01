import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MyPrivacyRequestView } from "../types";

export function requestWithdrawOwnPrivacyRequest(params: {
  requestId: string;
  expectedRequestRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<MyPrivacyRequestView>> {
  return sendJsonEnvelope<MyPrivacyRequestView>({
    url: `/api/me/privacy-requests/${encodeURIComponent(params.requestId)}/withdraw`,
    method: "POST",
    body: { expectedRequestRevision: params.expectedRequestRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
