import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { AdminPrivacyRequestView } from "../types";

export function requestRejectAdminPrivacyRequest(params: {
  requestId: string;
  expectedRequestRevision: number;
  outcomeCode?: string;
  outcomeSummary?: string;
  reason?: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<AdminPrivacyRequestView>> {
  return sendJsonEnvelope<AdminPrivacyRequestView>({
    url: `/api/admin/privacy-requests/${encodeURIComponent(params.requestId)}/reject`,
    method: "POST",
    body: {
      expectedRequestRevision: params.expectedRequestRevision,
      ...(params.outcomeCode ? { outcomeCode: params.outcomeCode } : {}),
      ...(params.outcomeSummary ? { outcomeSummary: params.outcomeSummary } : {}),
      ...(params.reason ? { reason: params.reason } : {}),
    },
    idempotencyKey: params.idempotencyKey,
  });
}
