"use client";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { STORAGE_UNITS, type StorageUnit } from "@/lib/constants/storage-units";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { formatStorageBytes } from "@/lib/format/format-storage-bytes";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { ADMIN_STORAGE_CONTENT } from "../constants/admin-storage-content";
import { useAdminStorageCapForm } from "../hooks/use-admin-storage-cap-form";
import type { AdminStoragePoolView, UpdateStorageCapResult } from "../types";
import type { ApiEnvelope } from "@/lib/api/api-envelope";

function familyMetric(label: string, value: string) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-border bg-background/40 px-3 py-2">
      <dt className="text-meta font-medium text-muted">{label}</dt>
      <dd className="break-words text-label font-semibold text-foreground">{value}</dd>
    </div>
  );
}

export function AdminStorageFamilyCard({
  family,
  onUpdateCap,
}: {
  family: AdminStoragePoolView;
  onUpdateCap: (
    familyId: string,
    storageCapBytes: number,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateStorageCapResult>>;
}) {
  const form = useAdminStorageCapForm({
    family,
    onSubmit: (storageCapBytes, expectedRevision) =>
      onUpdateCap(family.familyId, storageCapBytes, expectedRevision),
  });
  const inputId = `admin-storage-cap-${family.familyId}`;
  const unitId = `admin-storage-cap-unit-${family.familyId}`;
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="break-all font-serif text-label font-semibold text-foreground">
          {family.familyName}
        </h3>
        <p className="text-meta text-muted">
          {`${ADMIN_STORAGE_CONTENT.familyRevisionPrefix}${family.revision}`}
        </p>
      </div>
      <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {familyMetric(ADMIN_STORAGE_CONTENT.familyUsedLabel, formatStorageBytes(family.usedBytes))}
        {familyMetric(
          ADMIN_STORAGE_CONTENT.familyReservedLabel,
          formatStorageBytes(family.reservedBytes),
        )}
        {familyMetric(
          ADMIN_STORAGE_CONTENT.familyPendingCleanupLabel,
          formatStorageBytes(family.pendingCleanupBytes),
        )}
        {familyMetric(
          ADMIN_STORAGE_CONTENT.familyCeilingLabel,
          formatStorageBytes(family.ceilingBytes),
        )}
        {familyMetric(
          ADMIN_STORAGE_CONTENT.familyRemainingLabel,
          formatStorageBytes(family.remainingBytes),
        )}
      </dl>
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
      {form.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{ADMIN_STORAGE_CONTENT.capErrorTitle}</p>
          <p>{form.errorMessage}</p>
        </div>
      ) : null}
      <form
        className="flex flex-col gap-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.submit();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
          <TextField
            id={inputId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            label={ADMIN_STORAGE_CONTENT.capInputLabel}
            hint={ADMIN_STORAGE_CONTENT.capInputHint}
            value={form.valueInput}
            disabled={form.pending || form.conflict}
            error={form.fieldError ?? undefined}
            onChange={(event) => form.setValueInput(event.target.value)}
          />
          <div className="flex flex-col gap-1.5 sm:min-w-28">
            <label htmlFor={unitId} className="text-label font-medium text-foreground">
              {ADMIN_STORAGE_CONTENT.capUnitLabel}
            </label>
            <select
              id={unitId}
              className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
              value={form.unit}
              disabled={form.pending || form.conflict}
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
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={form.pending || form.conflict}>
            {form.pending
              ? ADMIN_STORAGE_CONTENT.capSubmittingLabel
              : ADMIN_STORAGE_CONTENT.capSubmitLabel}
          </Button>
        </div>
      </form>
    </article>
  );
}
