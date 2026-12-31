"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ADMIN_RECOVERY_CONTENT } from "../constants/recovery-content";
import type { AdminRecoveryView, IssuedRecoveryData } from "../types";

export type AdminRecoveryConfirmAction = "revoke" | "reissue" | null;

function isConflictCode(code: string): boolean {
  return code === API_ERROR_CODES.revisionConflict || code === API_ERROR_CODES.stateConflict;
}

export function useAdminRecoveryActions(params: {
  recovery: AdminRecoveryView;
  onRevoke: (recoveryId: string) => Promise<ApiEnvelope<null>>;
  onReissue: (recoveryId: string) => Promise<ApiEnvelope<IssuedRecoveryData>>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const { recovery, onRevoke, onReissue, triggerRef, containerRef, cancelRef } = params;
  const [confirmAction, setConfirmAction] = useState<AdminRecoveryConfirmAction>(null);
  const [pending, setPending] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [errorTitle, setErrorTitle] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const confirming = confirmAction !== null;
  const busy = pending && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy,
    onCancel: () => setConfirmAction(null),
    triggerRef,
    containerRef,
    cancelRef,
  });

  function openConfirm(action: Exclude<AdminRecoveryConfirmAction, null>): void {
    setConflict(false);
    setErrorTitle(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setConfirmAction(action);
  }

  function closeConfirm(): void {
    setConfirmAction(null);
  }

  async function confirmExecute(): Promise<void> {
    if (pending || confirmAction === null) return;
    const action = confirmAction;
    setPending(true);
    setConflict(false);
    setErrorTitle(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    const envelope =
      action === "revoke"
        ? await onRevoke(recovery.recoveryId)
        : await onReissue(recovery.recoveryId);
    setPending(false);
    setConfirmAction(null);
    if (!envelope.ok) {
      if (isConflictCode(envelope.error.code)) {
        setConflict(true);
        return;
      }
      setErrorTitle(
        action === "revoke"
          ? ADMIN_RECOVERY_CONTENT.revokeErrorTitle
          : ADMIN_RECOVERY_CONTENT.reissueErrorTitle,
      );
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setSuccessMessage(
      action === "revoke"
        ? ADMIN_RECOVERY_CONTENT.revokeSuccessMessage
        : ADMIN_RECOVERY_CONTENT.reissueSuccessMessage,
    );
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    confirmAction,
    confirming,
    pending,
    busy,
    conflict,
    errorTitle,
    errorMessage,
    successMessage,
    confirmDialogKeyDown,
    openConfirm,
    closeConfirm,
    confirmExecute,
    reloadLatest,
  };
}
