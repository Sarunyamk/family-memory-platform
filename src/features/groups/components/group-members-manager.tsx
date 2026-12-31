"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { GROUP_ROLE_LABELS_TH } from "@/domain/constants/family-roles";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { GROUP_MEMBERS_CONTENT } from "../constants/group-members-content";
import { useGroupMembersManager } from "../hooks/use-group-members-manager";
import type { GroupDetailView, GroupMemberCandidate, GroupMemberView } from "../types";
import { GroupDeleteSection } from "./group-delete-section";
import { GroupMemberItem } from "./group-member-item";

export function GroupMembersManager({
  familyId,
  groupId,
  initialGroup,
  candidates,
}: {
  familyId: string;
  groupId: string;
  initialGroup: GroupDetailView;
  candidates: readonly GroupMemberCandidate[];
}) {
  const manager = useGroupMembersManager({
    familyId,
    groupId,
    initialGroup,
    candidates,
  });
  const busy = manager.pendingAction !== null;
  const ownerName =
    manager.group.members.find((member) => member.userId === manager.group.ownerUserId)?.username ??
    null;
  return (
    <div className="flex flex-col gap-5">
      {manager.conflict ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/60 p-3"
        >
          <div className="flex flex-col gap-1">
            <p className="font-serif text-label font-semibold text-foreground">
              {GROUP_MEMBERS_CONTENT.conflictTitle}
            </p>
            <p className="text-meta text-ink-2">{GROUP_MEMBERS_CONTENT.conflictDescription}</p>
          </div>
          <div>
            <Button type="button" variant="secondary" onClick={manager.reloadLatest}>
              {GROUP_MEMBERS_CONTENT.conflictReloadLabel}
            </Button>
          </div>
        </div>
      ) : null}
      {manager.error ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-col gap-1 rounded-lg border border-danger/40 bg-danger-soft/50 px-3 py-2.5 text-meta font-medium text-danger"
        >
          <p className="font-semibold">{manager.error.title}</p>
          <p>{manager.error.message}</p>
        </div>
      ) : null}
      {manager.notice ? (
        <p
          role="status"
          className="our-notice-reveal rounded-lg border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
        >
          {manager.notice}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle as="h2">{GROUP_MEMBERS_CONTENT.ownerSectionTitle}</CardTitle>
          <CardDescription>{GROUP_MEMBERS_CONTENT.ownerSectionDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-meta text-ink-2">
            {`${GROUP_MEMBERS_CONTENT.ownerCurrentLabel}: ${
              ownerName ?? GROUP_MEMBERS_CONTENT.ownerUnsetLabel
            }`}
          </p>
          {manager.group.members.length === 0 ? (
            <p className="text-meta text-muted">{GROUP_MEMBERS_CONTENT.noMembersOwnerNote}</p>
          ) : (
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex min-w-48 flex-col gap-1.5">
                <label
                  htmlFor="group-owner-user"
                  className="text-label font-medium text-foreground"
                >
                  {GROUP_MEMBERS_CONTENT.ownerSelectLabel}
                </label>
                <select
                  id="group-owner-user"
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={manager.effectiveOwnerUserId}
                  disabled={busy || manager.conflict}
                  onChange={(event) => manager.setOwnerUserIdSelection(event.target.value)}
                >
                  {manager.group.members.map((member: GroupMemberView) => (
                    <option key={member.userId} value={member.userId}>
                      {member.username}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                type="button"
                disabled={
                  busy ||
                  manager.conflict ||
                  manager.effectiveOwnerUserId.length === 0 ||
                  manager.effectiveOwnerUserId === manager.group.ownerUserId
                }
                onClick={() => {
                  void manager.submitAssignOwner();
                }}
              >
                {manager.pendingAction === "owner"
                  ? GROUP_MEMBERS_CONTENT.ownerSubmittingLabel
                  : GROUP_MEMBERS_CONTENT.ownerSubmitLabel}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <CardTitle as="h2">{GROUP_MEMBERS_CONTENT.membersHeading}</CardTitle>
            <p className="text-meta text-muted">
              {`${manager.group.members.length} ${GROUP_MEMBERS_CONTENT.memberCountSuffix}`}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          {manager.group.members.length === 0 ? (
            <EmptyState
              title={GROUP_MEMBERS_CONTENT.emptyMembersTitle}
              description={GROUP_MEMBERS_CONTENT.emptyMembersDescription}
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {manager.group.members.map((member) => (
                <GroupMemberItem
                  key={member.userId}
                  member={member}
                  pendingAction={manager.pendingAction}
                  conflict={manager.conflict}
                  onUpdateRole={manager.updateMemberRole}
                  onRemove={manager.removeMember}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2">{GROUP_MEMBERS_CONTENT.addSectionTitle}</CardTitle>
          <CardDescription>{GROUP_MEMBERS_CONTENT.addSectionDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          {manager.availableCandidates.length === 0 ? (
            <p className="text-meta text-muted">{GROUP_MEMBERS_CONTENT.noCandidatesNote}</p>
          ) : (
            <form
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
              onSubmit={(event) => {
                event.preventDefault();
                void manager.submitAddMember();
              }}
            >
              <div className="flex flex-1 flex-col gap-1.5">
                <label
                  htmlFor="group-add-member-user"
                  className="text-label font-medium text-foreground"
                >
                  {GROUP_MEMBERS_CONTENT.addUserLabel}
                </label>
                <select
                  id="group-add-member-user"
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={manager.effectiveAddUserId}
                  disabled={busy || manager.conflict}
                  onChange={(event) => manager.setAddUserId(event.target.value)}
                >
                  {manager.availableCandidates.map((candidate) => (
                    <option key={candidate.userId} value={candidate.userId}>
                      {candidate.username}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex min-w-40 flex-col gap-1.5">
                <label
                  htmlFor="group-add-member-role"
                  className="text-label font-medium text-foreground"
                >
                  {GROUP_MEMBERS_CONTENT.addRoleLabel}
                </label>
                <select
                  id="group-add-member-role"
                  className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                  value={manager.addRole}
                  disabled={busy || manager.conflict}
                  onChange={(event) =>
                    manager.setAddRole(event.target.value as "group_editor" | "group_viewer")
                  }
                >
                  <option value="group_viewer">{GROUP_ROLE_LABELS_TH.group_viewer}</option>
                  <option value="group_editor">{GROUP_ROLE_LABELS_TH.group_editor}</option>
                </select>
              </div>
              <Button type="submit" disabled={busy || manager.conflict}>
                {manager.pendingAction === "add"
                  ? GROUP_MEMBERS_CONTENT.addSubmittingLabel
                  : GROUP_MEMBERS_CONTENT.addSubmitLabel}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <GroupDeleteSection
        groupName={manager.group.name}
        busy={busy}
        conflict={manager.conflict}
        onDelete={manager.deleteGroup}
      />
    </div>
  );
}
