"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import { FAMILY_NAME_MAX_LENGTH } from "@/domain/constants/families";
import { FAMILY_SETTINGS_CONTENT } from "../constants/family-settings-content";
import { useFamilySettingsForm } from "../hooks/use-family-settings-form";
import { FamilySettingsConflictNotice } from "./family-settings-conflict-notice";

export type FamilySettingsFormProps = {
  familyId: string;
  initialName: string;
  initialTimezone: string;
  initialSettingsRevision: number;
};

/** Manager-only Family name/timezone editor backed by PATCH /api/families/[id]. */
export function FamilySettingsForm({
  familyId,
  initialName,
  initialTimezone,
  initialSettingsRevision,
}: FamilySettingsFormProps) {
  const form = useFamilySettingsForm({
    familyId,
    initialName,
    initialTimezone,
    initialSettingsRevision,
  });
  const disabled = form.isSubmitting || form.conflict;
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{FAMILY_SETTINGS_CONTENT.formTitle}</CardTitle>
        <CardDescription>{FAMILY_SETTINGS_CONTENT.descriptionPrefix}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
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
          {form.conflict ? <FamilySettingsConflictNotice onReload={form.reloadLatest} /> : null}
          {form.errorMessage ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{FAMILY_SETTINGS_CONTENT.errorTitle}</p>
              <p>{form.errorMessage}</p>
            </div>
          ) : null}
          <TextField
            id="family-settings-name"
            label={FAMILY_SETTINGS_CONTENT.nameLabel}
            placeholder={FAMILY_SETTINGS_CONTENT.namePlaceholder}
            hint={FAMILY_SETTINGS_CONTENT.nameHint}
            error={form.errors.name?.message}
            maxLength={FAMILY_NAME_MAX_LENGTH}
            autoComplete="off"
            disabled={disabled}
            {...form.register("name")}
          />
          <TextField
            id="family-settings-timezone"
            label={FAMILY_SETTINGS_CONTENT.timezoneLabel}
            placeholder={FAMILY_SETTINGS_CONTENT.timezonePlaceholder}
            hint={FAMILY_SETTINGS_CONTENT.timezoneHint}
            error={form.errors.timezone?.message}
            list="family-settings-timezone-options"
            autoComplete="off"
            spellCheck={false}
            disabled={disabled}
            {...form.register("timezone")}
          />
          <datalist id="family-settings-timezone-options">
            {FAMILY_SETTINGS_CONTENT.timezoneSuggestions.map((timezone) => (
              <option key={timezone} value={timezone} />
            ))}
          </datalist>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={disabled || !form.isDirty}>
              {form.isSubmitting
                ? FAMILY_SETTINGS_CONTENT.submitPendingLabel
                : FAMILY_SETTINGS_CONTENT.submitLabel}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={form.isSubmitting || !form.isDirty}
              onClick={form.resetForm}
            >
              {FAMILY_SETTINGS_CONTENT.resetLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
