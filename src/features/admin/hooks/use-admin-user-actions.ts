"use client";

import { useState, type RefObject } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import { ADMIN_RECOVERY_CONTENT } from "../constants/recovery-content";
import type {
  AdminUserView,
  IssuedRecoveryData,
  UpdatePlatformRoleResult,
  UpdateUserStatusResult,
} from "../types";

export type AdminUserConfirmAction = "status" | "platform_role" | "recovery" | null;

export function useAdminUserActions(params: {
  user: AdminUserView;
  onUpdateStatus: (
    userId: string,
    status: "active" | "inactive",
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateUserStatusResult>>;
  onUpdatePlatformRole: (
    userId: string,
    role: "platform_super_admin" | null,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdatePlatformRoleResult>>;
  onIssueRecovery: (userId: string) => Promise<ApiEnvelope<IssuedRecoveryData>>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const {
    user,
    onUpdateStatus,
    onUpdatePlatformRole,
    onIssueRecovery,
    triggerRef,
    containerRef,
    cancelRef,
  } = params;
  const nextStatus: "active" | "inactive" = user.status === "active" ? "inactive" : "active";
  const nextRole: "platform_super_admin" | null =
    user.platformRole === "platform_super_admin" ? null : "platform_super_admin";
  const [confirmAction, setConfirmAction] = useState<AdminUserConfirmAction>(null);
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

  function openConfirm(action: Exclude<AdminUserConfirmAction, null>): void {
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
    if (action === "recovery") {
      const recoveryEnvelope = await onIssueRecovery(user.userId);
      setPending(false);
      setConfirmAction(null);
      if (!recoveryEnvelope.ok) {
        if (recoveryEnvelope.error.code === API_ERROR_CODES.revisionConflict) {
          setConflict(true);
          return;
        }
        setErrorTitle(ADMIN_RECOVERY_CONTENT.issueErrorTitle);
        setErrorMessage(formatApiErrorNotice(recoveryEnvelope.error));
        return;
      }
      setSuccessMessage(
        `${ADMIN_RECOVERY_CONTENT.issueSuccessPrefix}${user.username}${ADMIN_RECOVERY_CONTENT.issueSuccessSuffix}`,
      );
      return;
    }
    const envelope =
      action === "status"
        ? await onUpdateStatus(user.userId, nextStatus, user.accountRevision)
        : await onUpdatePlatformRole(user.userId, nextRole, user.accountRevision);
    setPending(false);
    setConfirmAction(null);
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setErrorTitle(
        action === "status"
          ? ADMIN_ACCOUNTS_CONTENT.statusErrorTitle
          : ADMIN_ACCOUNTS_CONTENT.roleErrorTitle,
      );
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    if (action === "status") {
      setSuccessMessage(
        nextStatus === "inactive"
          ? `${ADMIN_ACCOUNTS_CONTENT.suspendSuccessPrefix}${user.username}${ADMIN_ACCOUNTS_CONTENT.suspendSuccessSuffix}`
          : `${ADMIN_ACCOUNTS_CONTENT.activateSuccessPrefix}${user.username}${ADMIN_ACCOUNTS_CONTENT.activateSuccessSuffix}`,
      );
      return;
    }
    setSuccessMessage(
      nextRole === "platform_super_admin"
        ? `${ADMIN_ACCOUNTS_CONTENT.roleSuccessGrantedPrefix}${user.username}${ADMIN_ACCOUNTS_CONTENT.roleSuccessGrantedSuffix}`
        : `${ADMIN_ACCOUNTS_CONTENT.roleSuccessRevokedPrefix}${user.username}${ADMIN_ACCOUNTS_CONTENT.roleSuccessRevokedSuffix}`,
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
    nextStatus,
    nextRole,
    confirmDialogKeyDown,
    openConfirm,
    closeConfirm,
    confirmExecute,
    reloadLatest,
  };
}
