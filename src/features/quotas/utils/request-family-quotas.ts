import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { FamilyQuotasView } from "../types";

export function requestFamilyQuotas(params: {
  familyId: string;
  userId?: string;
}): ReturnType<typeof getJsonEnvelope<FamilyQuotasView>> {
  const search = params.userId ? `?userId=${encodeURIComponent(params.userId)}` : "";
  return getJsonEnvelope<FamilyQuotasView>(
    `/api/families/${encodeURIComponent(params.familyId)}/quotas${search}`,
  );
}
