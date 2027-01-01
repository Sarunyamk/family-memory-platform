"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextAreaField } from "@/components/ui/text-area-field";
import {
  PRIVACY_REQUEST_SUMMARY_MAX_LENGTH,
  PRIVACY_REQUEST_TYPES,
  type PrivacyRequestType,
} from "@/domain/constants/privacy";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { PRIVACY_REQUEST_TYPE_LABELS } from "@/lib/constants/privacy-request-status";
import { PRIVACY_REQUESTS_CONTENT } from "../constants/privacy-requests-content";
import { usePrivacyRequestCreateForm } from "../hooks/use-privacy-request-create-form";
import type { CreateMyPrivacyRequestFormInput, MyPrivacyRequestView } from "../types";

export function PrivacyRequestCreateCard({
  onCreate,
}: {
  onCreate: (input: CreateMyPrivacyRequestFormInput) => Promise<ApiEnvelope<MyPrivacyRequestView>>;
}) {
  const form = usePrivacyRequestCreateForm({ onCreate });
  const successRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    successRef.current?.focus();
  }, [form.successMessage]);

  const summaryHint = `${PRIVACY_REQUESTS_CONTENT.summaryHintPrefix}${PRIVACY_REQUEST_SUMMARY_MAX_LENGTH.toLocaleString("th-TH")}${PRIVACY_REQUESTS_CONTENT.summaryHintSuffix}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{PRIVACY_REQUESTS_CONTENT.createCardTitle}</CardTitle>
        <CardDescription>{PRIVACY_REQUESTS_CONTENT.createCardDescription}</CardDescription>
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
              ref={successRef}
              role="status"
              tabIndex={-1}
              className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {form.successMessage}
            </p>
          ) : null}
          {form.errorMessage ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{PRIVACY_REQUESTS_CONTENT.createErrorTitle}</p>
              <p>{form.errorMessage}</p>
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="privacy-request-type"
              className="text-label font-medium text-foreground"
            >
              {PRIVACY_REQUESTS_CONTENT.typeLabel}
            </label>
            <select
              id="privacy-request-type"
              className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
              aria-describedby="privacy-request-type-hint"
              value={form.type}
              disabled={form.pending}
              onChange={(event) => form.setType(event.target.value as PrivacyRequestType)}
            >
              {PRIVACY_REQUEST_TYPES.map((type) => (
                <option key={type} value={type}>
                  {PRIVACY_REQUEST_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
            <p id="privacy-request-type-hint" className="text-meta text-muted">
              {PRIVACY_REQUESTS_CONTENT.typeHint}
            </p>
          </div>
          <TextAreaField
            id="privacy-request-summary"
            label={PRIVACY_REQUESTS_CONTENT.summaryLabel}
            placeholder={PRIVACY_REQUESTS_CONTENT.summaryPlaceholder}
            hint={summaryHint}
            maxLength={PRIVACY_REQUEST_SUMMARY_MAX_LENGTH}
            value={form.summary}
            disabled={form.pending}
            error={form.fieldError ?? undefined}
            onChange={(event) => form.setSummary(event.target.value)}
          />
          <p className="text-meta text-muted">{PRIVACY_REQUESTS_CONTENT.formNotice}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={form.pending}>
              {form.pending
                ? PRIVACY_REQUESTS_CONTENT.createPendingLabel
                : PRIVACY_REQUESTS_CONTENT.createSubmitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
