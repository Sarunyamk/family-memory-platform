"use client";

import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { resolveFamilyRoleLabel } from "@/lib/labels/resolve-family-role-label";
import { INVITATION_STATUS_META, ISSUED_INVITATION_CONTENT } from "@/lib/constants/invitations";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import { useAdminInvitationActions } from "../hooks/use-admin-invitation-actions";
import type { AdminInvitationView, IssuedInvitationData } from "../types";

export function AdminInvitationCard({
  invitation,
  onRevoke,
  onReissue,
}: {
  invitation: AdminInvitationView;
  onRevoke: (invitationId: string) => Promise<ApiEnvelope<null>>;
  onReissue: (invitationId: string) => Promise<ApiEnvelope<IssuedInvitationData>>;
}) {
  const revokeButtonRef = useRef<HTMLButtonElement>(null);
  const reissueButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const actions = useAdminInvitationActions({
    invitation,
    onRevoke,
    onReissue,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });
  const meta = INVITATION_STATUS_META[invitation.status];
  const canRevoke = invitation.status === "pending";
  const canReissue =
    invitation.status === "pending" ||
    invitation.status === "expired" ||
    invitation.status === "revoked";
  const isRevoke = actions.confirmAction === "revoke";
  const titleId = `admin-invitation-confirm-title-${invitation.invitationId}`;
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="break-all font-serif text-label font-semibold text-foreground">
          {invitation.targetUsername}
        </h3>
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-meta">
        <dt className="font-medium text-muted">{ADMIN_ACCOUNTS_CONTENT.invitationFamilyLabel}</dt>
        <dd className="break-words text-ink-2">{invitation.familyName}</dd>
        <dt className="font-medium text-muted">{ADMIN_ACCOUNTS_CONTENT.invitationRolesLabel}</dt>
        <dd className="text-ink-2">
          {invitation.roles.map((role) => resolveFamilyRoleLabel(role)).join(", ")}
        </dd>
        <dt className="font-medium text-muted">{ADMIN_ACCOUNTS_CONTENT.invitationMemberLabel}</dt>
        <dd className="break-words text-ink-2">
          {invitation.memberNickname ?? ADMIN_ACCOUNTS_CONTENT.invitationUnlinkedMember}
        </dd>
        <dt className="font-medium text-muted">{ISSUED_INVITATION_CONTENT.expiresLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(invitation.expiresAt)}</dd>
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
              {ADMIN_ACCOUNTS_CONTENT.revokeInvitationLabel}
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
              {ADMIN_ACCOUNTS_CONTENT.reissueInvitationLabel}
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
                ? ADMIN_ACCOUNTS_CONTENT.revokeConfirmTitle
                : ADMIN_ACCOUNTS_CONTENT.reissueConfirmTitle}
            </p>
            <p className="text-meta text-ink-2">
              {isRevoke
                ? ADMIN_ACCOUNTS_CONTENT.revokeConfirmDescription
                : ADMIN_ACCOUNTS_CONTENT.reissueConfirmDescription}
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
                  ? ADMIN_ACCOUNTS_CONTENT.revokeWorkingLabel
                  : ADMIN_ACCOUNTS_CONTENT.reissueWorkingLabel
                : isRevoke
                  ? ADMIN_ACCOUNTS_CONTENT.revokeConfirmActionLabel
                  : ADMIN_ACCOUNTS_CONTENT.reissueConfirmActionLabel}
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
