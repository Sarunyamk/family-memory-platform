"use client";

import { useEffect, useRef, useState } from "react";
import { formatStorageBytes } from "@/lib/format/format-storage-bytes";
import { TREE_PDF_CONTENT } from "../constants/tree-pdf-content";
import type { TreePdfExportRequestInput, TreePdfExportScope } from "../types";
import { requestCreateTreePdfExport } from "../utils/request-create-tree-pdf-export";
import { requestFetchTreePdfExport } from "../utils/request-fetch-tree-pdf-export";
import { requestGetTreePdfExport } from "../utils/request-get-tree-pdf-export";
import { resolveTreePdfErrorMessage } from "../utils/resolve-tree-pdf-error-message";
import {
  clearStoredTreePdfExportId,
  readStoredTreePdfExportId,
  storeTreePdfExportId,
} from "../utils/tree-pdf-preview-storage";

function isTerminalTreePdfDownloadError(code: string): boolean {
  return (
    code === "NOT_FOUND_OR_NO_ACCESS" ||
    code === "ACTION_FORBIDDEN" ||
    code === "EXPORT_INVALIDATED" ||
    code === "EXPORT_EXPIRED" ||
    code === "EXPORT_NOT_READY"
  );
}

export type TreePdfPreviewState = {
  exportId: string;
  blobUrl: string;
  filename: string;
  fileSizeLabel: string;
};

export function useTreePdfExport(params: {
  familyId: string;
  activeGroupId: string | null;
  generationValues: readonly number[];
}) {
  const { familyId, activeGroupId, generationValues } = params;
  const firstGeneration = generationValues[0] ?? 1;
  const lastGeneration =
    generationValues.length > 0
      ? (generationValues[generationValues.length - 1] ?? firstGeneration)
      : firstGeneration;
  const [scope, setScope] = useState<TreePdfExportScope>("whole");
  const [generationFrom, setGenerationFrom] = useState(firstGeneration);
  const [generationTo, setGenerationTo] = useState(lastGeneration);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState<TreePdfPreviewState | null>(null);
  const [resumableExportId, setResumableExportId] = useState<string | null>(null);
  const [createdExportId, setCreatedExportId] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const storedExportId = readStoredTreePdfExportId(familyId);
    if (!storedExportId) return;
    let cancelled = false;
    void (async () => {
      const envelope = await requestGetTreePdfExport({ familyId, exportId: storedExportId });
      if (cancelled) return;
      if (!envelope.ok) {
        if (
          envelope.error.code === "NOT_FOUND_OR_NO_ACCESS" ||
          envelope.error.code === "ACTION_FORBIDDEN"
        ) {
          clearStoredTreePdfExportId(familyId);
        }
        return;
      }
      if (envelope.data.status !== "ready" || envelope.data.invalidatedAt) {
        clearStoredTreePdfExportId(familyId);
        return;
      }
      setResumableExportId(storedExportId);
    })();
    return () => {
      cancelled = true;
    };
  }, [familyId]);

  function buildInput(): TreePdfExportRequestInput | null {
    if (scope === "whole") return { scope };
    if (scope === "branch") {
      return activeGroupId
        ? { scope, rootContext: "group", groupContext: activeGroupId }
        : { scope, rootContext: "family" };
    }
    if (generationFrom > generationTo) {
      setErrorMessage(TREE_PDF_CONTENT.exportPanelGenerationInvalid);
      return null;
    }
    return { scope, generationFrom, generationTo };
  }

  async function loadPreview(exportId: string): Promise<boolean> {
    const result = await requestFetchTreePdfExport({ familyId, exportId });
    if (!result.ok) {
      if (isTerminalTreePdfDownloadError(result.error.code)) {
        clearStoredTreePdfExportId(familyId);
        setResumableExportId(null);
        setCreatedExportId(null);
      } else {
        setCreatedExportId(exportId);
      }
      setErrorMessage(resolveTreePdfErrorMessage(result.error));
      return false;
    }
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    const blobUrl = URL.createObjectURL(result.blob);
    blobUrlRef.current = blobUrl;
    setCreatedExportId(null);
    setErrorMessage(null);
    setResumableExportId(null);
    setPreview({
      exportId,
      blobUrl,
      filename: result.filename,
      fileSizeLabel: formatStorageBytes(result.blob.size),
    });
    return true;
  }

  async function createPreview(): Promise<void> {
    if (pending) return;
    const input = buildInput();
    if (!input) return;
    setPending(true);
    setErrorMessage(null);
    const envelope = await requestCreateTreePdfExport({
      familyId,
      input,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (!envelope.ok) {
      setPending(false);
      setErrorMessage(resolveTreePdfErrorMessage(envelope.error));
      return;
    }
    storeTreePdfExportId({ familyId, exportId: envelope.data.exportId });
    setResumableExportId(null);
    await loadPreview(envelope.data.exportId);
    setPending(false);
  }

  async function retryPreviewDownload(): Promise<void> {
    if (!createdExportId || pending) return;
    setPending(true);
    setErrorMessage(null);
    await loadPreview(createdExportId);
    setPending(false);
  }

  async function resumeSavedPreview(): Promise<void> {
    if (!resumableExportId || pending) return;
    setPending(true);
    setErrorMessage(null);
    await loadPreview(resumableExportId);
    setPending(false);
  }

  return {
    scope,
    setScope,
    generationFrom,
    setGenerationFrom,
    generationTo,
    setGenerationTo,
    generationValues,
    activeGroupId,
    pending,
    errorMessage,
    preview,
    resumableExportId,
    createdExportId,
    createPreview,
    retryPreviewDownload,
    resumeSavedPreview,
  };
}
