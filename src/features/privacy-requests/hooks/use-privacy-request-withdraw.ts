"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { PRIVACY_REQUESTS_CONTENT } from "../constants/privacy-requests-content";
import type { MyPrivacyRequestView } from "../types";

export function usePrivacyRequestWithdraw(params: {
  request: MyPrivacyRequestView;
  onWithdraw: (
    requestId: string,
    expectedRequestRevision: number,
  ) => Promise<ApiEnvelope<MyPrivacyRequestView>>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const { request, onWithdraw, triggerRef, containerRef, cancelRef } = params;
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const isWithdrawing = pending && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy: isWithdrawing,
    onCancel: () => setConfirming(false),
    triggerRef,
    containerRef,
    cancelRef,
  });

  function openConfirm(): void {
    setErrorMessage(null);
    setConflict(false);
    setConfirming(true);
  }

  function closeConfirm(): void {
    setConfirming(false);
  }

  async function confirmWithdraw(): Promise<void> {
    if (pending) return;
    setPending(true);
    setErrorMessage(null);
    setConflict(false);
    const envelope = await onWithdraw(request.requestId, request.requestRevision);
    setPending(false);
    setConfirming(false);
    if (!envelope.ok) {
      const code = envelope.error.code;
      if (code === API_ERROR_CODES.revisionConflict || code === API_ERROR_CODES.stateConflict) {
        setConflict(true);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setSuccessMessage(PRIVACY_REQUESTS_CONTENT.withdrawSuccessMessage);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    confirming,
    pending,
    isWithdrawing,
    errorMessage,
    conflict,
    successMessage,
    confirmDialogKeyDown,
    openConfirm,
    closeConfirm,
    confirmWithdraw,
    reloadLatest,
  };
}
