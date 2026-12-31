"use client";

import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import { ADMIN_RECOVERY_CONTENT, ADMIN_RECOVERY_STATUS_META } from "../constants/recovery-content";
import { useAdminRecoveryActions } from "../hooks/use-admin-recovery-actions";
import type { AdminRecoveryView, IssuedRecoveryData } from "../types";

export function AdminRecoveryCard({
  recovery,
  onRevoke,
  onReissue,
}: {
  recovery: AdminRecoveryView;
  onRevoke: (recoveryId: string) => Promise<ApiEnvelope<null>>;
  onReissue: (recoveryId: string) => Promise<ApiEnvelope<IssuedRecoveryData>>;
}) {
  const revokeButtonRef = useRef<HTMLButtonElement>(null);
  const reissueButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const actions = useAdminRecoveryActions({
    recovery,
    onRevoke,
    onReissue,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });
  const meta = ADMIN_RECOVERY_STATUS_META[recovery.status];
  const canRevoke = recovery.status === "pending";
  const canReissue =
    recovery.status === "pending" || recovery.status === "expired" || recovery.status === "revoked";
  const isRevoke = actions.confirmAction === "revoke";
  const titleId = `admin-recovery-confirm-title-${recovery.recoveryId}`;
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="break-all font-serif text-label font-semibold text-foreground">
          {recovery.username}
        </h3>
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-meta">
        <dt className="font-medium text-muted">{ADMIN_RECOVERY_CONTENT.createdAtLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(recovery.createdAt)}</dd>
        <dt className="font-medium text-muted">{ADMIN_RECOVERY_CONTENT.expiresLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(recovery.expiresAt)}</dd>
      </dl>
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
      {canRevoke || canReissue ? (
        <div className="flex flex-wrap gap-2">
          {canRevoke ? (
            <Button
              ref={revokeButtonRef}
              type="button"
              variant="danger"
              disabled={actions.pending || actions.conflict}
              onClick={() => {
                triggerRef.current = revokeButtonRef.current;
                actions.openConfirm("revoke");
              }}
            >
              {ADMIN_RECOVERY_CONTENT.revokeLabel}
            </Button>
          ) : null}
          {canReissue ? (
            <Button
              ref={reissueButtonRef}
              type="button"
              variant="secondary"
              disabled={actions.pending || actions.conflict}
              onClick={() => {
                triggerRef.current = reissueButtonRef.current;
                actions.openConfirm("reissue");
              }}
            >
              {ADMIN_RECOVERY_CONTENT.reissueLabel}
            </Button>
          ) : null}
        </div>
      ) : null}
      {actions.confirming ? (
        <div
          ref={confirmRef}
          role="alertdialog"
          aria-labelledby={titleId}
          className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
          onKeyDown={actions.confirmDialogKeyDown}
        >
          <div className="flex flex-col gap-1">
            <p id={titleId} className="font-serif text-label font-semibold text-foreground">
              {isRevoke
                ? ADMIN_RECOVERY_CONTENT.revokeConfirmTitle
                : ADMIN_RECOVERY_CONTENT.reissueConfirmTitle}
            </p>
            <p className="text-meta text-ink-2">
              {isRevoke
                ? ADMIN_RECOVERY_CONTENT.revokeConfirmDescription
                : ADMIN_RECOVERY_CONTENT.reissueConfirmDescription}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={isRevoke ? "danger" : "primary"}
              disabled={actions.busy}
              onClick={() => {
                void actions.confirmExecute();
              }}
            >
              {actions.busy
                ? isRevoke
                  ? ADMIN_RECOVERY_CONTENT.revokeWorkingLabel
                  : ADMIN_RECOVERY_CONTENT.reissueWorkingLabel
                : isRevoke
                  ? ADMIN_RECOVERY_CONTENT.revokeConfirmActionLabel
                  : ADMIN_RECOVERY_CONTENT.reissueConfirmActionLabel}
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
  );
}
