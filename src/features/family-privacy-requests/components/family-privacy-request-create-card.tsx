"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TextAreaField } from "@/components/ui/text-area-field";
import {
  PRIVACY_REQUEST_SUMMARY_MAX_LENGTH,
  PRIVACY_REQUEST_TYPES,
  type PrivacyRequestType,
} from "@/domain/constants/privacy";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { PRIVACY_REQUEST_TYPE_LABELS } from "@/lib/constants/privacy-request-status";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { FAMILY_PRIVACY_REQUESTS_CONTENT } from "../constants/family-privacy-requests-content";
import { useFamilyPrivacyRequestCreateForm } from "../hooks/use-family-privacy-request-create-form";
import type {
  CreateFamilyPrivacyRequestFormInput,
  FamilyPrivacyMemberOption,
  FamilyPrivacyRequestView,
} from "../types";

export function FamilyPrivacyRequestCreateCard({
  members,
  onCreate,
}: {
  members: readonly FamilyPrivacyMemberOption[];
  onCreate: (
    input: CreateFamilyPrivacyRequestFormInput,
  ) => Promise<ApiEnvelope<FamilyPrivacyRequestView>>;
}) {
  const form = useFamilyPrivacyRequestCreateForm({ members, onCreate });
  const successRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    successRef.current?.focus();
  }, [form.successMessage]);

  const summaryHint = `${FAMILY_PRIVACY_REQUESTS_CONTENT.summaryHintPrefix}${PRIVACY_REQUEST_SUMMARY_MAX_LENGTH.toLocaleString("th-TH")}${FAMILY_PRIVACY_REQUESTS_CONTENT.summaryHintSuffix}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{FAMILY_PRIVACY_REQUESTS_CONTENT.createCardTitle}</CardTitle>
        <CardDescription>{FAMILY_PRIVACY_REQUESTS_CONTENT.createCardDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        {members.length === 0 ? (
          <EmptyState
            title={FAMILY_PRIVACY_REQUESTS_CONTENT.memberEmptyTitle}
            description={FAMILY_PRIVACY_REQUESTS_CONTENT.memberEmptyDescription}
          />
        ) : (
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
                <p className="font-semibold">{FAMILY_PRIVACY_REQUESTS_CONTENT.createErrorTitle}</p>
                <p>{form.errorMessage}</p>
              </div>
            ) : null}
            {form.fieldError ? (
              <p role="alert" className="text-meta font-medium text-danger">
                {form.fieldError}
              </p>
            ) : null}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="family-privacy-request-member"
                className="text-label font-medium text-foreground"
              >
                {FAMILY_PRIVACY_REQUESTS_CONTENT.memberLabel}
              </label>
              <select
                id="family-privacy-request-member"
                className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                aria-describedby="family-privacy-request-member-hint"
                value={form.memberId}
                disabled={form.pending}
                onChange={(event) => form.setMemberId(event.target.value)}
              >
                {members.map((member) => (
                  <option key={member.memberId} value={member.memberId}>
                    {member.nickname}
                  </option>
                ))}
              </select>
              <p id="family-privacy-request-member-hint" className="text-meta text-muted">
                {FAMILY_PRIVACY_REQUESTS_CONTENT.memberHint}
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="family-privacy-request-type"
                className="text-label font-medium text-foreground"
              >
                {FAMILY_PRIVACY_REQUESTS_CONTENT.typeLabel}
              </label>
              <select
                id="family-privacy-request-type"
                className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                aria-describedby="family-privacy-request-type-hint"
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
              <p id="family-privacy-request-type-hint" className="text-meta text-muted">
                {FAMILY_PRIVACY_REQUESTS_CONTENT.typeHint}
              </p>
            </div>
            <TextAreaField
              id="family-privacy-request-summary"
              label={FAMILY_PRIVACY_REQUESTS_CONTENT.summaryLabel}
              placeholder={FAMILY_PRIVACY_REQUESTS_CONTENT.summaryPlaceholder}
              hint={summaryHint}
              maxLength={PRIVACY_REQUEST_SUMMARY_MAX_LENGTH}
              value={form.summary}
              disabled={form.pending}
              onChange={(event) => form.setSummary(event.target.value)}
            />
            <p className="text-meta text-muted">{FAMILY_PRIVACY_REQUESTS_CONTENT.formNotice}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={form.pending}>
                {form.pending
                  ? FAMILY_PRIVACY_REQUESTS_CONTENT.createPendingLabel
                  : FAMILY_PRIVACY_REQUESTS_CONTENT.createSubmitLabel}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
