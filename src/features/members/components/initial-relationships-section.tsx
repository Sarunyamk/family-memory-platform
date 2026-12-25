"use client";

import { Button } from "@/components/ui/button";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";
import type { MemberRelationshipCandidate, MemberRelationshipCouple } from "../types";
import {
  formatRelationshipWarningMessages,
  type InitialRelationshipRow,
  type InitialRelationshipSaved,
  type RelationshipDirection,
  type RelationshipFormErrors,
  type RelationshipFormValues,
} from "../utils/member-relationship-form";
import { RelationshipFormFields } from "./relationship-form-fields";
import { RelationshipWarningPanel } from "./relationship-warning-panel";

export type InitialRelationshipsSectionProps = {
  candidates: readonly MemberRelationshipCandidate[];
  couples: readonly MemberRelationshipCouple[];
  rows: readonly InitialRelationshipRow[];
  errorsByRow: Readonly<Record<string, RelationshipFormErrors>>;
  formError: string | null;
  savedRelationships: readonly InitialRelationshipSaved[];
  memberCreated: boolean;
  warningCodes: readonly string[] | null;
  busy: boolean;
  onAddRow: () => void;
  onRemoveRow: (rowId: string) => void;
  onChangeRow: (rowId: string, patch: Partial<RelationshipFormValues>) => void;
  onDirectionChange: (rowId: string, direction: RelationshipDirection) => void;
  onConfirmWarning: () => void;
  onCancelWarning: () => void;
};

/**
 * Required initial relationships on the create-member form. At least one
 * complete relationship is validated before any member POST when candidates
 * exist; the first member in an empty Family is exempt because nobody exists
 * to link to yet.
 */
export function InitialRelationshipsSection({
  candidates,
  couples,
  rows,
  errorsByRow,
  formError,
  savedRelationships,
  memberCreated,
  warningCodes,
  busy,
  onAddRow,
  onRemoveRow,
  onChangeRow,
  onDirectionChange,
  onConfirmWarning,
  onCancelWarning,
}: InitialRelationshipsSectionProps) {
  const content = MEMBER_RELATIONSHIP_CONTENT;
  const initial = content.initial;
  const hasCandidates = candidates.length > 0;
  const locked = busy || warningCodes !== null;
  const warningMessages = warningCodes ? formatRelationshipWarningMessages(warningCodes) : [];
  const sectionTitle = hasCandidates ? initial.sectionTitle : initial.noExistingTitle;
  const sectionDescription = hasCandidates ? initial.sectionDescription : initial.noExistingNote;

  return (
    <fieldset className="flex flex-col gap-4 border-t border-gold-soft/60 pt-4">
      <legend className="flex flex-col gap-0.5">
        <span className="font-serif text-h3 font-semibold text-foreground">{sectionTitle}</span>
        <span className="text-meta text-muted">{sectionDescription}</span>
      </legend>

      {memberCreated ? (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-xl border border-warning/50 bg-warning-soft/40 p-3 text-meta text-ink-2"
        >
          <p className="font-semibold text-foreground">{initial.memberCreatedTitle}</p>
          <p>{initial.memberCreatedDescription}</p>
          {savedRelationships.length > 0 ? (
            <div className="flex flex-col gap-1 rounded-lg border border-gold-soft/70 bg-surface/80 p-2.5">
              <p className="font-medium text-foreground">{initial.savedHeading}</p>
              <ul className="list-disc space-y-0.5 pl-5">
                {savedRelationships.map((saved) => (
                  <li key={saved.key}>{`${initial.savedRowPrefix}${saved.label}`}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {memberCreated && rows.length > 0 ? (
        <p className="text-label font-medium text-foreground">{initial.pendingHeading}</p>
      ) : null}

      {formError ? (
        <p role="alert" className="text-meta font-medium text-danger">
          {formError}
        </p>
      ) : null}

      {hasCandidates ? (
        <div className="flex flex-col gap-4">
          {rows.map((row, index) => {
            const rowErrors = errorsByRow[row.rowId];
            const canRemove = rows.length > 1 || savedRelationships.length > 0;
            const rowHasSavedEdge = savedRelationships.some((saved) => saved.rowId === row.rowId);
            const idPrefix = `initial-relationship-${row.rowId}`;
            return (
              <div
                key={row.rowId}
                className="flex flex-col gap-4 rounded-xl border border-gold-soft/70 bg-background/40 p-3 sm:p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-label font-semibold text-foreground">
                    {`${initial.rowTitlePrefix}${index + 1}`}
                  </h3>
                  {canRemove ? (
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={locked}
                      aria-label={`${initial.removeRow} ${index + 1}`}
                      onClick={() => onRemoveRow(row.rowId)}
                    >
                      {initial.removeRow}
                    </Button>
                  ) : null}
                </div>
                {rowHasSavedEdge ? (
                  <p className="rounded-lg border border-gold-soft/70 bg-surface/80 px-3 py-2 text-meta text-ink-2">
                    {initial.partialRowNote}
                  </p>
                ) : null}
                <RelationshipFormFields
                  idPrefix={idPrefix}
                  focusLabel={initial.focusLabel}
                  candidates={candidates}
                  couples={couples}
                  values={row.values}
                  errors={rowErrors}
                  disabled={locked || rowHasSavedEdge}
                  onChange={(patch) => onChangeRow(row.rowId, patch)}
                  onDirectionChange={(direction) => onDirectionChange(row.rowId, direction)}
                />
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" disabled={locked} onClick={onAddRow}>
              {initial.addRow}
            </Button>
          </div>
        </div>
      ) : null}

      {warningCodes ? (
        <RelationshipWarningPanel
          title={initial.warningHeading}
          messages={warningMessages}
          busy={busy}
          onConfirm={onConfirmWarning}
          onCancel={onCancelWarning}
        />
      ) : null}
    </fieldset>
  );
}
