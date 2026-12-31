"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FAMILY_ROLE_LABELS_TH, type FamilyRoleName } from "@/domain/constants/family-roles";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { ACCESS_CONTENT } from "../constants/access-content";
import { useMemberRoleForm } from "../hooks/use-member-role-form";
import type { AccessMember, UpdateMemberRolesResult } from "../types";
import type { EditableFamilyRole } from "../utils/resolve-primary-family-role";

export function AccessMemberRoleItem({
  member,
  authorizationRevision,
  onUpdate,
}: {
  member: AccessMember;
  authorizationRevision: number;
  onUpdate: (
    userId: string,
    roles: readonly EditableFamilyRole[],
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateMemberRolesResult>>;
}) {
  const form = useMemberRoleForm({ member, authorizationRevision, onUpdate });
  const isOwner = member.roles.includes("family_owner");
  const isActive = member.status === "active";
  const selectId = `access-role-${member.userId}`;
  return (
    <li>
      <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="break-all font-semibold text-foreground">
            {member.username ?? member.userId}
          </span>
          <Badge tone={isActive ? "success" : "warning"}>
            {isActive ? ACCESS_CONTENT.memberStatusActive : ACCESS_CONTENT.memberStatusInactive}
          </Badge>
          {member.roles.map((role) => (
            <Badge key={role} tone={role === "family_owner" ? "primary" : "neutral"}>
              {FAMILY_ROLE_LABELS_TH[role as FamilyRoleName] ?? role}
            </Badge>
          ))}
        </div>
        {isOwner ? (
          <p className="text-meta text-muted">{ACCESS_CONTENT.ownerRoleNote}</p>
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
          </div>
        )}
      </article>
    </li>
  );
}
