"use client";

import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { GROUP_DESCRIPTION_MAX_LENGTH, GROUP_NAME_MAX_LENGTH } from "@/domain/constants/groups";
import { GROUPS_CONTENT } from "../constants/groups-content";
import { useGroupUpdateForm } from "../hooks/use-group-update-form";
import type { GroupSummaryView, GroupUpdatedData } from "../types";

export function GroupEditForm({
  familyId,
  group,
  onUpdated,
  onCancel,
}: {
  familyId: string;
  group: GroupSummaryView;
  onUpdated: (group: GroupUpdatedData) => void;
  onCancel: () => void;
}) {
  const form = useGroupUpdateForm({ familyId, group, onUpdated });
  return (
    <form
      className="flex flex-col gap-3 rounded-lg border border-border bg-background/50 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        void form.submit();
      }}
    >
      <p className="font-serif text-label font-semibold text-foreground">
        {GROUPS_CONTENT.editFormTitle}
      </p>
      {form.conflict ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-2 rounded-lg border border-warning/40 bg-warning-soft/60 p-3"
        >
          <div className="flex flex-col gap-1">
            <p className="font-serif text-label font-semibold text-foreground">
              {GROUPS_CONTENT.conflictTitle}
            </p>
            <p className="text-meta text-ink-2">{GROUPS_CONTENT.conflictDescription}</p>
          </div>
          <div>
            <Button type="button" variant="secondary" onClick={form.reloadLatest}>
              {GROUPS_CONTENT.conflictReloadLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {form.submitError ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{GROUPS_CONTENT.updateErrorTitle}</p>
          <p>{form.submitError}</p>
        </div>
      ) : null}
      <TextField
        id={`group-edit-name-${group.groupId}`}
        label={GROUPS_CONTENT.nameLabel}
        placeholder={GROUPS_CONTENT.namePlaceholder}
        hint={GROUPS_CONTENT.nameHint}
        error={form.errors.name?.message}
        maxLength={GROUP_NAME_MAX_LENGTH}
        autoComplete="off"
        disabled={form.isSubmitting || form.conflict}
        {...form.register("name")}
      />
      <TextAreaField
        id={`group-edit-description-${group.groupId}`}
        label={GROUPS_CONTENT.descriptionLabel}
        placeholder={GROUPS_CONTENT.descriptionPlaceholder}
        hint={GROUPS_CONTENT.descriptionHint}
        error={form.errors.description?.message}
        maxLength={GROUP_DESCRIPTION_MAX_LENGTH}
        disabled={form.isSubmitting || form.conflict}
        {...form.register("description")}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={form.isSubmitting || form.conflict}>
          {form.isSubmitting ? GROUPS_CONTENT.savingLabel : GROUPS_CONTENT.saveLabel}
        </Button>
        <Button type="button" variant="secondary" disabled={form.isSubmitting} onClick={onCancel}>
          {GROUPS_CONTENT.cancelLabel}
        </Button>
      </div>
    </form>
  );
}
