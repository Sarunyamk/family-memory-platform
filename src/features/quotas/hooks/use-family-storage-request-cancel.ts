"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import type { StorageRequestView } from "../types";

export function useFamilyStorageRequestCancel(params: {
  request: StorageRequestView;
  onCancel: (
    requestId: string,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<StorageRequestView>>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const { request, onCancel, triggerRef, containerRef, cancelRef } = params;
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorTitle, setErrorTitle] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const isCancelling = pending && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy: isCancelling,
    onCancel: () => setConfirming(false),
    triggerRef,
    containerRef,
    cancelRef,
  });

  function openConfirm(): void {
    setErrorTitle(null);
    setErrorMessage(null);
    setConflict(false);
    setConfirming(true);
  }

  function closeConfirm(): void {
    setConfirming(false);
  }

  async function confirmCancel(): Promise<void> {
    if (pending) return;
    setPending(true);
    setErrorTitle(null);
    setErrorMessage(null);
    setConflict(false);
    const envelope = await onCancel(request.requestId, request.revision);
    setPending(false);
    setConfirming(false);
    if (!envelope.ok) {
      const code = envelope.error.code;
      if (code === API_ERROR_CODES.revisionConflict || code === API_ERROR_CODES.stateConflict) {
        setConflict(true);
        return;
      }
      setErrorTitle(QUOTA_CONTENT.storageCancelErrorTitle);
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setSuccessMessage(QUOTA_CONTENT.storageCancelSuccessMessage);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    confirming,
    pending,
    isCancelling,
    errorTitle,
    errorMessage,
    conflict,
    successMessage,
    confirmDialogKeyDown,
    openConfirm,
    closeConfirm,
    confirmCancel,
    reloadLatest,
  };
}
