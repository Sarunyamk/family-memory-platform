import { getJsonEnvelope } from "@/lib/api/get-json-envelope";
import type { TreePdfExportJobView } from "../types";

export function requestGetTreePdfExport(params: {
  familyId: string;
  exportId: string;
}): ReturnType<typeof getJsonEnvelope<TreePdfExportJobView>> {
  return getJsonEnvelope<TreePdfExportJobView>(
    `/api/families/${encodeURIComponent(params.familyId)}/tree/exports/${encodeURIComponent(params.exportId)}`,
  );
}
