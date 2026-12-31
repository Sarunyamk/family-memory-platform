"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import type { AdminInvitationView, IssuedInvitationData } from "../types";

export type AdminInvitationConfirmAction = "revoke" | "reissue" | null;

export function useAdminInvitationActions(params: {
  invitation: AdminInvitationView;
  onRevoke: (invitationId: string) => Promise<ApiEnvelope<null>>;
  onReissue: (invitationId: string) => Promise<ApiEnvelope<IssuedInvitationData>>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const { invitation, onRevoke, onReissue, triggerRef, containerRef, cancelRef } = params;
  const [confirmAction, setConfirmAction] = useState<AdminInvitationConfirmAction>(null);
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

  function openConfirm(action: Exclude<AdminInvitationConfirmAction, null>): void {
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
    if (action === "revoke") {
      const envelope = await onRevoke(invitation.invitationId);
      setPending(false);
      setConfirmAction(null);
      if (!envelope.ok) {
        if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
          setConflict(true);
          return;
        }
        setErrorTitle(ADMIN_ACCOUNTS_CONTENT.revokeErrorTitle);
        setErrorMessage(formatApiErrorNotice(envelope.error));
        return;
      }
      setSuccessMessage(ADMIN_ACCOUNTS_CONTENT.revokeSuccessMessage);
      return;
    }
    const envelope = await onReissue(invitation.invitationId);
    setPending(false);
    setConfirmAction(null);
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setErrorTitle(ADMIN_ACCOUNTS_CONTENT.reissueErrorTitle);
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setSuccessMessage(ADMIN_ACCOUNTS_CONTENT.reissueSuccessMessage);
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
