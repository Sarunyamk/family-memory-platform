"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { STORAGE_UNITS, type StorageUnit } from "@/lib/constants/storage-units";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { formatBangkokDateTime } from "@/lib/format/format-bangkok-date-time";
import { formatStorageBytes } from "@/lib/format/format-storage-bytes";
import { STORAGE_REQUEST_STATUS_META } from "@/lib/constants/storage-request-status";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { ADMIN_STORAGE_CONTENT } from "../constants/admin-storage-content";
import { useAdminStorageRequestDecision } from "../hooks/use-admin-storage-request-decision";
import type {
  AdminStorageRequestRecord,
  AdminStorageRequestView,
  ApproveStorageRequestResult,
} from "../types";

export function AdminStorageRequestCard({
  request,
  onApprove,
  onReject,
}: {
  request: AdminStorageRequestView;
  onApprove: (
    request: AdminStorageRequestView,
    grantedBytes: number,
  ) => Promise<ApiEnvelope<ApproveStorageRequestResult>>;
  onReject: (
    request: AdminStorageRequestView,
    reason?: string,
  ) => Promise<ApiEnvelope<AdminStorageRequestRecord>>;
}) {
  const form = useAdminStorageRequestDecision({ request, onApprove, onReject });
  const meta = STORAGE_REQUEST_STATUS_META[request.status];
  const busy = form.pendingAction !== null;
  const approveInputId = `admin-storage-approve-${request.requestId}`;
  const approveUnitId = `admin-storage-approve-unit-${request.requestId}`;
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="break-all font-serif text-label font-semibold text-foreground">
            {request.familyName}
          </h3>
          <p className="break-all text-meta text-muted">
            {`${ADMIN_STORAGE_CONTENT.requesterLabel}: ${request.requesterUsername}`}
          </p>
        </div>
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </div>
      <dl className="grid grid-cols-1 gap-x-3 gap-y-1 text-meta sm:grid-cols-[auto_1fr]">
        <dt className="font-medium text-muted">{ADMIN_STORAGE_CONTENT.requestedLabel}</dt>
        <dd className="break-words text-ink-2">{formatStorageBytes(request.requestedBytes)}</dd>
        {request.grantedBytes !== null ? (
          <>
            <dt className="font-medium text-muted">{ADMIN_STORAGE_CONTENT.grantedLabel}</dt>
            <dd className="break-words text-ink-2">{formatStorageBytes(request.grantedBytes)}</dd>
          </>
        ) : null}
        {request.reason ? (
          <>
            <dt className="font-medium text-muted">{ADMIN_STORAGE_CONTENT.reasonLabel}</dt>
            <dd className="break-words text-ink-2">{request.reason}</dd>
          </>
        ) : null}
        {request.decidedByUsername ? (
          <>
            <dt className="font-medium text-muted">{ADMIN_STORAGE_CONTENT.decidedByLabel}</dt>
            <dd className="break-all text-ink-2">{request.decidedByUsername}</dd>
          </>
        ) : null}
        {request.decisionReason ? (
          <>
            <dt className="font-medium text-muted">{ADMIN_STORAGE_CONTENT.decisionReasonLabel}</dt>
            <dd className="break-words text-ink-2">{request.decisionReason}</dd>
          </>
        ) : null}
        <dt className="font-medium text-muted">{ADMIN_STORAGE_CONTENT.requestedAtLabel}</dt>
        <dd className="text-ink-2">{formatBangkokDateTime(request.createdAt)}</dd>
      </dl>
      {request.status === "pending" ? (
        <p className="text-meta text-muted">{ADMIN_STORAGE_CONTENT.pendingNote}</p>
      ) : null}
      {form.conflict ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
        >
          <div className="flex flex-col gap-1">
            <p className="font-serif text-label font-semibold text-foreground">
              {ADMIN_STORAGE_CONTENT.conflictTitle}
            </p>
            <p className="text-meta text-ink-2">{ADMIN_STORAGE_CONTENT.conflictDescription}</p>
          </div>
          <div>
            <Button type="button" variant="secondary" onClick={form.reloadLatest}>
              {ADMIN_STORAGE_CONTENT.conflictReloadLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {form.errorTitle ? (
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
          {form.fieldError ? (
            <p role="alert" className="text-meta font-medium text-danger">
              {form.fieldError}
            </p>
          ) : null}
          <form
            className="flex flex-col gap-3"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void form.approve();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
              <TextField
                id={approveInputId}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                label={ADMIN_STORAGE_CONTENT.approveInputLabel}
                hint={ADMIN_STORAGE_CONTENT.approveInputHint}
                value={form.approveValueInput}
                disabled={busy || form.conflict}
                onChange={(event) => form.setApproveValueInput(event.target.value)}
              />
              <div className="flex flex-col gap-1.5 sm:min-w-28">
                <label htmlFor={approveUnitId} className="text-label font-medium text-foreground">
                  {ADMIN_STORAGE_CONTENT.approveUnitLabel}
                </label>
                <select
                  id={approveUnitId}
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={form.approveUnit}
                  disabled={busy || form.conflict}
                  onChange={(event) => form.setApproveUnit(event.target.value as StorageUnit)}
                >
                  {STORAGE_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || form.conflict}>
                {form.pendingAction === "approve"
                  ? ADMIN_STORAGE_CONTENT.approveWorkingLabel
                  : ADMIN_STORAGE_CONTENT.approveSubmitLabel}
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
            <TextAreaField
              id={`admin-storage-reject-reason-${request.requestId}`}
              label={ADMIN_STORAGE_CONTENT.rejectReasonLabel}
              placeholder={ADMIN_STORAGE_CONTENT.rejectReasonPlaceholder}
              hint={ADMIN_STORAGE_CONTENT.rejectReasonHint}
              maxLength={500}
              value={form.rejectReasonInput}
              disabled={busy || form.conflict}
              onChange={(event) => form.setRejectReasonInput(event.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="secondary" disabled={busy || form.conflict}>
                {form.pendingAction === "reject"
                  ? ADMIN_STORAGE_CONTENT.rejectWorkingLabel
                  : ADMIN_STORAGE_CONTENT.rejectSubmitLabel}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </article>
  );
}
