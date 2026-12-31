import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { QuotaFeature } from "@/domain/constants/quotas";
import type { DirectAdjustQuotaResult } from "../types";

export function requestAdjustQuota(params: {
  familyId: string;
  userId: string;
  feature: QuotaFeature;
  ceiling: number;
  expectedRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<DirectAdjustQuotaResult>> {
  return sendJsonEnvelope<DirectAdjustQuotaResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/quotas/${encodeURIComponent(params.userId)}/${encodeURIComponent(params.feature)}`,
    method: "PUT",
    body: { ceiling: params.ceiling, expectedRevision: params.expectedRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
