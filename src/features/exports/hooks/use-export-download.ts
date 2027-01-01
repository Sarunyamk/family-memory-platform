"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { EXPORTS_CONTENT } from "../constants/exports-content";
import type { DownloadMyExportResult, MyExportView } from "../types";
import { resolveExportErrorMessage } from "../utils/resolve-export-error-message";

export function useExportDownload(params: {
  exportJob: MyExportView;
  onDownload: (exportId: string) => Promise<DownloadMyExportResult>;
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
        code === API_ERROR_CODES.exportNotReady
      ) {
        setStale(true);
        return;
      }
      setErrorMessage(resolveExportErrorMessage(result.error));
      return;
    }
    setSuccessMessage(EXPORTS_CONTENT.downloadSuccessMessage);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    pending,
    errorMessage,
    stale,
    successMessage,
    download,
    reloadLatest,
  };
}
