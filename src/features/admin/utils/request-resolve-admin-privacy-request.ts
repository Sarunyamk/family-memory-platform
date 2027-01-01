import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { AdminPrivacyRequestView } from "../types";

export function requestResolveAdminPrivacyRequest(params: {
  requestId: string;
  expectedRequestRevision: number;
  outcomeCode: string;
  outcomeSummary?: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<AdminPrivacyRequestView>> {
  return sendJsonEnvelope<AdminPrivacyRequestView>({
    url: `/api/admin/privacy-requests/${encodeURIComponent(params.requestId)}/resolve`,
    method: "POST",
    body: {
      expectedRequestRevision: params.expectedRequestRevision,
      outcomeCode: params.outcomeCode,
      ...(params.outcomeSummary ? { outcomeSummary: params.outcomeSummary } : {}),
    },
    idempotencyKey: params.idempotencyKey,
  });
}
