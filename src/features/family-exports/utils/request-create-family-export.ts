import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { FamilyExportView } from "../types";

export function requestCreateFamilyExport(params: {
  familyId: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<FamilyExportView>> {
  return sendJsonEnvelope<FamilyExportView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/exports`,
    method: "POST",
    body: {},
    idempotencyKey: params.idempotencyKey,
  });
}
