"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { API_ERROR_CODES, type ApiErrorCode } from "@/domain/constants/api-errors";
import type { ApiEnvelope, ApiErrorPayload } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { FAMILY_PRIVACY_REQUESTS_CONTENT } from "../constants/family-privacy-requests-content";
import type { FamilyPrivacyRequestView } from "../types";

type PendingAction = "triage" | "withdraw" | null;

function isConflictCode(code: ApiErrorCode): boolean {
  return code === API_ERROR_CODES.revisionConflict || code === API_ERROR_CODES.stateConflict;
}

export function useFamilyPrivacyRequestActions(params: {
  request: FamilyPrivacyRequestView;
  onTriage: (
    requestId: string,
    expectedRequestRevision: number,
  ) => Promise<ApiEnvelope<FamilyPrivacyRequestView>>;
  onWithdraw: (
    requestId: string,
    expectedRequestRevision: number,
  ) => Promise<ApiEnvelope<FamilyPrivacyRequestView>>;
  onSuccess: (message: string) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const { request, onTriage, onWithdraw, onSuccess, triggerRef, containerRef, cancelRef } = params;
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const busy = pendingAction !== null;
  const isWithdrawing = pendingAction === "withdraw" && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy: isWithdrawing,
    onCancel: () => setConfirming(false),
    triggerRef,
    containerRef,
    cancelRef,
  });

  function handleFailure(error: ApiErrorPayload): void {
    if (isConflictCode(error.code as ApiErrorCode)) {
      setConflict(true);
      return;
    }
    setErrorMessage(formatApiErrorNotice(error));
  }

  async function triage(): Promise<void> {
    if (busy) return;
    setErrorMessage(null);
    setConflict(false);
    setPendingAction("triage");
    const envelope = await onTriage(request.requestId, request.requestRevision);
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error);
      return;
    }
    onSuccess(FAMILY_PRIVACY_REQUESTS_CONTENT.triageSuccessMessage);
  }

  function openWithdrawConfirm(): void {
    setErrorMessage(null);
    setConflict(false);
    setConfirming(true);
  }

  function closeWithdrawConfirm(): void {
    setConfirming(false);
  }

  async function confirmWithdraw(): Promise<void> {
    if (busy) return;
    setErrorMessage(null);
    setConflict(false);
    setPendingAction("withdraw");
    const envelope = await onWithdraw(request.requestId, request.requestRevision);
    setPendingAction(null);
    setConfirming(false);
    if (!envelope.ok) {
      handleFailure(envelope.error);
      return;
    }
    onSuccess(FAMILY_PRIVACY_REQUESTS_CONTENT.withdrawSuccessMessage);
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    pendingAction,
    busy,
    isWithdrawing,
    errorMessage,
    conflict,
    confirming,
    confirmDialogKeyDown,
    triage,
    openWithdrawConfirm,
    closeWithdrawConfirm,
    confirmWithdraw,
    reloadLatest,
  };
}
