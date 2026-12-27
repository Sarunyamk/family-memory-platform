"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MEMBER_RELATIONSHIP_CONTENT } from "../constants/member-relationship-content";
import { useMemberRelationshipManager } from "../hooks/use-member-relationship-manager";
import type {
  MemberRelationshipCandidate,
  MemberRelationshipCouple,
  MemberRelationshipRowView,
} from "../types";
import {
  formatRelationshipDeletedAt,
  formatRelationshipHeadline,
  formatRelationshipMeta,
  formatRelationshipWarningMessages,
  RELATIONSHIP_ADD_ID_PREFIX,
} from "../utils/member-relationship-form";
import { RelationshipEditForm } from "./relationship-edit-form";
import { RelationshipFormFields } from "./relationship-form-fields";
import { RelationshipWarningPanel } from "./relationship-warning-panel";

export type MemberRelationshipsManagerProps = {
  familyId: string;
  memberId: string;
  memberNickname: string;
  timeZone: string;
  treeRevision: number;
  candidates: readonly MemberRelationshipCandidate[];
  couples: readonly MemberRelationshipCouple[];
  relationships: readonly MemberRelationshipRowView[];
  deletedRelationships: readonly MemberRelationshipRowView[];
  canRestore: boolean;
};

const ADD_ID_PREFIX = RELATIONSHIP_ADD_ID_PREFIX;

/**
 * Profile relationship manager for graph managers: add, edit subtype/role/
 * partner years, soft-delete, and (Family Owner/Super Admin) restore within
 * the 30-day window. Conflicts and warnings stay explicit and server-verified.
 */
export function MemberRelationshipsManager({
  familyId,
  memberId,
  memberNickname,
  timeZone,
  treeRevision,
  candidates,
  couples,
  relationships,
  deletedRelationships,
  canRestore,
}: MemberRelationshipsManagerProps) {
  const manager = useMemberRelationshipManager({
    familyId,
    memberId,
    memberNickname,
    treeRevision,
    candidates,
    couples,
    relationships,
    deletedRelationships,
    canRestore,
  });
  const content = MEMBER_RELATIONSHIP_CONTENT;
  const pendingMessages = manager.pendingWarning
    ? formatRelationshipWarningMessages(manager.pendingWarning.codes)
    : [];
  const errorHeading = manager.conflict
    ? content.errors.conflictTitle
    : content.errors.genericTitle;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <CardTitle as="h2">{content.managerTitle}</CardTitle>
            <CardDescription>{content.managerDescription}</CardDescription>
          </div>
          <AtteeMascot size="sm" state={manager.mascotState} className="h-20 w-auto shrink-0" />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {manager.errorMessage ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-wrap items-start justify-between gap-3 rounded-xl border border-danger/40 bg-danger-soft/50 p-3 text-meta text-danger"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="font-semibold">{errorHeading}</p>
              <p>{manager.errorMessage}</p>
            </div>
            {manager.conflict ? (
              <Button
                type="button"
                variant="secondary"
                disabled={manager.isRefreshing}
                onClick={manager.refreshLatest}
              >
                {manager.isRefreshing ? content.loadingLatest : content.errors.refreshLatest}
              </Button>
            ) : null}
          </div>
        ) : null}

        {manager.notice ? (
          <p
            role="status"
            aria-live="polite"
            className="our-notice-reveal rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
          >
            {manager.notice}
          </p>
        ) : null}

        {manager.pendingWarning ? (
          <RelationshipWarningPanel
            messages={pendingMessages}
            busy={manager.busy}
            onConfirm={manager.confirmPendingWarning}
            onCancel={manager.cancelPendingWarning}
          />
        ) : null}

        <section
          aria-labelledby="member-relationships-list-heading"
          className="flex flex-col gap-3"
        >
          <h3
            id="member-relationships-list-heading"
            className="font-serif text-h3 font-semibold text-foreground"
          >
            {content.listHeading}
          </h3>
          {manager.relationships.length === 0 ? (
            <p className="rounded-xl border border-gold-soft/70 bg-background/40 px-3 py-3 text-meta text-muted">
              {content.listEmpty}
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {manager.relationships.map((row) => {
                const editing = manager.editState?.relationshipId === row.relationshipId;
                const confirmingDelete = manager.deleteConfirmId === row.relationshipId;
                return (
                  <li
                    key={row.relationshipId}
                    className="flex flex-col gap-3 rounded-xl border border-gold-soft/70 bg-background/40 p-3 sm:p-4"
                  >
                    <div className="flex flex-col gap-1">
                      <p className="font-semibold text-foreground">
                        {formatRelationshipHeadline(row)}
                      </p>
                      <p className="text-meta text-ink-2">{formatRelationshipMeta(row)}</p>
                    </div>
                    {editing && manager.editState ? (
                      <RelationshipEditForm
                        kind={row.kind}
                        values={manager.editState.values}
                        errors={manager.editErrors}
                        busy={manager.busy}
                        onChange={manager.updateEditField}
                        onSave={manager.submitEdit}
                        onCancel={manager.cancelEdit}
                      />
                    ) : confirmingDelete ? (
                      <div
                        role="group"
                        aria-label={content.deleteConfirmTitle}
                        className="flex flex-col gap-2 rounded-xl border border-danger/40 bg-danger-soft/40 p-3 text-meta text-ink-2"
                      >
                        <p className="font-semibold text-foreground">
                          {content.deleteConfirmTitle}
                        </p>
                        <p>{content.deleteConfirmDescription}</p>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="danger"
                            disabled={manager.busy}
                            onClick={() => manager.confirmDelete(row.relationshipId)}
                          >
                            {manager.busy ? content.deleting : content.deleteConfirmAction}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            disabled={manager.busy}
                            onClick={manager.cancelDelete}
                          >
                            {content.cancel}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={manager.fieldsLocked}
                          onClick={() => manager.startEdit(row)}
                        >
                          {content.editCta}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={manager.fieldsLocked}
                          onClick={() => manager.requestDelete(row.relationshipId)}
                        >
                          {content.deleteCta}
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="member-relationships-add-heading"
          className="flex flex-col gap-3 border-t border-gold-soft/60 pt-4"
        >
          {manager.addOpen ? (
            <form
              className="flex flex-col gap-4"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                manager.submitAdd();
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="member-relationships-add-heading"
                  className="font-serif text-h3 font-semibold text-foreground"
                >
                  {content.addHeading}
                </h3>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={manager.fieldsLocked}
                  onClick={manager.toggleAddForm}
                >
                  {content.addToggleClose}
                </Button>
              </div>
              {candidates.length === 0 ? (
                <p className="rounded-xl border border-gold-soft/70 bg-background/40 px-3 py-3 text-meta text-ink-2">
                  {content.noCandidatesNote}
                </p>
              ) : (
                <RelationshipFormFields
                  idPrefix={ADD_ID_PREFIX}
                  focusLabel={memberNickname}
                  candidates={candidates}
                  couples={couples}
                  values={manager.addValues}
                  errors={manager.addErrors}
                  disabled={manager.fieldsLocked}
                  onChange={manager.updateAddField}
                  onDirectionChange={manager.updateAddDirection}
                />
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={manager.fieldsLocked || candidates.length === 0}>
                  {manager.busyAction === "add" ? content.addSubmitting : content.addSubmit}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={manager.fieldsLocked}
                  onClick={manager.toggleAddForm}
                >
                  {content.cancel}
                </Button>
              </div>
            </form>
          ) : (
            <Button
              type="button"
              variant="secondary"
              disabled={manager.fieldsLocked}
              onClick={manager.toggleAddForm}
            >
              {content.addToggleOpen}
            </Button>
          )}
        </section>

        {canRestore && manager.deletedRelationships.length > 0 ? (
          <section
            aria-labelledby="member-relationships-deleted-heading"
            className="flex flex-col gap-3 border-t border-gold-soft/60 pt-4"
          >
            <div className="flex flex-col gap-1">
              <h3
                id="member-relationships-deleted-heading"
                className="font-serif text-h3 font-semibold text-foreground"
              >
                {content.deletedHeading}
              </h3>
              <p className="text-meta text-muted">{content.deletedDescription}</p>
            </div>
            <ul className="flex flex-col gap-3">
              {manager.deletedRelationships.map((row) => (
                <li
                  key={row.relationshipId}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-gold-soft/70 bg-background/30 p-3"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="font-semibold text-foreground">
                      {formatRelationshipHeadline(row)}
                    </p>
                    <p className="text-meta text-ink-2">{formatRelationshipMeta(row)}</p>
                    <p className="text-meta text-muted">
                      {`${content.deletedAtPrefix}${
                        row.deletedAt ? formatRelationshipDeletedAt(row.deletedAt, timeZone) : "—"
                      }`}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={manager.fieldsLocked}
                    onClick={() => manager.restoreRelationship(row.relationshipId)}
                  >
                    {manager.busyAction === "restore" ? content.restoring : content.restoreCta}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </CardContent>
    </Card>
  );
}
