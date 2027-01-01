import { createFallbackApiErrorPayload } from "@/lib/api/api-error-payload";
import { withCsrfHeader } from "@/lib/api/csrf";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import type { DownloadMyExportResult } from "../types";

function resolveDownloadFilename(disposition: string | null, exportId: string): string {
  const match = disposition ? /filename="([^"]+)"/.exec(disposition) : null;
  return match?.[1] ?? `our-roots-export-${exportId}.zip`;
}

/**
 * Downloads the private export artifact through the authenticated POST
 * endpoint and hands the blob to the browser save dialog. No bearer/static
 * URL is ever exposed.
 */
export async function requestDownloadMyExport(exportId: string): Promise<DownloadMyExportResult> {
  try {
    const response = await fetch(`/api/me/exports/${encodeURIComponent(exportId)}/download`, {
      method: "POST",
      headers: withCsrfHeader({ accept: "application/zip" }),
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!response.ok) {
      const envelope = await readApiEnvelope<never>(response);
      return {
        ok: false,
        error: envelope.ok ? createFallbackApiErrorPayload() : envelope.error,
      };
    }
    const blob = await response.blob();
    const filename = resolveDownloadFilename(response.headers.get("content-disposition"), exportId);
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
