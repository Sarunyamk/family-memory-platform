import { computeQuotaRemaining } from "@/domain/quotas/quota-rules";
import type { FamilyQuotasView, QuotaRecordView } from "../types";

/** Applies one quota mutation result to a cached family quota view. */
export function applyQuotaRecord(
  view: FamilyQuotasView,
  record: QuotaRecordView,
): FamilyQuotasView {
  return {
    ...view,
    quotas: view.quotas.map((quota) =>
      quota.feature === record.feature
        ? {
            ...quota,
            ceiling: record.ceiling,
            remaining: computeQuotaRemaining(quota.used, record.ceiling),
            revision: record.revision,
          }
        : quota,
    ),
  };
}
