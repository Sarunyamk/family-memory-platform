"use client";

import { useEffect, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { STORAGE_REQUEST_STATUS_META } from "@/lib/constants/storage-request-status";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { formatStorageBytes } from "@/lib/format/format-storage-bytes";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import { useFamilyStorageRequestCancel } from "../hooks/use-family-storage-request-cancel";
import type { StorageRequestView } from "../types";

export function FamilyStorageRequestCard({
  request,
  onCancel,
}: {
  request: StorageRequestView;
  onCancel: (
    requestId: string,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<StorageRequestView>>;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const successRef = useRef<HTMLParagraphElement>(null);
  const cancel = useFamilyStorageRequestCancel({
    request,
    onCancel,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });

  useEffect(() => {
    successRef.current?.focus();
  }, [cancel.successMessage]);

  const status = STORAGE_REQUEST_STATUS_META[request.status];
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-serif text-label font-semibold text-foreground">
          {QUOTA_CONTENT.storageRequestCardTitle}
        </h3>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <dl className="grid grid-cols-1 gap-x-3 gap-y-1 text-meta sm:grid-cols-[auto_1fr]">
        <dt className="font-medium text-muted">{QUOTA_CONTENT.storageRequestedBytesLabel}</dt>
        <dd className="break-words text-ink-2">{formatStorageBytes(request.requestedBytes)}</dd>
        {request.grantedBytes !== null ? (
          <>
            <dt className="font-medium text-muted">{QUOTA_CONTENT.storageGrantedBytesLabel}</dt>
            <dd className="break-words text-ink-2">{formatStorageBytes(request.grantedBytes)}</dd>
          </>
        ) : null}
        {request.reason ? (
          <>
            <dt className="font-medium text-muted">{QUOTA_CONTENT.reasonLabel}</dt>
            <dd className="break-words text-ink-2">{request.reason}</dd>
          </>
        ) : null}
        {request.decisionReason ? (
          <>
            <dt className="font-medium text-muted">{QUOTA_CONTENT.decisionReasonLabel}</dt>
            <dd className="break-words text-ink-2">{request.decisionReason}</dd>
          </>
        ) : null}
        <dt className="font-medium text-muted">{QUOTA_CONTENT.storageRequestedAtLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(request.createdAt)}</dd>
      </dl>
      {request.status === "pending" ? (
        <p className="text-meta text-muted">{QUOTA_CONTENT.storagePendingNote}</p>
      ) : null}
      {cancel.successMessage ? (
        <p
          ref={successRef}
          id={`storage-request-cancel-success-${request.requestId}`}
          role="status"
          tabIndex={-1}
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {cancel.successMessage}
        </p>
      ) : null}
      {cancel.conflict ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
        >
          <div className="flex flex-col gap-1">
            <p className="font-serif text-label font-semibold text-foreground">
              {QUOTA_CONTENT.conflictTitle}
            </p>
            <p className="text-meta text-ink-2">{QUOTA_CONTENT.conflictDescription}</p>
          </div>
          <div>
            <Button type="button" variant="secondary" onClick={cancel.reloadLatest}>
              {QUOTA_CONTENT.conflictReloadLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {cancel.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{cancel.errorTitle}</p>
          <p>{cancel.errorMessage}</p>
        </div>
      ) : null}
      {request.status === "pending" ? (
        <div className="flex flex-wrap gap-2">
          <Button
            ref={triggerRef}
            type="button"
            variant="secondary"
            disabled={cancel.pending || cancel.conflict}
            onClick={cancel.openConfirm}
          >
            {QUOTA_CONTENT.storageCancelRequestLabel}
          </Button>
        </div>
      ) : null}
      {cancel.confirming && request.status === "pending" ? (
        <div
          ref={confirmRef}
          role="alertdialog"
          aria-labelledby={`storage-cancel-title-${request.requestId}`}
          className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
          onKeyDown={cancel.confirmDialogKeyDown}
        >
          <div className="flex flex-col gap-1">
            <p
              id={`storage-cancel-title-${request.requestId}`}
              className="font-serif text-label font-semibold text-foreground"
            >
              {QUOTA_CONTENT.storageCancelConfirmTitle}
            </p>
            <p className="text-meta text-ink-2">{QUOTA_CONTENT.storageCancelConfirmDescription}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="danger"
              disabled={cancel.isCancelling}
              onClick={() => {
                void cancel.confirmCancel();
              }}
            >
              {cancel.isCancelling
                ? QUOTA_CONTENT.cancelWorkingLabel
                : QUOTA_CONTENT.storageCancelConfirmActionLabel}
            </Button>
            <Button
              ref={cancelRef}
              type="button"
              variant="secondary"
              disabled={cancel.isCancelling}
              onClick={cancel.closeConfirm}
            >
              {QUOTA_CONTENT.cancelDismissLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
