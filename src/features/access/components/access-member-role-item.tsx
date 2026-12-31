"use client";

import { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FAMILY_ROLE_LABELS_TH, type FamilyRoleName } from "@/domain/constants/family-roles";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { ACCESS_CONTENT } from "../constants/access-content";
import { useMemberRoleForm } from "../hooks/use-member-role-form";
import { useOwnerTransferAction } from "../hooks/use-owner-transfer-action";
import type { AccessMember, UpdateMemberRolesResult } from "../types";
import type { EditableFamilyRole } from "../utils/resolve-primary-family-role";

export function AccessMemberRoleItem({
  member,
  authorizationRevision,
  canRemoveOwner,
  onUpdate,
  onAddOwner,
  onRemoveOwner,
}: {
  member: AccessMember;
  authorizationRevision: number;
  canRemoveOwner: boolean;
  onUpdate: (
    userId: string,
    roles: readonly EditableFamilyRole[],
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateMemberRolesResult>>;
  onAddOwner: (
    userId: string,
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateMemberRolesResult>>;
  onRemoveOwner: (userId: string, expectedRevision: number) => Promise<ApiEnvelope<null>>;
}) {
  const form = useMemberRoleForm({ member, authorizationRevision, onUpdate });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const owner = useOwnerTransferAction({
    member,
    canRemoveOwner,
    authorizationRevision,
    onAddOwner,
    onRemoveOwner,
    triggerRef,
    containerRef: confirmRef,
    cancelRef,
  });
  const isActive = member.status === "active";
  const selectId = `access-role-${member.userId}`;
  const username = member.username ?? member.userId;
  const dialogTitleId = `access-owner-confirm-title-${member.userId}`;
  const dialogIsPromote = owner.confirmAction === "promote";
  return (
    <li>
      <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="break-all font-semibold text-foreground">{username}</span>
          <Badge tone={isActive ? "success" : "warning"}>
            {isActive ? ACCESS_CONTENT.memberStatusActive : ACCESS_CONTENT.memberStatusInactive}
          </Badge>
          {member.roles.map((role) => (
            <Badge key={role} tone={role === "family_owner" ? "primary" : "neutral"}>
              {FAMILY_ROLE_LABELS_TH[role as FamilyRoleName] ?? role}
            </Badge>
          ))}
        </div>
        {owner.isOwner ? (
          <div className="flex flex-col gap-3">
            <p className="text-meta text-muted">{ACCESS_CONTENT.ownerRoleNote}</p>
            {canRemoveOwner ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  ref={triggerRef}
                  type="button"
                  variant="danger"
                  disabled={owner.pending || owner.conflict}
                  onClick={owner.openConfirm}
                >
                  {ACCESS_CONTENT.demoteOwnerLabel}
                </Button>
              </div>
            ) : (
              <p className="text-meta text-muted">{ACCESS_CONTENT.ownerLastNote}</p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {form.successMessage ? (
              <p
                role="status"
                className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success"
              >
                {form.successMessage}
              </p>
            ) : null}
            {form.conflict ? (
              <div
                role="alert"
                className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
              >
                <div className="flex flex-col gap-1">
                  <p className="font-serif text-label font-semibold text-foreground">
                    {ACCESS_CONTENT.conflictTitle}
                  </p>
                  <p className="text-meta text-ink-2">{ACCESS_CONTENT.conflictDescription}</p>
                </div>
                <div>
                  <Button type="button" variant="secondary" onClick={form.reloadLatest}>
                    {ACCESS_CONTENT.conflictReloadLabel}
                  </Button>
                </div>
              </div>
            ) : null}
            {form.errorMessage ? (
              <div
                role="alert"
                className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
              >
                <p className="font-semibold">{ACCESS_CONTENT.memberRoleErrorTitle}</p>
                <p>{form.errorMessage}</p>
              </div>
            ) : null}
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex min-w-48 flex-col gap-1.5">
                <label htmlFor={selectId} className="text-label font-medium text-foreground">
                  {ACCESS_CONTENT.memberRoleLabel}
                </label>
                <select
                  id={selectId}
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={form.selectedRole}
                  disabled={form.pending || form.conflict}
                  onChange={(event) =>
                    form.setSelectedRole(event.target.value as EditableFamilyRole)
                  }
                >
                  <option value="family_editor">{ACCESS_CONTENT.roleEditorLabel}</option>
                  <option value="family_viewer">{ACCESS_CONTENT.roleViewerLabel}</option>
                </select>
              </div>
              <Button
                type="button"
                disabled={!form.canSave || form.conflict}
                onClick={() => {
                  void form.submit();
                }}
              >
                {form.pending
                  ? ACCESS_CONTENT.memberRoleSavingLabel
                  : ACCESS_CONTENT.memberRoleSaveLabel}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                ref={triggerRef}
                type="button"
                variant="secondary"
                disabled={owner.pending || owner.conflict}
                onClick={owner.openConfirm}
              >
                {ACCESS_CONTENT.promoteOwnerLabel}
              </Button>
            </div>
          </div>
        )}
        {owner.successMessage ? (
          <p
            role="status"
            className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2 text-meta font-medium text-success"
          >
            {owner.successMessage}
          </p>
        ) : null}
        {owner.conflict ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
          >
            <div className="flex flex-col gap-1">
              <p className="font-serif text-label font-semibold text-foreground">
                {ACCESS_CONTENT.conflictTitle}
              </p>
              <p className="text-meta text-ink-2">{ACCESS_CONTENT.conflictDescription}</p>
            </div>
            <div>
              <Button type="button" variant="secondary" onClick={owner.reloadLatest}>
                {ACCESS_CONTENT.conflictReloadLabel}
              </Button>
            </div>
          </div>
        ) : null}
        {owner.errorMessage ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
          >
            <p className="font-semibold">{owner.errorTitle}</p>
            <p>{owner.errorMessage}</p>
          </div>
        ) : null}
        {owner.confirming ? (
          <div
            ref={confirmRef}
            role="alertdialog"
            aria-labelledby={dialogTitleId}
            className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
            onKeyDown={owner.confirmDialogKeyDown}
          >
            <div className="flex flex-col gap-1">
              <p id={dialogTitleId} className="font-serif text-label font-semibold text-foreground">
                {dialogIsPromote
                  ? ACCESS_CONTENT.promoteOwnerConfirmTitle
                  : ACCESS_CONTENT.demoteOwnerConfirmTitle}
              </p>
              <p className="text-meta text-ink-2">
                {dialogIsPromote
                  ? `${ACCESS_CONTENT.promoteOwnerConfirmDescriptionPrefix}${username}${ACCESS_CONTENT.promoteOwnerConfirmDescriptionSuffix}`
                  : `${ACCESS_CONTENT.demoteOwnerConfirmDescriptionPrefix}${username}${ACCESS_CONTENT.demoteOwnerConfirmDescriptionSuffix}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={dialogIsPromote ? "primary" : "danger"}
                disabled={owner.busy}
                onClick={() => {
                  void owner.confirmTransfer();
                }}
              >
                {owner.busy
                  ? dialogIsPromote
                    ? ACCESS_CONTENT.promoteOwnerWorkingLabel
                    : ACCESS_CONTENT.demoteOwnerWorkingLabel
                  : dialogIsPromote
                    ? ACCESS_CONTENT.promoteOwnerConfirmActionLabel
                    : ACCESS_CONTENT.demoteOwnerConfirmActionLabel}
              </Button>
              <Button
                ref={cancelRef}
                type="button"
                variant="secondary"
                disabled={owner.busy}
                onClick={owner.closeConfirm}
              >
                {dialogIsPromote
                  ? ACCESS_CONTENT.promoteOwnerDismissLabel
                  : ACCESS_CONTENT.demoteOwnerDismissLabel}
              </Button>
            </div>
          </div>
        ) : null}
      </article>
    </li>
  );
}
