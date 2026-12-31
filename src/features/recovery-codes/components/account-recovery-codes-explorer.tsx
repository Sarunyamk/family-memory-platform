"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { RECOVERY_CODES_CONTENT } from "../constants/recovery-codes-content";
import { useAccountRecoveryCodes } from "../hooks/use-account-recovery-codes";
import type { AccountRecoveryCodesStatus } from "../types";
import { IssuedRecoveryCodesNotice } from "./issued-recovery-codes-notice";

/** Own recovery codes status, issue/rotate confirmation, and one-time issued notice. */
export function AccountRecoveryCodesExplorer({
  initialStatus,
}: {
  initialStatus: AccountRecoveryCodesStatus;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const recoveryCodes = useAccountRecoveryCodes({
    initialStatus,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });
  const hasActiveCodes = recoveryCodes.status.activeCount > 0;
  const confirmTitleId = "account-recovery-codes-confirm-title";
  const triggerLabel = hasActiveCodes
    ? RECOVERY_CODES_CONTENT.rotateLabel
    : RECOVERY_CODES_CONTENT.issueLabel;
  const confirmTitle = hasActiveCodes
    ? RECOVERY_CODES_CONTENT.rotateConfirmTitle
    : RECOVERY_CODES_CONTENT.issueConfirmTitle;
  const confirmDescription = hasActiveCodes
    ? RECOVERY_CODES_CONTENT.rotateConfirmDescription
    : RECOVERY_CODES_CONTENT.issueConfirmDescription;
  const confirmActionLabel = recoveryCodes.busy
    ? hasActiveCodes
      ? RECOVERY_CODES_CONTENT.rotateWorkingLabel
      : RECOVERY_CODES_CONTENT.issueWorkingLabel
    : hasActiveCodes
      ? RECOVERY_CODES_CONTENT.rotateConfirmActionLabel
      : RECOVERY_CODES_CONTENT.issueConfirmActionLabel;
  const latestCreatedLabel = recoveryCodes.status.latestBatchCreatedAt
    ? `${RECOVERY_CODES_CONTENT.latestCreatedPrefix}${formatBangkokDateTime(recoveryCodes.status.latestBatchCreatedAt)}`
    : null;

  return (
    <div className="flex flex-col gap-5">
      {recoveryCodes.issued ? (
        <IssuedRecoveryCodesNotice
          key={recoveryCodes.issued.createdAt}
          issued={recoveryCodes.issued}
          onDismiss={recoveryCodes.dismissIssued}
        />
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle as="h2">{RECOVERY_CODES_CONTENT.cardTitle}</CardTitle>
          <CardDescription>{RECOVERY_CODES_CONTENT.cardDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {hasActiveCodes ? (
            <div className="flex flex-col gap-1 rounded-lg border border-border bg-background/60 p-4">
              <p className="font-serif text-label font-semibold text-foreground">
                {`${RECOVERY_CODES_CONTENT.activeTitlePrefix}${recoveryCodes.status.activeCount}${RECOVERY_CODES_CONTENT.activeTitleSuffix}`}
              </p>
              {latestCreatedLabel ? (
                <p className="text-meta text-muted">{latestCreatedLabel}</p>
              ) : null}
            </div>
          ) : (
            <EmptyState
              title={RECOVERY_CODES_CONTENT.emptyTitle}
              description={RECOVERY_CODES_CONTENT.emptyDescription}
            />
          )}
          {recoveryCodes.errorNotice ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{recoveryCodes.errorNotice.title}</p>
              <p>{recoveryCodes.errorNotice.message}</p>
            </div>
          ) : null}
          <p className="text-meta text-muted">{RECOVERY_CODES_CONTENT.freshSessionNote}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              ref={triggerRef}
              type="button"
              variant={hasActiveCodes ? "secondary" : "primary"}
              disabled={recoveryCodes.busy}
              onClick={recoveryCodes.openConfirm}
            >
              {triggerLabel}
            </Button>
          </div>
          {recoveryCodes.confirming ? (
            <div
              ref={confirmRef}
              role="alertdialog"
              aria-labelledby={confirmTitleId}
              className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
              onKeyDown={recoveryCodes.confirmDialogKeyDown}
            >
              <div className="flex flex-col gap-1">
                <p
                  id={confirmTitleId}
                  className="font-serif text-label font-semibold text-foreground"
                >
                  {confirmTitle}
                </p>
                <p className="text-meta text-ink-2">{confirmDescription}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={hasActiveCodes ? "danger" : "primary"}
                  disabled={recoveryCodes.busy}
                  onClick={() => {
                    void recoveryCodes.confirmIssue();
                  }}
                >
                  {confirmActionLabel}
                </Button>
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="secondary"
                  disabled={recoveryCodes.busy}
                  onClick={recoveryCodes.closeConfirm}
                >
                  {RECOVERY_CODES_CONTENT.confirmDismissLabel}
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
