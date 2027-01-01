import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import type { DownloadFamilyExportResult } from "../types";

function resolveDownloadFilename(disposition: string | null, exportId: string): string {
  const match = disposition ? /filename="([^"]+)"/.exec(disposition) : null;
  return match?.[1] ?? `our-roots-family-export-${exportId}.zip`;
}

/**
 * Downloads a Family export artifact through the authenticated POST endpoint
 * and hands the blob to the browser save dialog. No bearer/static URL is used.
 */
export async function requestDownloadFamilyExport(params: {
  familyId: string;
  exportId: string;
}): Promise<DownloadFamilyExportResult> {
  try {
    const response = await fetch(
      `/api/families/${encodeURIComponent(params.familyId)}/exports/${encodeURIComponent(params.exportId)}/download`,
      {
        method: "POST",
        headers: withCsrfHeader({ accept: "application/zip" }),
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
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
    return { ok: true };
  } catch {
    return { ok: false, error: createFallbackApiErrorPayload() };
  }
}
