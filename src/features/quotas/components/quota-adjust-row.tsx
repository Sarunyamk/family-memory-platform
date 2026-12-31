"use client";

import { Button } from "@/components/ui/button";
import type { QuotaFeature } from "@/domain/constants/quotas";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { QUOTA_CONTENT, QUOTA_FEATURE_LABELS } from "../constants/quotas-content";
import { useQuotaAdjustForm } from "../hooks/use-quota-adjust-form";
import type { DirectAdjustQuotaResult, QuotaFeatureView } from "../types";

export function QuotaAdjustRow({
  userId,
  quota,
  onAdjust,
  onAdjusted,
}: {
  userId: string;
  quota: QuotaFeatureView;
  onAdjust: (
    feature: QuotaFeature,
    ceiling: number,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<DirectAdjustQuotaResult>>;
  onAdjusted: (result: DirectAdjustQuotaResult) => void;
}) {
  const form = useQuotaAdjustForm({
    quota,
    onSubmit: (ceiling, expectedRevision) => onAdjust(quota.feature, ceiling, expectedRevision),
    onSuccess: onAdjusted,
  });
  const inputId = `quota-adjust-${userId}-${quota.feature}`;
  const hintId = `${inputId}-hint`;
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-background/40 p-3">
      <form
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          void form.submit();
        }}
      >
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor={inputId} className="text-label font-medium text-foreground">
            {`${QUOTA_CONTENT.adjustCeilingLabel}: ${QUOTA_FEATURE_LABELS[quota.feature]}`}
          </label>
          <input
            id={inputId}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
            value={form.ceilingInput}
            disabled={form.pending || form.conflict}
            aria-invalid={form.fieldError ? true : undefined}
            aria-describedby={hintId}
            onChange={(event) => form.setCeilingInput(event.target.value)}
          />
          <p id={hintId} className="text-meta text-muted">
            {QUOTA_CONTENT.adjustHint}
          </p>
        </div>
        <Button type="submit" disabled={form.pending || form.conflict}>
          {form.pending ? QUOTA_CONTENT.adjustSubmittingLabel : QUOTA_CONTENT.adjustSubmitLabel}
        </Button>
      </form>
      {form.fieldError ? (
        <p role="alert" className="text-meta font-medium text-danger">
          {form.fieldError}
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
          <p className="font-semibold">{QUOTA_CONTENT.adjustErrorTitle}</p>
          <p>{form.errorMessage}</p>
        </div>
      ) : null}
    </div>
  );
}
