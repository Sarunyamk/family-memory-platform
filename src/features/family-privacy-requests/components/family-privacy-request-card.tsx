"use client";

import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import {
  PRIVACY_REQUEST_STATE_META,
  PRIVACY_REQUEST_TYPE_LABELS,
} from "@/lib/constants/privacy-request-status";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { isPrivacyRequestOpenState } from "@/lib/privacy/is-privacy-request-open-state";
import { FAMILY_PRIVACY_REQUESTS_CONTENT } from "../constants/family-privacy-requests-content";
import { useFamilyPrivacyRequestActions } from "../hooks/use-family-privacy-request-actions";
import type { FamilyPrivacyRequestView } from "../types";
import { resolveFamilyPrivacyStateNote } from "../utils/resolve-family-privacy-state-note";

export function FamilyPrivacyRequestCard({
  request,
  onTriage,
  onWithdraw,
  onSuccess,
}: {
  request: FamilyPrivacyRequestView;
  onTriage: (
    requestId: string,
    expectedRequestRevision: number,
  ) => Promise<ApiEnvelope<FamilyPrivacyRequestView>>;
  onWithdraw: (
    requestId: string,
    expectedRequestRevision: number,
  ) => Promise<ApiEnvelope<FamilyPrivacyRequestView>>;
  onSuccess: (message: string) => void;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const actions = useFamilyPrivacyRequestActions({
    request,
    onTriage,
    onWithdraw,
    onSuccess,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });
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
  const canTriage = request.state === "received";
  const disabled = actions.busy || actions.conflict;
  const confirmTitleId = `family-privacy-withdraw-title-${request.requestId}`;

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-serif text-label font-semibold text-foreground">{typeLabel}</h3>
        <Badge tone={stateMeta.tone}>{stateMeta.label}</Badge>
      </div>
      <dl className="grid grid-cols-1 gap-x-3 gap-y-1 text-meta sm:grid-cols-[auto_1fr]">
        {request.summary ? (
          <>
            <dt className="font-medium text-muted">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.summaryFieldLabel}
            </dt>
            <dd className="break-words text-ink-2">{request.summary}</dd>
          </>
        ) : null}
        {targetRefsText ? (
          <>
            <dt className="font-medium text-muted">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.targetRefsLabel}
            </dt>
            <dd className="break-words text-ink-2">{targetRefsText}</dd>
          </>
        ) : null}
        {outcomeText ? (
          <>
            <dt className="font-medium text-muted">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.outcomeLabel}
            </dt>
            <dd className="break-words text-ink-2">{outcomeText}</dd>
          </>
        ) : null}
        {resolvedAtText ? (
          <>
            <dt className="font-medium text-muted">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.resolvedAtLabel}
            </dt>
            <dd className="text-ink-2">{resolvedAtText}</dd>
          </>
        ) : null}
        <dt className="font-medium text-muted">{FAMILY_PRIVACY_REQUESTS_CONTENT.createdLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(request.createdAt)}</dd>
        {slaTargetText ? (
          <>
            <dt className="font-medium text-muted">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.slaTargetLabel}
            </dt>
            <dd className="text-ink-2">{slaTargetText}</dd>
          </>
        ) : null}
      </dl>
      <p className="text-meta text-muted">{resolveFamilyPrivacyStateNote(request.state)}</p>
      {actions.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{FAMILY_PRIVACY_REQUESTS_CONTENT.actionErrorTitle}</p>
          <p>{actions.errorMessage}</p>
        </div>
      ) : null}
      {actions.conflict ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
        >
          <div className="flex flex-col gap-1">
            <p className="font-serif text-label font-semibold text-foreground">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.conflictTitle}
            </p>
            <p className="text-meta text-ink-2">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.conflictDescription}
            </p>
          </div>
          <div>
            <Button type="button" variant="secondary" onClick={actions.reloadLatest}>
              {FAMILY_PRIVACY_REQUESTS_CONTENT.conflictReloadLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {open ? (
        <div className="flex flex-wrap gap-2">
          {canTriage ? (
            <Button
              type="button"
              disabled={disabled}
              onClick={() => {
                void actions.triage();
              }}
            >
              {actions.pendingAction === "triage"
                ? FAMILY_PRIVACY_REQUESTS_CONTENT.triageWorkingLabel
                : FAMILY_PRIVACY_REQUESTS_CONTENT.triageButtonLabel}
            </Button>
          ) : null}
          <Button
            ref={triggerRef}
            type="button"
            variant="secondary"
            disabled={disabled}
            onClick={actions.openWithdrawConfirm}
          >
            {FAMILY_PRIVACY_REQUESTS_CONTENT.withdrawButtonLabel}
          </Button>
        </div>
      ) : null}
      {actions.confirming && open ? (
        <div
          ref={confirmRef}
          role="alertdialog"
          aria-labelledby={confirmTitleId}
          className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
          onKeyDown={actions.confirmDialogKeyDown}
        >
          <div className="flex flex-col gap-1">
            <p id={confirmTitleId} className="font-serif text-label font-semibold text-foreground">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.withdrawConfirmTitle}
            </p>
            <p className="text-meta text-ink-2">
              {FAMILY_PRIVACY_REQUESTS_CONTENT.withdrawConfirmDescription}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="danger"
              disabled={actions.isWithdrawing}
              onClick={() => {
                void actions.confirmWithdraw();
              }}
            >
              {actions.isWithdrawing
                ? FAMILY_PRIVACY_REQUESTS_CONTENT.withdrawWorkingLabel
                : FAMILY_PRIVACY_REQUESTS_CONTENT.withdrawConfirmActionLabel}
            </Button>
            <Button
              ref={cancelRef}
              type="button"
              variant="secondary"
              disabled={actions.isWithdrawing}
              onClick={actions.closeWithdrawConfirm}
            >
              {FAMILY_PRIVACY_REQUESTS_CONTENT.withdrawDismissLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
