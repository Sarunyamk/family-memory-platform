"use client";

import { useRef, useState } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ACCESS_CONTENT, CREATION_GRANT_STATUS_META } from "../constants/access-content";
import type { AccessCreationGrant } from "../types";
import { requestRevokeCreationGrant } from "../utils/request-revoke-creation-grant";

const grantDateFormatter = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeZone: "Asia/Bangkok",
});

export function CreationGrantItem({
  familyId,
  grant,
  onRevoked,
}: {
  familyId: string;
  grant: AccessCreationGrant;
  onRevoked: (grantId: string, recipientLabel: string) => void;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isRevoking = pending && confirming;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy: isRevoking,
    onCancel: () => setConfirming(false),
    triggerRef,
    containerRef: dialogRef,
    cancelRef,
  });
  const recipientLabel = grant.issuedToUsername ?? grant.issuedToUserId;
  const status = CREATION_GRANT_STATUS_META[grant.status];
  const titleId = `creation-grant-revoke-title-${grant.grantId}`;
  const createdLabel = grantDateFormatter.format(new Date(grant.createdAt));

  async function executeRevoke(): Promise<void> {
    setPending(true);
    setErrorMessage(null);
    const envelope = await requestRevokeCreationGrant({
      familyId,
      grantId: grant.grantId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPending(false);
    setErrorMessage(envelope.ok ? null : formatApiErrorNotice(envelope.error));
    setConfirming(envelope.ok ? false : confirming);
    const notifyRevoked = envelope.ok ? onRevoked : () => undefined;
    notifyRevoked(grant.grantId, recipientLabel);
  }

  async function confirmRevoke(): Promise<void> {
    await (pending ? Promise.resolve() : executeRevoke());
  }

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h4 className="font-serif text-label font-semibold text-foreground">
            {`${ACCESS_CONTENT.creationGrantRecipientPrefix}${recipientLabel}`}
          </h4>
          <p className="text-meta text-muted">
            {`${ACCESS_CONTENT.creationGrantCreatedPrefix}${createdLabel}`}
          </p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      {errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{ACCESS_CONTENT.creationGrantRevokeErrorTitle}</p>
          <p>{errorMessage}</p>
        </div>
      ) : null}
      {grant.status === "unused" ? (
        <div className="flex flex-wrap gap-2">
          <Button
            ref={triggerRef}
            type="button"
            variant="danger"
            disabled={pending}
            onClick={() => {
              setErrorMessage(null);
              setConfirming(true);
            }}
          >
            {ACCESS_CONTENT.creationGrantRevokeLabel}
          </Button>
        </div>
      ) : null}
      {confirming ? (
        <div
          ref={dialogRef}
          role="alertdialog"
          aria-labelledby={titleId}
          className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
          onKeyDown={confirmDialogKeyDown}
        >
          <div className="flex flex-col gap-1">
            <p id={titleId} className="font-serif text-label font-semibold text-foreground">
              {ACCESS_CONTENT.creationGrantRevokeConfirmTitle}
            </p>
            <p className="text-meta text-ink-2">
              {`${ACCESS_CONTENT.creationGrantRevokeConfirmDescriptionPrefix}${recipientLabel}${ACCESS_CONTENT.creationGrantRevokeConfirmDescriptionSuffix}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="danger"
              disabled={isRevoking}
              onClick={() => {
                void confirmRevoke();
              }}
            >
              {isRevoking
                ? ACCESS_CONTENT.creationGrantRevokeWorkingLabel
                : ACCESS_CONTENT.creationGrantRevokeConfirmActionLabel}
            </Button>
            <Button
              ref={cancelRef}
              type="button"
              variant="secondary"
              disabled={isRevoking}
              onClick={() => setConfirming(false)}
            >
              {ACCESS_CONTENT.creationGrantRevokeDismissLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
