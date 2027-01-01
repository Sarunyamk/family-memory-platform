import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { AdminPrivacyRequestView } from "../types";

export function requestWithdrawAdminPrivacyRequest(params: {
  requestId: string;
  expectedRequestRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<AdminPrivacyRequestView>> {
  return sendJsonEnvelope<AdminPrivacyRequestView>({
    url: `/api/admin/privacy-requests/${encodeURIComponent(params.requestId)}/withdraw`,
    method: "POST",
    body: { expectedRequestRevision: params.expectedRequestRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
