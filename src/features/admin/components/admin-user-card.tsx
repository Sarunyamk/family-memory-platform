"use client";

import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { resolveFamilyRoleLabel } from "@/lib/labels/resolve-family-role-label";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import { ADMIN_RECOVERY_CONTENT } from "../constants/recovery-content";
import { useAdminUserActions } from "../hooks/use-admin-user-actions";
import type {
  AdminUserView,
  IssuedRecoveryData,
  UpdatePlatformRoleResult,
  UpdateUserStatusResult,
} from "../types";

export function AdminUserCard({
  user,
  onUpdateStatus,
  onUpdatePlatformRole,
  onIssueRecovery,
}: {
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
}) {
  const statusButtonRef = useRef<HTMLButtonElement>(null);
  const roleButtonRef = useRef<HTMLButtonElement>(null);
  const recoveryButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const actions = useAdminUserActions({
    user,
    onUpdateStatus,
    onUpdatePlatformRole,
    onIssueRecovery,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });
  const isActive = user.status === "active";
  const isAdmin = user.platformRole === "platform_super_admin";
  const nextIsInactive = actions.nextStatus === "inactive";
  const isStatusAction = actions.confirmAction === "status";
  const isRecoveryAction = actions.confirmAction === "recovery";
  const dialogTitleId = `admin-user-confirm-title-${user.userId}`;
  const dialogTitle = isRecoveryAction
    ? ADMIN_RECOVERY_CONTENT.issueConfirmTitle
    : isStatusAction
      ? nextIsInactive
        ? ADMIN_ACCOUNTS_CONTENT.suspendConfirmTitle
        : ADMIN_ACCOUNTS_CONTENT.activateConfirmTitle
      : isAdmin
        ? ADMIN_ACCOUNTS_CONTENT.revokeRoleConfirmTitle
        : ADMIN_ACCOUNTS_CONTENT.grantRoleConfirmTitle;
  const dialogDescription = isRecoveryAction
    ? `${ADMIN_RECOVERY_CONTENT.issueConfirmDescriptionPrefix}${user.username}${ADMIN_RECOVERY_CONTENT.issueConfirmDescriptionSuffix}`
    : isStatusAction
      ? nextIsInactive
        ? `${ADMIN_ACCOUNTS_CONTENT.suspendConfirmDescriptionPrefix}${user.username}${ADMIN_ACCOUNTS_CONTENT.suspendConfirmDescriptionSuffix}`
        : `${ADMIN_ACCOUNTS_CONTENT.activateConfirmDescriptionPrefix}${user.username}${ADMIN_ACCOUNTS_CONTENT.activateConfirmDescriptionSuffix}`
      : isAdmin
        ? `${ADMIN_ACCOUNTS_CONTENT.revokeRoleConfirmDescriptionPrefix}${user.username}${ADMIN_ACCOUNTS_CONTENT.revokeRoleConfirmDescriptionSuffix}`
        : `${ADMIN_ACCOUNTS_CONTENT.grantRoleConfirmDescriptionPrefix}${user.username}${ADMIN_ACCOUNTS_CONTENT.grantRoleConfirmDescriptionSuffix}`;
  const dialogWorking = isRecoveryAction
    ? ADMIN_RECOVERY_CONTENT.issueWorkingLabel
    : isStatusAction
      ? ADMIN_ACCOUNTS_CONTENT.statusWorkingLabel
      : ADMIN_ACCOUNTS_CONTENT.roleWorkingLabel;
  const dialogActionLabel = isRecoveryAction
    ? ADMIN_RECOVERY_CONTENT.issueConfirmActionLabel
    : isStatusAction
      ? nextIsInactive
        ? ADMIN_ACCOUNTS_CONTENT.suspendConfirmActionLabel
        : ADMIN_ACCOUNTS_CONTENT.activateConfirmActionLabel
      : isAdmin
        ? ADMIN_ACCOUNTS_CONTENT.revokeRoleConfirmActionLabel
        : ADMIN_ACCOUNTS_CONTENT.grantRoleConfirmActionLabel;
  return (
    <li>
      <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="break-all font-semibold text-foreground">{user.username}</span>
          <Badge tone={isActive ? "success" : "warning"}>
            {isActive
              ? ADMIN_ACCOUNTS_CONTENT.userStatusActive
              : ADMIN_ACCOUNTS_CONTENT.userStatusInactive}
          </Badge>
          <Badge tone={isAdmin ? "primary" : "neutral"}>
            {isAdmin
              ? ADMIN_ACCOUNTS_CONTENT.userPlatformRoleAdmin
              : ADMIN_ACCOUNTS_CONTENT.userPlatformRoleMember}
          </Badge>
          <Badge tone={user.hasCredential ? "success" : "neutral"}>
            {user.hasCredential
              ? ADMIN_ACCOUNTS_CONTENT.userCredentialReady
              : ADMIN_ACCOUNTS_CONTENT.userCredentialPending}
          </Badge>
        </div>
        {user.memberships.length === 0 ? (
          <p className="text-meta text-muted">{ADMIN_ACCOUNTS_CONTENT.userNoFamily}</p>
        ) : (
          <ul className="flex flex-col gap-1 text-meta text-ink-2">
            {user.memberships.map((membership) => (
              <li key={membership.familyId}>
                {`${membership.familyName}: ${membership.roles.map((role) => resolveFamilyRoleLabel(role)).join(", ")}`}
              </li>
            ))}
          </ul>
        )}
        <p className="text-meta text-muted">
          {`${ADMIN_ACCOUNTS_CONTENT.userAccountRevisionPrefix}${user.accountRevision}`}
        </p>
        {actions.successMessage ? (
          <p
            role="status"
            className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success"
          >
            {actions.successMessage}
          </p>
        ) : null}
        {actions.conflict ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
          >
            <div className="flex flex-col gap-1">
              <p className="font-serif text-label font-semibold text-foreground">
                {ADMIN_ACCOUNTS_CONTENT.conflictTitle}
              </p>
              <p className="text-meta text-ink-2">{ADMIN_ACCOUNTS_CONTENT.conflictDescription}</p>
            </div>
            <div>
              <Button type="button" variant="secondary" onClick={actions.reloadLatest}>
                {ADMIN_ACCOUNTS_CONTENT.conflictReloadLabel}
              </Button>
            </div>
          </div>
        ) : null}
        {actions.errorMessage ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
          >
            <p className="font-semibold">{actions.errorTitle}</p>
            <p>{actions.errorMessage}</p>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            ref={statusButtonRef}
            type="button"
            variant={isActive ? "danger" : "primary"}
            disabled={actions.pending || actions.conflict}
            onClick={() => {
              triggerRef.current = statusButtonRef.current;
              actions.openConfirm("status");
            }}
          >
            {isActive
              ? ADMIN_ACCOUNTS_CONTENT.suspendUserLabel
              : ADMIN_ACCOUNTS_CONTENT.activateUserLabel}
          </Button>
          <Button
            ref={roleButtonRef}
            type="button"
            variant="secondary"
            disabled={actions.pending || actions.conflict}
            onClick={() => {
              triggerRef.current = roleButtonRef.current;
              actions.openConfirm("platform_role");
            }}
          >
            {isAdmin
              ? ADMIN_ACCOUNTS_CONTENT.revokePlatformRoleLabel
              : ADMIN_ACCOUNTS_CONTENT.grantPlatformRoleLabel}
          </Button>
          {isActive && user.hasCredential ? (
            <Button
              ref={recoveryButtonRef}
              type="button"
              variant="secondary"
              disabled={actions.pending || actions.conflict}
              onClick={() => {
                triggerRef.current = recoveryButtonRef.current;
                actions.openConfirm("recovery");
              }}
            >
              {ADMIN_RECOVERY_CONTENT.issueLabel}
            </Button>
          ) : null}
        </div>
        {actions.confirming ? (
          <div
            ref={confirmRef}
            role="alertdialog"
            aria-labelledby={dialogTitleId}
            className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
            onKeyDown={actions.confirmDialogKeyDown}
          >
            <div className="flex flex-col gap-1">
              <p id={dialogTitleId} className="font-serif text-label font-semibold text-foreground">
                {dialogTitle}
              </p>
              <p className="text-meta text-ink-2">{dialogDescription}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={isStatusAction && nextIsInactive ? "danger" : "primary"}
                disabled={actions.busy}
                onClick={() => {
                  void actions.confirmExecute();
                }}
              >
                {actions.busy ? dialogWorking : dialogActionLabel}
              </Button>
              <Button
                ref={cancelRef}
                type="button"
                variant="secondary"
                disabled={actions.busy}
                onClick={actions.closeConfirm}
              >
                {ADMIN_ACCOUNTS_CONTENT.dismissConfirmLabel}
              </Button>
            </div>
          </div>
        ) : null}
      </article>
    </li>
  );
}
