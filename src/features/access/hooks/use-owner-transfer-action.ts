"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ACCESS_CONTENT } from "../constants/access-content";
import type { AccessMember, UpdateMemberRolesResult } from "../types";

export type OwnerTransferAction = "promote" | "demote" | null;

export function useOwnerTransferAction(params: {
  member: AccessMember;
  canRemoveOwner: boolean;
  authorizationRevision: number;
  onAddOwner: (
    userId: string,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateMemberRolesResult>>;
  onRemoveOwner: (userId: string, expectedRevision: number) => Promise<ApiEnvelope<null>>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const {
    member,
    canRemoveOwner,
    authorizationRevision,
    onAddOwner,
    onRemoveOwner,
    triggerRef,
    containerRef,
    cancelRef,
  } = params;
  const isOwner = member.roles.includes("family_owner");
  const [confirmAction, setConfirmAction] = useState<OwnerTransferAction>(null);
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

  function openConfirm(): void {
    if (isOwner && !canRemoveOwner) return;
    setConflict(false);
    setErrorTitle(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setConfirmAction(isOwner ? "demote" : "promote");
  }

  function closeConfirm(): void {
    setConfirmAction(null);
  }

  async function confirmTransfer(): Promise<void> {
    if (pending || confirmAction === null) return;
    const action = confirmAction;
    const username = member.username ?? member.userId;
    setPending(true);
    setConflict(false);
    setErrorTitle(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    const envelope =
      action === "promote"
        ? await onAddOwner(member.userId, authorizationRevision)
        : await onRemoveOwner(member.userId, authorizationRevision);
    setPending(false);
    setConfirmAction(null);
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setErrorTitle(
        action === "promote"
          ? ACCESS_CONTENT.promoteOwnerErrorTitle
          : ACCESS_CONTENT.demoteOwnerErrorTitle,
      );
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setSuccessMessage(
      action === "promote"
        ? `${ACCESS_CONTENT.promoteOwnerSuccessPrefix}${username}${ACCESS_CONTENT.promoteOwnerSuccessSuffix}`
        : `${ACCESS_CONTENT.demoteOwnerSuccessPrefix}${username}${ACCESS_CONTENT.demoteOwnerSuccessSuffix}`,
    );
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    isOwner,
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
    confirmTransfer,
    reloadLatest,
  };
}
