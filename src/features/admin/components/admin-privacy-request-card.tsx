"use client";

import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import {
  PRIVACY_REQUEST_OUTCOME_CODE_MAX_LENGTH,
  PRIVACY_REQUEST_OUTCOME_SUMMARY_MAX_LENGTH,
  PRIVACY_REQUEST_REASON_MAX_LENGTH,
} from "@/domain/constants/privacy";
import {
  PRIVACY_REQUEST_STATE_META,
  PRIVACY_REQUEST_TYPE_LABELS,
} from "@/lib/constants/privacy-request-status";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { isPrivacyRequestOpenState } from "@/lib/privacy/is-privacy-request-open-state";
import {
  ADMIN_PRIVACY_REQUESTS_CONTENT,
  ADMIN_PRIVACY_REQUEST_CHANNEL_LABELS,
  ADMIN_PRIVACY_REQUEST_REQUESTER_KIND_LABELS,
} from "../constants/admin-privacy-requests-content";
import { useAdminPrivacyRequestActions } from "../hooks/use-admin-privacy-request-actions";
import type { AdminPrivacyRequestView } from "../types";
import { formatOptionalPrivacyDate } from "../utils/format-optional-privacy-date";
import { resolveAdminPrivacyStateNote } from "../utils/resolve-admin-privacy-state-note";

export function AdminPrivacyRequestCard({
  request,
  onUpdated,
  onSuccess,
}: {
  request: AdminPrivacyRequestView;
  onUpdated: (request: AdminPrivacyRequestView) => void;
  onSuccess: (message: string) => void;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const actions = useAdminPrivacyRequestActions({
    request,
    onUpdated,
    onSuccess,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });
  const stateMeta = PRIVACY_REQUEST_STATE_META[request.state];
  const typeLabel = PRIVACY_REQUEST_TYPE_LABELS[request.type];
  const open = isPrivacyRequestOpenState(request.state);
  const targetRefsText =
    request.targetRefs.length > 0
      ? request.targetRefs.map((ref) => `${ref.resourceType}:${ref.resourceId}`).join(", ")
      : null;
  const canTriage = request.state === "received";
  const canAwaitRequester = request.state === "triage";
  const canStart = request.state === "triage" || request.state === "awaiting_requester";
  const canResolve = request.state === "in_progress";
  const canReject =
    request.state === "triage" ||
    request.state === "awaiting_requester" ||
    request.state === "in_progress";
  const canWithdraw = open && request.requesterKind !== "user";
  const withdrawBlockedNote =
    open && request.requesterKind === "user"
      ? ADMIN_PRIVACY_REQUESTS_CONTENT.withdrawUserBlockedNote
      : null;
  const disabled = actions.busy || actions.conflict;
  const actionsTitleId = `admin-privacy-actions-title-${request.requestId}`;
  const confirmTitleId = `admin-privacy-withdraw-title-${request.requestId}`;

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-serif text-label font-semibold text-foreground">{typeLabel}</h3>
          <p className="break-all text-meta text-muted">{request.requestId}</p>
        </div>
        <Badge tone={stateMeta.tone}>{stateMeta.label}</Badge>
      </div>
      <dl className="grid grid-cols-1 gap-x-3 gap-y-1 text-meta sm:grid-cols-[auto_1fr]">
        <dt className="font-medium text-muted">
          {ADMIN_PRIVACY_REQUESTS_CONTENT.requesterKindLabel}
        </dt>
        <dd className="break-words text-ink-2">
          {ADMIN_PRIVACY_REQUEST_REQUESTER_KIND_LABELS[request.requesterKind]}
        </dd>
        <dt className="font-medium text-muted">{ADMIN_PRIVACY_REQUESTS_CONTENT.channelLabel}</dt>
        <dd className="break-words text-ink-2">
          {ADMIN_PRIVACY_REQUEST_CHANNEL_LABELS[request.channel]}
        </dd>
        <dt className="font-medium text-muted">
          {ADMIN_PRIVACY_REQUESTS_CONTENT.requesterUserLabel}
        </dt>
        <dd className="break-all text-ink-2">
          {request.requesterUserId ?? ADMIN_PRIVACY_REQUESTS_CONTENT.emptyValue}
        </dd>
        <dt className="font-medium text-muted">
          {ADMIN_PRIVACY_REQUESTS_CONTENT.subjectMemberLabel}
        </dt>
        <dd className="break-all text-ink-2">
          {request.subjectMemberId ?? ADMIN_PRIVACY_REQUESTS_CONTENT.emptyValue}
        </dd>
        <dt className="font-medium text-muted">{ADMIN_PRIVACY_REQUESTS_CONTENT.familyLabel}</dt>
        <dd className="break-all text-ink-2">
          {request.familyId ?? ADMIN_PRIVACY_REQUESTS_CONTENT.emptyValue}
        </dd>
        <dt className="font-medium text-muted">
          {ADMIN_PRIVACY_REQUESTS_CONTENT.submittedByLabel}
        </dt>
        <dd className="break-all text-ink-2">
          {request.submittedByUserId ?? ADMIN_PRIVACY_REQUESTS_CONTENT.emptyValue}
        </dd>
        <dt className="font-medium text-muted">
          {ADMIN_PRIVACY_REQUESTS_CONTENT.assignedRoleLabel}
        </dt>
        <dd className="break-all text-ink-2">
          {request.assignedRole ?? ADMIN_PRIVACY_REQUESTS_CONTENT.emptyValue}
        </dd>
        {request.summary ? (
          <>
            <dt className="font-medium text-muted">
              {ADMIN_PRIVACY_REQUESTS_CONTENT.summaryLabel}
            </dt>
            <dd className="break-words text-ink-2">{request.summary}</dd>
          </>
        ) : null}
        {targetRefsText ? (
          <>
            <dt className="font-medium text-muted">
              {ADMIN_PRIVACY_REQUESTS_CONTENT.targetRefsLabel}
            </dt>
            <dd className="break-words text-ink-2">{targetRefsText}</dd>
          </>
        ) : null}
        <dt className="font-medium text-muted">{ADMIN_PRIVACY_REQUESTS_CONTENT.slaTargetLabel}</dt>
        <dd className="text-ink-2">
          {formatOptionalPrivacyDate(
            request.slaTargetAt,
            ADMIN_PRIVACY_REQUESTS_CONTENT.emptyValue,
          )}
        </dd>
        <dt className="font-medium text-muted">
          {ADMIN_PRIVACY_REQUESTS_CONTENT.firstResponseLabel}
        </dt>
        <dd className="text-ink-2">
          {formatOptionalPrivacyDate(
            request.firstResponseAt,
            ADMIN_PRIVACY_REQUESTS_CONTENT.emptyValue,
          )}
        </dd>
        <dt className="font-medium text-muted">{ADMIN_PRIVACY_REQUESTS_CONTENT.resolvedAtLabel}</dt>
        <dd className="text-ink-2">
          {formatOptionalPrivacyDate(request.resolvedAt, ADMIN_PRIVACY_REQUESTS_CONTENT.emptyValue)}
        </dd>
        {request.outcomeCode ? (
          <>
            <dt className="font-medium text-muted">
              {ADMIN_PRIVACY_REQUESTS_CONTENT.outcomeCodeLabel}
            </dt>
            <dd className="break-all text-ink-2">{request.outcomeCode}</dd>
          </>
        ) : null}
        {request.outcomeSummary ? (
          <>
            <dt className="font-medium text-muted">
              {ADMIN_PRIVACY_REQUESTS_CONTENT.outcomeSummaryLabel}
            </dt>
            <dd className="break-words text-ink-2">{request.outcomeSummary}</dd>
          </>
        ) : null}
        <dt className="font-medium text-muted">{ADMIN_PRIVACY_REQUESTS_CONTENT.createdAtLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(request.createdAt)}</dd>
        <dt className="font-medium text-muted">{ADMIN_PRIVACY_REQUESTS_CONTENT.updatedAtLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(request.updatedAt)}</dd>
        <dt className="font-medium text-muted">{ADMIN_PRIVACY_REQUESTS_CONTENT.revisionLabel}</dt>
        <dd className="text-ink-2">{request.requestRevision}</dd>
      </dl>
      <p className="text-meta text-muted">{resolveAdminPrivacyStateNote(request.state)}</p>
      {open ? (
        <section
          aria-labelledby={actionsTitleId}
          className="flex flex-col gap-3 rounded-lg border border-border bg-background/60 p-3"
        >
          <h4 id={actionsTitleId} className="font-serif text-label font-semibold text-foreground">
            {ADMIN_PRIVACY_REQUESTS_CONTENT.actionsTitle}
          </h4>
          {actions.fieldError ? (
            <p role="alert" className="text-meta font-medium text-danger">
              {actions.fieldError}
            </p>
          ) : null}
          {actions.errorMessage ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{ADMIN_PRIVACY_REQUESTS_CONTENT.actionErrorTitle}</p>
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
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.conflictTitle}
                </p>
                <p className="text-meta text-ink-2">
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.conflictDescription}
                </p>
              </div>
              <div>
                <Button type="button" variant="secondary" onClick={actions.reloadLatest}>
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.conflictReloadLabel}
                </Button>
              </div>
            </div>
          ) : null}
          {canTriage ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={disabled}
                onClick={() => {
                  void actions.triage();
                }}
              >
                {actions.pendingAction === "triage"
                  ? ADMIN_PRIVACY_REQUESTS_CONTENT.triageWorkingLabel
                  : ADMIN_PRIVACY_REQUESTS_CONTENT.triageButtonLabel}
              </Button>
            </div>
          ) : null}
          {canStart ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={disabled}
                onClick={() => {
                  void actions.start();
                }}
              >
                {actions.pendingAction === "start"
                  ? ADMIN_PRIVACY_REQUESTS_CONTENT.startWorkingLabel
                  : ADMIN_PRIVACY_REQUESTS_CONTENT.startButtonLabel}
              </Button>
            </div>
          ) : null}
          {canAwaitRequester ? (
            <form
              className="flex flex-col gap-3"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void actions.awaitRequester();
              }}
            >
              <h5 className="font-serif text-label font-semibold text-foreground">
                {ADMIN_PRIVACY_REQUESTS_CONTENT.awaitRequesterHeading}
              </h5>
              <TextAreaField
                id={`admin-privacy-await-reason-${request.requestId}`}
                label={ADMIN_PRIVACY_REQUESTS_CONTENT.awaitRequesterReasonLabel}
                placeholder={ADMIN_PRIVACY_REQUESTS_CONTENT.awaitRequesterReasonPlaceholder}
                hint={ADMIN_PRIVACY_REQUESTS_CONTENT.awaitRequesterReasonHint}
                maxLength={PRIVACY_REQUEST_REASON_MAX_LENGTH}
                value={actions.awaitReason}
                disabled={disabled}
                onChange={(event) => actions.setAwaitReason(event.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={disabled}>
                  {actions.pendingAction === "await-requester"
                    ? ADMIN_PRIVACY_REQUESTS_CONTENT.awaitRequesterWorkingLabel
                    : ADMIN_PRIVACY_REQUESTS_CONTENT.awaitRequesterSubmitLabel}
                </Button>
              </div>
            </form>
          ) : null}
          {canResolve ? (
            <form
              className="flex flex-col gap-3"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void actions.resolve();
              }}
            >
              <h5 className="font-serif text-label font-semibold text-foreground">
                {ADMIN_PRIVACY_REQUESTS_CONTENT.resolveHeading}
              </h5>
              <TextField
                id={`admin-privacy-resolve-code-${request.requestId}`}
                type="text"
                autoComplete="off"
                label={ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeCodeLabel}
                placeholder={ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeCodePlaceholder}
                hint={ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeCodeHint}
                maxLength={PRIVACY_REQUEST_OUTCOME_CODE_MAX_LENGTH}
                value={actions.resolveOutcomeCode}
                disabled={disabled}
                onChange={(event) => actions.setResolveOutcomeCode(event.target.value)}
              />
              <TextAreaField
                id={`admin-privacy-resolve-summary-${request.requestId}`}
                label={ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeSummaryLabel}
                placeholder={ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeSummaryPlaceholder}
                hint={ADMIN_PRIVACY_REQUESTS_CONTENT.resolveOutcomeSummaryHint}
                maxLength={PRIVACY_REQUEST_OUTCOME_SUMMARY_MAX_LENGTH}
                value={actions.resolveOutcomeSummary}
                disabled={disabled}
                onChange={(event) => actions.setResolveOutcomeSummary(event.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={disabled}>
                  {actions.pendingAction === "resolve"
                    ? ADMIN_PRIVACY_REQUESTS_CONTENT.resolveWorkingLabel
                    : ADMIN_PRIVACY_REQUESTS_CONTENT.resolveSubmitLabel}
                </Button>
              </div>
            </form>
          ) : null}
          {canReject ? (
            <form
              className="flex flex-col gap-3"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void actions.reject();
              }}
            >
              <h5 className="font-serif text-label font-semibold text-foreground">
                {ADMIN_PRIVACY_REQUESTS_CONTENT.rejectHeading}
              </h5>
              <TextField
                id={`admin-privacy-reject-code-${request.requestId}`}
                type="text"
                autoComplete="off"
                label={ADMIN_PRIVACY_REQUESTS_CONTENT.rejectOutcomeCodeLabel}
                hint={ADMIN_PRIVACY_REQUESTS_CONTENT.rejectOutcomeCodeHint}
                maxLength={PRIVACY_REQUEST_OUTCOME_CODE_MAX_LENGTH}
                value={actions.rejectOutcomeCode}
                disabled={disabled}
                onChange={(event) => actions.setRejectOutcomeCode(event.target.value)}
              />
              <TextAreaField
                id={`admin-privacy-reject-summary-${request.requestId}`}
                label={ADMIN_PRIVACY_REQUESTS_CONTENT.rejectOutcomeSummaryLabel}
                hint={ADMIN_PRIVACY_REQUESTS_CONTENT.rejectOutcomeSummaryHint}
                maxLength={PRIVACY_REQUEST_OUTCOME_SUMMARY_MAX_LENGTH}
                value={actions.rejectOutcomeSummary}
                disabled={disabled}
                onChange={(event) => actions.setRejectOutcomeSummary(event.target.value)}
              />
              <TextField
                id={`admin-privacy-reject-reason-${request.requestId}`}
                type="text"
                autoComplete="off"
                label={ADMIN_PRIVACY_REQUESTS_CONTENT.rejectReasonLabel}
                placeholder={ADMIN_PRIVACY_REQUESTS_CONTENT.rejectReasonPlaceholder}
                hint={ADMIN_PRIVACY_REQUESTS_CONTENT.rejectReasonHint}
                maxLength={PRIVACY_REQUEST_REASON_MAX_LENGTH}
                value={actions.rejectReason}
                disabled={disabled}
                onChange={(event) => actions.setRejectReason(event.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="secondary" disabled={disabled}>
                  {actions.pendingAction === "reject"
                    ? ADMIN_PRIVACY_REQUESTS_CONTENT.rejectWorkingLabel
                    : ADMIN_PRIVACY_REQUESTS_CONTENT.rejectSubmitLabel}
                </Button>
              </div>
            </form>
          ) : null}
          {canWithdraw ? (
            <div className="flex flex-col gap-3 border-t border-border pt-3">
              <h5 className="font-serif text-label font-semibold text-foreground">
                {ADMIN_PRIVACY_REQUESTS_CONTENT.withdrawHeading}
              </h5>
              <div className="flex flex-wrap gap-2">
                <Button
                  ref={triggerRef}
                  type="button"
                  variant="secondary"
                  disabled={disabled}
                  onClick={actions.openWithdrawConfirm}
                >
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.withdrawButtonLabel}
                </Button>
              </div>
            </div>
          ) : null}
          {actions.confirming && canWithdraw ? (
            <div
              ref={confirmRef}
              role="alertdialog"
              aria-labelledby={confirmTitleId}
              className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
              onKeyDown={actions.confirmDialogKeyDown}
            >
              <div className="flex flex-col gap-1">
                <p
                  id={confirmTitleId}
                  className="font-serif text-label font-semibold text-foreground"
                >
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.withdrawConfirmTitle}
                </p>
                <p className="text-meta text-ink-2">
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.withdrawConfirmDescription}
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
                    ? ADMIN_PRIVACY_REQUESTS_CONTENT.withdrawWorkingLabel
                    : ADMIN_PRIVACY_REQUESTS_CONTENT.withdrawConfirmActionLabel}
                </Button>
                <Button
                  ref={cancelRef}
                  type="button"
                  variant="secondary"
                  disabled={actions.isWithdrawing}
                  onClick={actions.closeWithdrawConfirm}
                >
                  {ADMIN_PRIVACY_REQUESTS_CONTENT.withdrawDismissLabel}
                </Button>
              </div>
            </div>
          ) : null}
          {withdrawBlockedNote ? (
            <p className="text-meta text-muted">{withdrawBlockedNote}</p>
          ) : null}
        </section>
      ) : null}
    </article>
  );
}
