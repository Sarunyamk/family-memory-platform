"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { GROUP_DESCRIPTION_MAX_LENGTH, GROUP_NAME_MAX_LENGTH } from "@/domain/constants/groups";
import { GROUPS_CONTENT } from "../constants/groups-content";
import { useGroupCreateForm } from "../hooks/use-group-create-form";
import type { GroupCreatedData } from "../types";

export function GroupCreateForm({
  familyId,
  onCreated,
}: {
  familyId: string;
  onCreated: (group: GroupCreatedData) => void;
}) {
  const form = useGroupCreateForm({ familyId, onCreated });
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{GROUPS_CONTENT.createTitle}</CardTitle>
        <CardDescription>{GROUPS_CONTENT.createDescription}</CardDescription>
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
          {form.submitError ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{GROUPS_CONTENT.createErrorTitle}</p>
              <p>{form.submitError}</p>
            </div>
          ) : null}
          <TextField
            id="group-create-name"
            label={GROUPS_CONTENT.nameLabel}
            placeholder={GROUPS_CONTENT.namePlaceholder}
            hint={GROUPS_CONTENT.nameHint}
            error={form.errors.name?.message}
            maxLength={GROUP_NAME_MAX_LENGTH}
            autoComplete="off"
            disabled={form.isSubmitting}
            {...form.register("name")}
          />
          <TextAreaField
            id="group-create-description"
            label={GROUPS_CONTENT.descriptionLabel}
            placeholder={GROUPS_CONTENT.descriptionPlaceholder}
            hint={GROUPS_CONTENT.descriptionHint}
            error={form.errors.description?.message}
            maxLength={GROUP_DESCRIPTION_MAX_LENGTH}
            disabled={form.isSubmitting}
            {...form.register("description")}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={form.isSubmitting}>
              {form.isSubmitting
                ? GROUPS_CONTENT.createSubmittingLabel
                : GROUPS_CONTENT.createSubmitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
