"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import { useAdminInvitationForm } from "../hooks/use-admin-invitation-form";
import type { AdminFamilyOption, AdminUserView, IssuedInvitationData } from "../types";

export function AdminInvitationForm({
  users,
  families,
  onIssue,
}: {
  users: readonly AdminUserView[];
  families: readonly AdminFamilyOption[];
  onIssue: (input: {
    targetUserId: string;
    familyId: string;
    memberId?: string;
    roles: readonly ("family_editor" | "family_viewer")[];
  }) => Promise<ApiEnvelope<IssuedInvitationData>>;
}) {
  const form = useAdminInvitationForm({ users, families, onIssue });
  const submitDisabled = form.pending || form.activeUsers.length === 0 || families.length === 0;
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{ADMIN_ACCOUNTS_CONTENT.invitationFormTitle}</CardTitle>
        <CardDescription>{ADMIN_ACCOUNTS_CONTENT.invitationFormDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          noValidate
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
              <p className="font-semibold">{ADMIN_ACCOUNTS_CONTENT.inviteErrorTitle}</p>
              <p>{form.errorMessage}</p>
            </div>
          ) : null}
          {form.activeUsers.length === 0 ? (
            <p className="text-meta text-muted">{ADMIN_ACCOUNTS_CONTENT.inviteNoTargets}</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-invite-target"
                className="text-label font-medium text-foreground"
              >
                {ADMIN_ACCOUNTS_CONTENT.inviteTargetLabel}
              </label>
              <select
                id="admin-invite-target"
                className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                value={form.targetUserId}
                disabled={form.pending}
                onChange={(event) => form.setTargetUserId(event.target.value)}
              >
                <option value="">{ADMIN_ACCOUNTS_CONTENT.inviteTargetPlaceholder}</option>
                {form.activeUsers.map((user) => (
                  <option key={user.userId} value={user.userId}>
                    {user.username}
                  </option>
                ))}
              </select>
            </div>
          )}
          {families.length === 0 ? (
            <p className="text-meta text-muted">{ADMIN_ACCOUNTS_CONTENT.inviteNoFamilies}</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-invite-family"
                className="text-label font-medium text-foreground"
              >
                {ADMIN_ACCOUNTS_CONTENT.inviteFamilyLabel}
              </label>
              <select
                id="admin-invite-family"
                className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                value={form.familyId}
                disabled={form.pending}
                onChange={(event) => form.setFamilyId(event.target.value)}
              >
                <option value="">{ADMIN_ACCOUNTS_CONTENT.inviteFamilyPlaceholder}</option>
                {families.map((family) => (
                  <option key={family.familyId} value={family.familyId}>
                    {family.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          {form.selectedFamily ? (
            form.eligibleMembers.length === 0 ? (
              <p className="text-meta text-muted">{ADMIN_ACCOUNTS_CONTENT.inviteNoMemberOptions}</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-invite-member"
                  className="text-label font-medium text-foreground"
                >
                  {ADMIN_ACCOUNTS_CONTENT.inviteMemberLabel}
                </label>
                <select
                  id="admin-invite-member"
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={form.memberId}
                  disabled={form.pending}
                  onChange={(event) => form.setMemberId(event.target.value)}
                >
                  <option value="">{ADMIN_ACCOUNTS_CONTENT.inviteMemberPlaceholder}</option>
                  {form.eligibleMembers.map((member) => (
                    <option key={member.memberId} value={member.memberId}>
                      {member.nickname}
                    </option>
                  ))}
                </select>
              </div>
            )
          ) : null}
          <fieldset className="flex flex-col gap-2">
            <legend className="text-label font-medium text-foreground">
              {ADMIN_ACCOUNTS_CONTENT.inviteRolesLabel}
            </legend>
            <div className="flex flex-wrap gap-4">
              <label className="flex min-h-12 items-center gap-2 text-body text-foreground">
                <input
                  id="admin-invite-role-family_editor"
                  type="checkbox"
                  className="h-5 w-5"
                  checked={form.roles.includes("family_editor")}
                  disabled={form.pending}
                  onChange={() => form.toggleRole("family_editor")}
                />
                {ADMIN_ACCOUNTS_CONTENT.inviteRoleEditorLabel}
              </label>
              <label className="flex min-h-12 items-center gap-2 text-body text-foreground">
                <input
                  id="admin-invite-role-family_viewer"
                  type="checkbox"
                  className="h-5 w-5"
                  checked={form.roles.includes("family_viewer")}
                  disabled={form.pending}
                  onChange={() => form.toggleRole("family_viewer")}
                />
                {ADMIN_ACCOUNTS_CONTENT.inviteRoleViewerLabel}
              </label>
            </div>
            <p className="text-meta text-muted">{ADMIN_ACCOUNTS_CONTENT.inviteRolesHint}</p>
          </fieldset>
          {form.fieldError ? (
            <p role="alert" className="text-meta font-medium text-danger">
              {form.fieldError}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={submitDisabled}>
              {form.pending
                ? ADMIN_ACCOUNTS_CONTENT.inviteSubmittingLabel
                : ADMIN_ACCOUNTS_CONTENT.inviteSubmitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
