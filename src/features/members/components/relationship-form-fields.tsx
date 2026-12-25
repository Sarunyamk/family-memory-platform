"use client";

import { TextField } from "@/components/ui/text-field";
import { RELATIONSHIP_LIMITS } from "@/domain/constants/relationships";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";
import type { MemberRelationshipCandidate } from "../types";
import {
  formatRelationshipCandidateLabel,
  relationshipDirectionOptions,
  relationshipFieldId,
  relationshipKindForDirection,
  relationshipSubtypeOptions,
  type RelationshipDirection,
  type RelationshipFormErrors,
  type RelationshipFormValues,
} from "../utils/member-relationship-form";
import { BuddhistYearPicker } from "./buddhist-year-picker";

export type RelationshipFormFieldsProps = {
  idPrefix: string;
  focusLabel: string;
  candidates: readonly MemberRelationshipCandidate[];
  values: RelationshipFormValues;
  errors?: RelationshipFormErrors;
  disabled?: boolean;
  showDirection?: boolean;
  onChange: (patch: Partial<RelationshipFormValues>) => void;
  onDirectionChange: (direction: RelationshipDirection) => void;
};

/**
 * Shared relationship fields for initial-member creation and profile add.
 * Participants are always chosen from active Family members; partner years are
 * year-only B.E. values via BuddhistYearPicker.
 */
export function RelationshipFormFields({
  idPrefix,
  focusLabel,
  candidates,
  values,
  errors = {},
  disabled = false,
  showDirection = true,
  onChange,
  onDirectionChange,
}: RelationshipFormFieldsProps) {
  const content = MEMBER_RELATIONSHIP_CONTENT;
  const fields = content.fields;
  const kind = relationshipKindForDirection(values.direction);
  const directionId = relationshipFieldId(idPrefix, "direction");
  const relativeId = relationshipFieldId(idPrefix, "relativeMemberId");
  const subtypeId = relationshipFieldId(idPrefix, "subtype");
  const roleLabelId = relationshipFieldId(idPrefix, "roleLabel");
  const relativeError = errors.relativeMemberId;
  const subtypeError = errors.subtype;
  const roleLabelError = errors.roleLabel;
  const directionOptions = relationshipDirectionOptions(focusLabel);
  const subtypeOptions = relationshipSubtypeOptions(values.direction);

  return (
    <div className="flex flex-col gap-4">
      {showDirection ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={directionId} className="text-label font-medium text-foreground">
            {fields.directionLabel}
          </label>
          <select
            id={directionId}
            value={values.direction}
            disabled={disabled}
            onChange={(event) => onDirectionChange(event.target.value as RelationshipDirection)}
            className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
          >
            {directionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={relativeId} className="text-label font-medium text-foreground">
            {fields.relativeLabel}
          </label>
          <select
            id={relativeId}
            value={values.relativeMemberId}
            disabled={disabled}
            aria-required="true"
            aria-invalid={relativeError ? true : undefined}
            aria-describedby={relativeError ? `${relativeId}-error` : undefined}
            onChange={(event) => onChange({ relativeMemberId: event.target.value })}
            className={joinClassNames(
              TEXT_FIELD_INPUT_CLASSES,
              relativeError ? "border-danger" : "border-input-border",
            )}
          >
            <option value="">{fields.relativePlaceholder}</option>
            {candidates.map((candidate) => (
              <option key={candidate.memberId} value={candidate.memberId}>
                {formatRelationshipCandidateLabel(candidate)}
              </option>
            ))}
          </select>
          {relativeError ? (
            <p
              id={`${relativeId}-error`}
              role="alert"
              className="text-meta font-medium text-danger"
            >
              {relativeError}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={subtypeId} className="text-label font-medium text-foreground">
            {fields.subtypeLabel}
          </label>
          <select
            id={subtypeId}
            value={values.subtype}
            disabled={disabled}
            aria-required="true"
            aria-invalid={subtypeError ? true : undefined}
            aria-describedby={subtypeError ? `${subtypeId}-error` : undefined}
            onChange={(event) =>
              onChange({ subtype: event.target.value as RelationshipFormValues["subtype"] })
            }
            className={joinClassNames(
              TEXT_FIELD_INPUT_CLASSES,
              subtypeError ? "border-danger" : "border-input-border",
            )}
          >
            {subtypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {subtypeError ? (
            <p id={`${subtypeId}-error`} role="alert" className="text-meta font-medium text-danger">
              {subtypeError}
            </p>
          ) : null}
        </div>
      </div>
      <TextField
        id={roleLabelId}
        label={fields.roleLabelLabel}
        placeholder={fields.roleLabelPlaceholder}
        hint={fields.roleLabelHint}
        maxLength={RELATIONSHIP_LIMITS.roleLabelMaxLength}
        autoComplete="off"
        disabled={disabled}
        error={roleLabelError}
        value={values.roleLabel}
        onChange={(event) => onChange({ roleLabel: event.target.value })}
      />
      {kind === "partner" ? (
        <div className="flex flex-col gap-3 rounded-xl border border-gold-soft/60 bg-background/40 p-3">
          <p className="text-meta text-muted">{fields.yearsHint}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <BuddhistYearPicker
              id={relationshipFieldId(idPrefix, "startedYear")}
              label={fields.startedYearLabel}
              error={errors.startedYear}
              value={values.startedYear}
              purpose="partnerStart"
              clearable
              disabled={disabled}
              onChange={(next) => onChange({ startedYear: next })}
            />
            <BuddhistYearPicker
              id={relationshipFieldId(idPrefix, "endedYear")}
              label={fields.endedYearLabel}
              error={errors.endedYear}
              value={values.endedYear}
              purpose="partnerEnd"
              clearable
              disabled={disabled}
              onChange={(next) => onChange({ endedYear: next })}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
