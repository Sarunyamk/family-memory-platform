"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { FAMILY_EXPORTS_CONTENT } from "../constants/family-exports-content";
import type { DownloadFamilyExportResult, FamilyExportView } from "../types";
import { resolveFamilyExportErrorMessage } from "../utils/resolve-family-export-error-message";

export function useFamilyExportDownload(params: {
  exportJob: FamilyExportView;
  onDownload: (exportId: string) => Promise<DownloadFamilyExportResult>;
}) {
  const { exportJob, onDownload } = params;
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function download(): Promise<void> {
    if (pending) return;
    setPending(true);
    setErrorMessage(null);
    setStale(false);
    setSuccessMessage(null);
    const result = await onDownload(exportJob.exportId);
    setPending(false);
    if (!result.ok) {
      const code = result.error.code;
      if (
        code === API_ERROR_CODES.exportExpired ||
        code === API_ERROR_CODES.exportInvalidated ||
        code === API_ERROR_CODES.exportNotReady ||
        code === API_ERROR_CODES.actionForbidden ||
        code === API_ERROR_CODES.notFoundOrNoAccess
      ) {
        setStale(true);
        return;
      }
      setErrorMessage(resolveFamilyExportErrorMessage(result.error));
      return;
    }
    setSuccessMessage(FAMILY_EXPORTS_CONTENT.downloadSuccessMessage);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return { pending, errorMessage, stale, successMessage, download, reloadLatest };
}
