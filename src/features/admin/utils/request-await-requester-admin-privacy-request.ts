import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { AdminPrivacyRequestView } from "../types";

export function requestAwaitRequesterAdminPrivacyRequest(params: {
  requestId: string;
  expectedRequestRevision: number;
  reason: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<AdminPrivacyRequestView>> {
  return sendJsonEnvelope<AdminPrivacyRequestView>({
    url: `/api/admin/privacy-requests/${encodeURIComponent(params.requestId)}/await-requester`,
    method: "POST",
    body: {
      expectedRequestRevision: params.expectedRequestRevision,
      reason: params.reason,
    },
    idempotencyKey: params.idempotencyKey,
  });
}
