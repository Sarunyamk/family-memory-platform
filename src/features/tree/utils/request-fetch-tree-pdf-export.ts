import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";

export type FetchTreePdfExportResult =
  { ok: true; blob: Blob; filename: string } | { ok: false; error: ApiErrorPayload };

function resolveDownloadFilename(disposition: string | null, exportId: string): string {
  const match = disposition ? /filename="([^"]+)"/.exec(disposition) : null;
  return match?.[1] ?? `our-roots-tree-export-${exportId}.pdf`;
}

/**
 * Downloads the authenticated tree PDF artifact via the POST download endpoint
 * as a blob so the UI can show a preview before saving. No static/bearer URL.
 */
export async function requestFetchTreePdfExport(params: {
  familyId: string;
  exportId: string;
}): Promise<FetchTreePdfExportResult> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/tree/exports/${encodeURIComponent(params.exportId)}/download`,
      {
        method: "POST",
        headers: withCsrfHeader({ accept: "application/pdf" }),
        credentials: "same-origin",
        cache: "no-store",
      },
    );
    if (!response.ok) {
      const envelope = await readApiEnvelope<never>(response);
      return {
        ok: false,
        error: envelope.ok ? createFallbackApiErrorPayload() : envelope.error,
      };
    }
    const blob = await response.blob();
    const filename = resolveDownloadFilename(
      response.headers.get("content-disposition"),
      params.exportId,
    );
    return { ok: true, blob, filename };
  } catch {
    return { ok: false, error: createFallbackApiErrorPayload() };
  }
}
