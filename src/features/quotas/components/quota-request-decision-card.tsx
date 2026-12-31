"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import {
  QUOTA_CONTENT,
  QUOTA_FEATURE_LABELS,
  QUOTA_REQUEST_STATUS_META,
} from "../constants/quotas-content";
import { useQuotaDecisionForm } from "../hooks/use-quota-decision-form";
import type { ApproveQuotaRequestResult, QuotaRequestView } from "../types";

export function QuotaRequestDecisionCard({
  request,
  requesterUsername,
  onApprove,
  onReject,
}: {
  request: QuotaRequestView;
  requesterUsername: string;
  onApprove: (
    request: QuotaRequestView,
    grantedCeiling: number,
  ) => Promise<ApiEnvelope<ApproveQuotaRequestResult>>;
  onReject: (request: QuotaRequestView, reason?: string) => Promise<ApiEnvelope<QuotaRequestView>>;
}) {
  const form = useQuotaDecisionForm({
    request,
    onApprove: (grantedCeiling) => onApprove(request, grantedCeiling),
    onReject: (reason) => onReject(request, reason),
  });
  const status = QUOTA_REQUEST_STATUS_META[request.status];
  const busy = form.pendingAction !== null;
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="font-serif text-label font-semibold text-foreground">
            {QUOTA_FEATURE_LABELS[request.feature]}
          </h3>
          <p className="break-all text-meta text-muted">
            {`${QUOTA_CONTENT.requesterLabel}: ${requesterUsername}`}
          </p>
        </div>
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
      {form.successMessage ? (
        <p
          role="status"
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success"
        >
          {form.successMessage}
        </p>
      ) : null}
      {form.conflict ? (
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
            <Button type="button" variant="secondary" onClick={form.reloadLatest}>
              {QUOTA_CONTENT.conflictReloadLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {form.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{form.errorTitle}</p>
          <p>{form.errorMessage}</p>
        </div>
      ) : null}
      {request.status === "pending" ? (
        <div className="flex flex-col gap-3">
          <form
            className="flex flex-col gap-2"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void form.approve();
            }}
          >
            <TextField
              id={`quota-approve-ceiling-${request.requestId}`}
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              label={QUOTA_CONTENT.approveCeilingLabel}
              hint={QUOTA_CONTENT.approveCeilingHint}
              value={form.approveCeilingInput}
              disabled={busy || form.conflict}
              onChange={(event) => form.setApproveCeilingInput(event.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || form.conflict}>
                {form.pendingAction === "approve"
                  ? QUOTA_CONTENT.approveWorkingLabel
                  : QUOTA_CONTENT.approveSubmitLabel}
              </Button>
            </div>
          </form>
          <form
            className="flex flex-col gap-2"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void form.reject();
            }}
          >
            <TextField
              id={`quota-reject-reason-${request.requestId}`}
              label={QUOTA_CONTENT.rejectReasonLabel}
              placeholder={QUOTA_CONTENT.rejectReasonPlaceholder}
              hint={QUOTA_CONTENT.rejectReasonHint}
              maxLength={500}
              value={form.rejectReasonInput}
              disabled={busy || form.conflict}
              onChange={(event) => form.setRejectReasonInput(event.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="secondary" disabled={busy || form.conflict}>
                {form.pendingAction === "reject"
                  ? QUOTA_CONTENT.rejectWorkingLabel
                  : QUOTA_CONTENT.rejectSubmitLabel}
              </Button>
            </div>
          </form>
          {form.fieldError ? (
            <p role="alert" className="text-meta font-medium text-danger">
              {form.fieldError}
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
