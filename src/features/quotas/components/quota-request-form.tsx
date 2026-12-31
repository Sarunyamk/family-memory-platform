"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { QUOTA_FEATURES, type QuotaFeature } from "@/domain/constants/quotas";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { QUOTA_CONTENT, QUOTA_FEATURE_LABELS } from "../constants/quotas-content";
import { useQuotaRequestForm } from "../hooks/use-quota-request-form";
import type { QuotaFeatureView, QuotaRequestCreateInput, QuotaRequestView } from "../types";
import type { ApiEnvelope } from "@/lib/api/api-envelope";

export function QuotaRequestForm({
  quotas,
  onCreate,
}: {
  quotas: readonly QuotaFeatureView[];
  onCreate: (input: QuotaRequestCreateInput) => Promise<ApiEnvelope<QuotaRequestView>>;
}) {
  const form = useQuotaRequestForm({ quotas, onCreate });
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{QUOTA_CONTENT.requestFormTitle}</CardTitle>
        <CardDescription>{QUOTA_CONTENT.requestFormDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void form.submit();
          }}
        >
          {form.successMessage ? (
            <p
              role="status"
              className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
            >
              {form.successMessage}
            </p>
          ) : null}
          {form.submitError ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{QUOTA_CONTENT.requestErrorTitle}</p>
              <p>{form.submitError}</p>
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="quota-request-feature"
              className="text-label font-medium text-foreground"
            >
              {QUOTA_CONTENT.requestFeatureLabel}
            </label>
            <select
              id="quota-request-feature"
              className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
              disabled={form.isSubmitting}
              {...form.register("feature")}
            >
              {QUOTA_FEATURES.map((feature: QuotaFeature) => (
                <option key={feature} value={feature}>
                  {QUOTA_FEATURE_LABELS[feature]}
                </option>
              ))}
            </select>
          </div>
          <TextField
            id="quota-request-ceiling"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            label={QUOTA_CONTENT.requestCeilingLabel}
            placeholder="เช่น 10"
            hint={`${QUOTA_CONTENT.requestCeilingHintPrefix}${form.currentCeiling}${QUOTA_CONTENT.requestCeilingHintSuffix}`}
            error={form.errors.requestedCeiling?.message}
            disabled={form.isSubmitting}
            {...form.register("requestedCeiling")}
          />
          <TextAreaField
            id="quota-request-reason"
            label={QUOTA_CONTENT.requestReasonLabel}
            placeholder={QUOTA_CONTENT.requestReasonPlaceholder}
            hint={QUOTA_CONTENT.requestReasonHint}
            error={form.errors.reason?.message}
            maxLength={500}
            disabled={form.isSubmitting}
            {...form.register("reason")}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={form.isSubmitting}>
              {form.isSubmitting
                ? QUOTA_CONTENT.requestSubmittingLabel
                : QUOTA_CONTENT.requestSubmitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
