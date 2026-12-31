"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { STORAGE_UNITS, type StorageUnit } from "@/lib/constants/storage-units";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { formatStorageBytes } from "@/lib/format/format-storage-bytes";
import { joinClassNames } from "@/lib/styles/join-class-names";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { QUOTA_CONTENT } from "../constants/quotas-content";
import { useFamilyStorageRequestForm } from "../hooks/use-family-storage-request-form";
import type { StorageRequestCreateInput, StorageRequestView } from "../types";

export function FamilyStorageRequestForm({
  currentCeilingBytes,
  onCreate,
}: {
  currentCeilingBytes: number;
  onCreate: (input: StorageRequestCreateInput) => Promise<ApiEnvelope<StorageRequestView>>;
}) {
  const form = useFamilyStorageRequestForm({ currentCeilingBytes, onCreate });
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{QUOTA_CONTENT.storageRequestFormTitle}</CardTitle>
        <CardDescription>{QUOTA_CONTENT.storageRequestFormDescription}</CardDescription>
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
          {form.errorMessage ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{QUOTA_CONTENT.storageRequestErrorTitle}</p>
              <p>{form.errorMessage}</p>
            </div>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
            <TextField
              id="storage-request-bytes"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              label={QUOTA_CONTENT.storageRequestBodyLabel}
              hint={`${QUOTA_CONTENT.storageRequestCeilingHintPrefix}${formatStorageBytes(currentCeilingBytes)} · ${QUOTA_CONTENT.storageRequestBodyHint}`}
              value={form.valueInput}
              disabled={form.pending}
              error={form.fieldError ?? undefined}
              onChange={(event) => form.setValueInput(event.target.value)}
            />
            <div className="flex flex-col gap-1.5 sm:min-w-28">
              <label
                htmlFor="storage-request-unit"
                className="text-label font-medium text-foreground"
              >
                {QUOTA_CONTENT.storageRequestUnitLabel}
              </label>
              <select
                id="storage-request-unit"
                className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                value={form.unit}
                disabled={form.pending}
                onChange={(event) => form.setUnit(event.target.value as StorageUnit)}
              >
                {STORAGE_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <TextAreaField
            id="storage-request-reason"
            label={QUOTA_CONTENT.storageRequestReasonLabel}
            placeholder={QUOTA_CONTENT.storageRequestReasonPlaceholder}
            hint={QUOTA_CONTENT.storageRequestReasonHint}
            maxLength={500}
            value={form.reasonInput}
            disabled={form.pending}
            onChange={(event) => form.setReasonInput(event.target.value)}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={form.pending}>
              {form.pending
                ? QUOTA_CONTENT.storageRequestSubmittingLabel
                : QUOTA_CONTENT.storageRequestSubmitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
