"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { FAMILY_INVITATIONS_CONTENT } from "../constants/family-invitations-content";
import { useOwnerInvitationForm } from "../hooks/use-owner-invitation-form";
import type {
  FamilyInvitationCreateInput,
  FamilyUnlinkedMemberOption,
  IssuedInvitationData,
} from "../types";

export function OwnerInvitationForm({
  members,
  onIssue,
}: {
  members: readonly FamilyUnlinkedMemberOption[];
  onIssue: (input: FamilyInvitationCreateInput) => Promise<ApiEnvelope<IssuedInvitationData>>;
}) {
  const form = useOwnerInvitationForm({ onIssue });
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{FAMILY_INVITATIONS_CONTENT.formTitle}</CardTitle>
        <CardDescription>{FAMILY_INVITATIONS_CONTENT.formDescription}</CardDescription>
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
          <p className="rounded-lg border border-border bg-background/60 px-3 py-2.5 text-meta text-muted">
            {FAMILY_INVITATIONS_CONTENT.lookupNote}
          </p>
          {form.errorMessage ? (
            <div
              role="alert"
              className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
            >
              <p className="font-semibold">{FAMILY_INVITATIONS_CONTENT.errorTitle}</p>
              <p>{form.errorMessage}</p>
            </div>
          ) : null}
          <TextField
            id="family-invite-username"
            label={FAMILY_INVITATIONS_CONTENT.usernameLabel}
            placeholder={FAMILY_INVITATIONS_CONTENT.usernamePlaceholder}
            hint={FAMILY_INVITATIONS_CONTENT.usernameHint}
            error={form.fieldErrors.username}
            maxLength={30}
            autoComplete="off"
            spellCheck={false}
            disabled={form.pending}
            value={form.username}
            onChange={(event) => form.setUsername(event.target.value)}
          />
          {members.length === 0 ? (
            <p className="text-meta text-muted">{FAMILY_INVITATIONS_CONTENT.memberNoneNote}</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="family-invite-member"
                className="text-label font-medium text-foreground"
              >
                {FAMILY_INVITATIONS_CONTENT.memberLabel}
              </label>
              <select
                id="family-invite-member"
                className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                value={form.memberId}
                disabled={form.pending}
                onChange={(event) => form.setMemberId(event.target.value)}
              >
                <option value="">{FAMILY_INVITATIONS_CONTENT.memberPlaceholder}</option>
                {members.map((member) => (
                  <option key={member.memberId} value={member.memberId}>
                    {member.nickname}
                  </option>
                ))}
              </select>
            </div>
          )}
          <fieldset className="flex flex-col gap-2">
            <legend className="text-label font-medium text-foreground">
              {FAMILY_INVITATIONS_CONTENT.rolesLabel}
            </legend>
            <div className="flex flex-wrap gap-4">
              <label className="flex min-h-12 items-center gap-2 text-body text-foreground">
                <input
                  id="family-invite-role-family_editor"
                  type="checkbox"
                  className="h-5 w-5"
                  checked={form.roles.includes("family_editor")}
                  disabled={form.pending}
                  onChange={() => form.toggleRole("family_editor")}
                />
                {FAMILY_INVITATIONS_CONTENT.roleEditorLabel}
              </label>
              <label className="flex min-h-12 items-center gap-2 text-body text-foreground">
                <input
                  id="family-invite-role-family_viewer"
                  type="checkbox"
                  className="h-5 w-5"
                  checked={form.roles.includes("family_viewer")}
                  disabled={form.pending}
                  onChange={() => form.toggleRole("family_viewer")}
                />
                {FAMILY_INVITATIONS_CONTENT.roleViewerLabel}
              </label>
            </div>
            <p className="text-meta text-muted">{FAMILY_INVITATIONS_CONTENT.rolesHint}</p>
          </fieldset>
          {form.fieldErrors.roles ? (
            <p role="alert" className="text-meta font-medium text-danger">
              {form.fieldErrors.roles}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={form.pending}>
              {form.pending
                ? FAMILY_INVITATIONS_CONTENT.submittingLabel
                : FAMILY_INVITATIONS_CONTENT.submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
