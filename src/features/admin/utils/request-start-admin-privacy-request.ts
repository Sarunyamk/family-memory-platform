import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { AdminPrivacyRequestView } from "../types";

export function requestStartAdminPrivacyRequest(params: {
  requestId: string;
  expectedRequestRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<AdminPrivacyRequestView>> {
  return sendJsonEnvelope<AdminPrivacyRequestView>({
    url: `/api/admin/privacy-requests/${encodeURIComponent(params.requestId)}/start`,
    method: "POST",
    body: { expectedRequestRevision: params.expectedRequestRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
