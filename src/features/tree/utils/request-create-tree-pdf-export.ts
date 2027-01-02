import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { TreePdfExportJobView, TreePdfExportRequestInput } from "../types";

export function requestCreateTreePdfExport(params: {
  familyId: string;
  input: TreePdfExportRequestInput;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<TreePdfExportJobView>> {
  return sendJsonEnvelope<TreePdfExportJobView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/tree/exports`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
