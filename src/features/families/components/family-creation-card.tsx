"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import { FAMILY_NAME_MAX_LENGTH } from "@/domain/constants/families";
import { FAMILY_CREATION_CONTENT } from "../constants/family-creation-content";
import { useFamilyCreationForm } from "../hooks/use-family-creation-form";

export type FamilyCreationCardProps = {
  isFirstFamily: boolean;
  availableGrantCount: number;
};

/** Creates a Family (first Family or with an active creation grant). */
export function FamilyCreationCard({
  isFirstFamily,
  availableGrantCount,
}: FamilyCreationCardProps) {
  const form = useFamilyCreationForm();
  const description = isFirstFamily
    ? FAMILY_CREATION_CONTENT.descriptionFirstFamily
    : `${FAMILY_CREATION_CONTENT.descriptionWithGrantPrefix}${availableGrantCount}${FAMILY_CREATION_CONTENT.descriptionWithGrantSuffix}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{FAMILY_CREATION_CONTENT.title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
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
              <p className="font-semibold">{FAMILY_CREATION_CONTENT.errorTitle}</p>
              <p>{form.errorMessage}</p>
            </div>
          ) : null}
          <TextField
            id="family-creation-name"
            label={FAMILY_CREATION_CONTENT.nameLabel}
            placeholder={FAMILY_CREATION_CONTENT.namePlaceholder}
            hint={FAMILY_CREATION_CONTENT.nameHint}
            error={form.errors.name?.message}
            maxLength={FAMILY_NAME_MAX_LENGTH}
            autoComplete="off"
            disabled={form.isSubmitting}
            {...form.register("name")}
          />
          <TextField
            id="family-creation-timezone"
            label={FAMILY_CREATION_CONTENT.timezoneLabel}
            placeholder={FAMILY_CREATION_CONTENT.timezonePlaceholder}
            hint={FAMILY_CREATION_CONTENT.timezoneHint}
            error={form.errors.timezone?.message}
            list="family-creation-timezone-options"
            autoComplete="off"
            spellCheck={false}
            disabled={form.isSubmitting}
            {...form.register("timezone")}
          />
          <datalist id="family-creation-timezone-options">
            {FAMILY_CREATION_CONTENT.timezoneSuggestions.map((timezone) => (
              <option key={timezone} value={timezone} />
            ))}
          </datalist>
          <div>
            <Button type="submit" disabled={form.isSubmitting}>
              {form.isSubmitting
                ? FAMILY_CREATION_CONTENT.submitPendingLabel
                : FAMILY_CREATION_CONTENT.submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
