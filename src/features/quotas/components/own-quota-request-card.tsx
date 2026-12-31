"use client";

import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import {
  QUOTA_CONTENT,
  QUOTA_FEATURE_LABELS,
  QUOTA_REQUEST_STATUS_META,
} from "../constants/quotas-content";
import { useQuotaCancelRequest } from "../hooks/use-quota-cancel-request";
import type { QuotaRequestView } from "../types";

export function OwnQuotaRequestCard({
  request,
  onCancel,
}: {
  request: QuotaRequestView;
  onCancel: (requestId: string, expectedRevision: number) => Promise<ApiEnvelope<QuotaRequestView>>;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const cancel = useQuotaCancelRequest({
    request,
    onCancel,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });
  const status = QUOTA_REQUEST_STATUS_META[request.status];
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-serif text-label font-semibold text-foreground">
          {QUOTA_FEATURE_LABELS[request.feature]}
        </h3>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-meta">
        <dt className="font-medium text-muted">{QUOTA_CONTENT.requestedCeilingLabel}</dt>
        <dd className="text-ink-2">{`${request.requestedCeiling} ${QUOTA_CONTENT.itemUnit}`}</dd>
        {request.grantedCeiling !== null ? (
          <>
            <dt className="font-medium text-muted">{QUOTA_CONTENT.grantedCeilingLabel}</dt>
            <dd className="text-ink-2">{`${request.grantedCeiling} ${QUOTA_CONTENT.itemUnit}`}</dd>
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
      </dl>
      {request.status === "pending" ? (
        <p className="text-meta text-muted">{QUOTA_CONTENT.requestPendingNote}</p>
      ) : null}
      {cancel.successMessage ? (
        <p
          role="status"
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success"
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
            {QUOTA_CONTENT.cancelRequestLabel}
          </Button>
        </div>
      ) : null}
      {cancel.confirming && request.status === "pending" ? (
        <div
          ref={confirmRef}
          role="alertdialog"
          aria-labelledby={`quota-cancel-title-${request.requestId}`}
          className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
          onKeyDown={cancel.confirmDialogKeyDown}
        >
          <div className="flex flex-col gap-1">
            <p
              id={`quota-cancel-title-${request.requestId}`}
              className="font-serif text-label font-semibold text-foreground"
            >
              {QUOTA_CONTENT.cancelConfirmTitle}
            </p>
            <p className="text-meta text-ink-2">{QUOTA_CONTENT.cancelConfirmDescription}</p>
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
                : QUOTA_CONTENT.cancelConfirmActionLabel}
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
