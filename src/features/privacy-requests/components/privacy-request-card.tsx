"use client";

import { useEffect, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import {
  PRIVACY_REQUEST_STATE_META,
  PRIVACY_REQUEST_TYPE_LABELS,
} from "@/lib/constants/privacy-request-status";
import { isPrivacyRequestOpenState } from "@/lib/privacy/is-privacy-request-open-state";
import { PRIVACY_REQUESTS_CONTENT } from "../constants/privacy-requests-content";
import { usePrivacyRequestWithdraw } from "../hooks/use-privacy-request-withdraw";
import type { MyPrivacyRequestView } from "../types";

export function PrivacyRequestCard({
  request,
  onWithdraw,
}: {
  request: MyPrivacyRequestView;
  onWithdraw: (
    requestId: string,
    expectedRequestRevision: number,
  ) => Promise<ApiEnvelope<MyPrivacyRequestView>>;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const successRef = useRef<HTMLParagraphElement>(null);
  const withdraw = usePrivacyRequestWithdraw({
    request,
    onWithdraw,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });

  useEffect(() => {
    successRef.current?.focus();
  }, [withdraw.successMessage]);

  const stateMeta = PRIVACY_REQUEST_STATE_META[request.state];
  const typeLabel = PRIVACY_REQUEST_TYPE_LABELS[request.type];
  const open = isPrivacyRequestOpenState(request.state);
  const outcomeText = request.outcomeSummary ?? request.outcomeCode;
  const targetRefsText =
    request.targetRefs.length > 0
      ? request.targetRefs.map((ref) => `${ref.resourceType}:${ref.resourceId}`).join(", ")
      : null;
  const slaTargetText = request.slaTargetAt ? formatBangkokDateTime(request.slaTargetAt) : null;
  const resolvedAtText = request.resolvedAt ? formatBangkokDateTime(request.resolvedAt) : null;
  const awaitingNote =
    request.state === "awaiting_requester" ? PRIVACY_REQUESTS_CONTENT.awaitingRequesterNote : null;
  const confirmTitleId = `privacy-request-withdraw-title-${request.requestId}`;

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-serif text-label font-semibold text-foreground">{typeLabel}</h3>
        <Badge tone={stateMeta.tone}>{stateMeta.label}</Badge>
      </div>
      <dl className="grid grid-cols-1 gap-x-3 gap-y-1 text-meta sm:grid-cols-[auto_1fr]">
        {request.summary ? (
          <>
            <dt className="font-medium text-muted">{PRIVACY_REQUESTS_CONTENT.summaryFieldLabel}</dt>
            <dd className="break-words text-ink-2">{request.summary}</dd>
          </>
        ) : null}
        {targetRefsText ? (
          <>
            <dt className="font-medium text-muted">{PRIVACY_REQUESTS_CONTENT.targetRefsLabel}</dt>
            <dd className="break-words text-ink-2">{targetRefsText}</dd>
          </>
        ) : null}
        {outcomeText ? (
          <>
            <dt className="font-medium text-muted">{PRIVACY_REQUESTS_CONTENT.outcomeLabel}</dt>
            <dd className="break-words text-ink-2">{outcomeText}</dd>
          </>
        ) : null}
        {resolvedAtText ? (
          <>
            <dt className="font-medium text-muted">{PRIVACY_REQUESTS_CONTENT.resolvedAtLabel}</dt>
            <dd className="text-ink-2">{resolvedAtText}</dd>
          </>
        ) : null}
        <dt className="font-medium text-muted">{PRIVACY_REQUESTS_CONTENT.createdLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(request.createdAt)}</dd>
        {slaTargetText ? (
          <>
            <dt className="font-medium text-muted">{PRIVACY_REQUESTS_CONTENT.slaTargetLabel}</dt>
            <dd className="text-ink-2">{slaTargetText}</dd>
          </>
        ) : null}
      </dl>
      {awaitingNote ? <p className="text-meta text-muted">{awaitingNote}</p> : null}
      {open ? (
        <p className="text-meta text-muted">{PRIVACY_REQUESTS_CONTENT.openWithdrawNote}</p>
      ) : null}
      {withdraw.successMessage ? (
        <p
          ref={successRef}
          id={`privacy-request-withdraw-success-${request.requestId}`}
          role="status"
          tabIndex={-1}
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {withdraw.successMessage}
        </p>
      ) : null}
      {withdraw.conflict ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
        >
          <div className="flex flex-col gap-1">
            <p className="font-serif text-label font-semibold text-foreground">
              {PRIVACY_REQUESTS_CONTENT.conflictTitle}
            </p>
            <p className="text-meta text-ink-2">{PRIVACY_REQUESTS_CONTENT.conflictDescription}</p>
          </div>
          <div>
            <Button type="button" variant="secondary" onClick={withdraw.reloadLatest}>
              {PRIVACY_REQUESTS_CONTENT.conflictReloadLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {withdraw.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{PRIVACY_REQUESTS_CONTENT.withdrawErrorTitle}</p>
          <p>{withdraw.errorMessage}</p>
        </div>
      ) : null}
      {open ? (
        <div className="flex flex-wrap gap-2">
          <Button
            ref={triggerRef}
            type="button"
            variant="secondary"
            disabled={withdraw.pending || withdraw.conflict}
            onClick={withdraw.openConfirm}
          >
            {PRIVACY_REQUESTS_CONTENT.withdrawButtonLabel}
          </Button>
        </div>
      ) : null}
      {withdraw.confirming && open ? (
        <div
          ref={confirmRef}
          role="alertdialog"
          aria-labelledby={confirmTitleId}
          className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
          onKeyDown={withdraw.confirmDialogKeyDown}
        >
          <div className="flex flex-col gap-1">
            <p id={confirmTitleId} className="font-serif text-label font-semibold text-foreground">
              {PRIVACY_REQUESTS_CONTENT.withdrawConfirmTitle}
            </p>
            <p className="text-meta text-ink-2">
              {PRIVACY_REQUESTS_CONTENT.withdrawConfirmDescription}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="danger"
              disabled={withdraw.isWithdrawing}
              onClick={() => {
                void withdraw.confirmWithdraw();
              }}
            >
              {withdraw.isWithdrawing
                ? PRIVACY_REQUESTS_CONTENT.withdrawWorkingLabel
                : PRIVACY_REQUESTS_CONTENT.withdrawConfirmActionLabel}
            </Button>
            <Button
              ref={cancelRef}
              type="button"
              variant="secondary"
              disabled={withdraw.isWithdrawing}
              onClick={withdraw.closeConfirm}
            >
              {PRIVACY_REQUESTS_CONTENT.withdrawDismissLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
