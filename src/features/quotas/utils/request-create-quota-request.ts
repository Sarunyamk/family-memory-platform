import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { QuotaRequestCreateInput, QuotaRequestView } from "../types";

export function requestCreateQuotaRequest(params: {
  familyId: string;
  input: QuotaRequestCreateInput;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<QuotaRequestView>> {
  return sendJsonEnvelope<QuotaRequestView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/quota-requests`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
