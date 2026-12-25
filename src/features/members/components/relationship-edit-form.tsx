"use client";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { RELATIONSHIP_LIMITS, type RelationshipKind } from "@/domain/constants/relationships";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";
import {
  relationshipFieldId,
  relationshipSubtypeOptionsForKind,
  RELATIONSHIP_EDIT_ID_PREFIX,
  type RelationshipEditFormErrors,
  type RelationshipEditFormValues,
} from "../utils/member-relationship-form";
import { BuddhistYearPicker } from "./buddhist-year-picker";

export type RelationshipEditFormProps = {
  kind: RelationshipKind;
  values: RelationshipEditFormValues;
  errors: RelationshipEditFormErrors;
  busy: boolean;
  onChange: (patch: Partial<RelationshipEditFormValues>) => void;
  onSave: () => void;
  onCancel: () => void;
};

const ID_PREFIX = RELATIONSHIP_EDIT_ID_PREFIX;

/** Inline edit for subtype, optional role label, and partner years only. */
export function RelationshipEditForm({
  kind,
  values,
  errors,
  busy,
  onChange,
  onSave,
  onCancel,
}: RelationshipEditFormProps) {
  const content = MEMBER_RELATIONSHIP_CONTENT;
  const fields = content.fields;
  const subtypeId = relationshipFieldId(ID_PREFIX, "subtype");
  const roleLabelId = relationshipFieldId(ID_PREFIX, "roleLabel");
  const subtypeOptions = relationshipSubtypeOptionsForKind(kind);
  return (
    <div
      role="group"
      aria-label={content.editHeading}
      className="flex flex-col gap-4 rounded-xl border border-gold-soft/70 bg-background/50 p-3"
    >
      <p className="text-label font-semibold text-foreground">{content.editHeading}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={subtypeId} className="text-label font-medium text-foreground">
            {fields.subtypeLabel}
          </label>
          <select
            id={subtypeId}
            value={values.subtype}
            disabled={busy}
            aria-invalid={errors.subtype ? true : undefined}
            aria-describedby={errors.subtype ? `${subtypeId}-error` : undefined}
            onChange={(event) =>
              onChange({ subtype: event.target.value as RelationshipEditFormValues["subtype"] })
            }
            className={joinClassNames(
              TEXT_FIELD_INPUT_CLASSES,
              errors.subtype ? "border-danger" : "border-input-border",
            )}
          >
            {subtypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {errors.subtype ? (
            <p id={`${subtypeId}-error`} role="alert" className="text-meta font-medium text-danger">
              {errors.subtype}
            </p>
          ) : null}
        </div>
        <TextField
          id={roleLabelId}
          label={fields.roleLabelLabel}
          placeholder={fields.roleLabelPlaceholder}
          hint={fields.roleLabelHint}
          maxLength={RELATIONSHIP_LIMITS.roleLabelMaxLength}
          autoComplete="off"
          disabled={busy}
          error={errors.roleLabel}
          value={values.roleLabel}
          onChange={(event) => onChange({ roleLabel: event.target.value })}
        />
      </div>
      {kind === "partner" ? (
        <div className="flex flex-col gap-3 rounded-xl border border-gold-soft/60 bg-surface/60 p-3">
          <p className="text-meta text-muted">{fields.yearsHint}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <BuddhistYearPicker
              id={relationshipFieldId(ID_PREFIX, "startedYear")}
              label={fields.startedYearLabel}
              error={errors.startedYear}
              value={values.startedYear}
              purpose="partnerStart"
              clearable
              disabled={busy}
              onChange={(next) => onChange({ startedYear: next })}
            />
            <BuddhistYearPicker
              id={relationshipFieldId(ID_PREFIX, "endedYear")}
              label={fields.endedYearLabel}
              error={errors.endedYear}
              value={values.endedYear}
              purpose="partnerEnd"
              clearable
              disabled={busy}
              onChange={(next) => onChange({ endedYear: next })}
            />
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="primary" disabled={busy} onClick={onSave}>
          {busy ? content.addSubmitting : content.editSubmit}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
          {content.cancel}
        </Button>
      </div>
    </div>
  );
}
