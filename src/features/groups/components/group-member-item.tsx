"use client";

import { useRef, useState } from "react";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GROUP_ROLE_LABELS_TH } from "@/domain/constants/family-roles";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { GROUP_MEMBERS_CONTENT } from "../constants/group-members-content";
import type { GroupMembersPendingAction } from "../hooks/use-group-members-manager";
import type { GroupMemberView, GroupRoleValue } from "../types";

type AssignableGroupRole = "group_editor" | "group_viewer";

export function GroupMemberItem({
  member,
  pendingAction,
  conflict,
  onUpdateRole,
  onRemove,
}: {
  member: GroupMemberView;
  pendingAction: GroupMembersPendingAction;
  conflict: boolean;
  onUpdateRole: (userId: string, role: AssignableGroupRole) => Promise<boolean>;
  onRemove: (userId: string) => Promise<boolean>;
}) {
  const isOwner = member.roles.includes("group_owner");
  const currentRole: AssignableGroupRole = member.roles.includes("group_editor")
    ? "group_editor"
    : "group_viewer";
  const [selectedRole, setSelectedRole] = useState<AssignableGroupRole>(currentRole);
  const [confirming, setConfirming] = useState(false);
  const removeTriggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const busy = pendingAction !== null;
  const isRolePending = pendingAction === `role:${member.userId}`;
  const isRemoving = pendingAction === `remove:${member.userId}`;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirming,
    busy: isRemoving,
    onCancel: () => setConfirming(false),
    triggerRef: removeTriggerRef,
    containerRef: confirmRef,
    cancelRef,
  });

  async function confirmRemove(): Promise<void> {
    const success = await onRemove(member.userId);
    return success ? undefined : setConfirming(false);
  }

  return (
    <li>
      <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="break-all font-semibold text-foreground">{member.username}</span>
          {isOwner ? <Badge tone="primary">{GROUP_ROLE_LABELS_TH.group_owner}</Badge> : null}
        </div>
        {isOwner ? (
          <>
            <p className="text-meta text-muted">{GROUP_MEMBERS_CONTENT.ownerCannotRemoveNote}</p>
            <div className="flex flex-wrap gap-1.5">
              {member.roles
                .filter((role) => role !== "group_owner")
                .map((role: GroupRoleValue) => (
                  <Badge key={role} tone="neutral">
                    {GROUP_ROLE_LABELS_TH[role]}
                  </Badge>
                ))}
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex min-w-40 flex-col gap-1.5">
              <label
                htmlFor={`group-member-role-${member.userId}`}
                className="text-label font-medium text-foreground"
              >
                {GROUP_MEMBERS_CONTENT.roleLabel}
              </label>
              <select
                id={`group-member-role-${member.userId}`}
                className={joinClassNames(TEXT_FIELD_INPUT_CLASSES, "border-input-border")}
                value={selectedRole}
                disabled={busy || conflict}
                onChange={(event) => setSelectedRole(event.target.value as AssignableGroupRole)}
              >
                <option value="group_viewer">{GROUP_ROLE_LABELS_TH.group_viewer}</option>
                <option value="group_editor">{GROUP_ROLE_LABELS_TH.group_editor}</option>
              </select>
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || conflict || selectedRole === currentRole}
              onClick={() => {
                void onUpdateRole(member.userId, selectedRole);
              }}
            >
              {isRolePending
                ? GROUP_MEMBERS_CONTENT.savingRoleLabel
                : GROUP_MEMBERS_CONTENT.saveRoleLabel}
            </Button>
            <Button
              ref={removeTriggerRef}
              type="button"
              variant="danger"
              disabled={busy || conflict}
              onClick={() => setConfirming(true)}
            >
              {GROUP_MEMBERS_CONTENT.removeLabel}
            </Button>
          </div>
        )}
        {confirming ? (
          <div
            ref={confirmRef}
            role="alertdialog"
            aria-labelledby={`group-member-remove-title-${member.userId}`}
            className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
            onKeyDown={confirmDialogKeyDown}
          >
            <div className="flex flex-col gap-1">
              <p
                id={`group-member-remove-title-${member.userId}`}
                className="font-serif text-label font-semibold text-foreground"
              >
                {GROUP_MEMBERS_CONTENT.removeConfirmTitle}
              </p>
              <p className="text-meta text-ink-2">
                {`${GROUP_MEMBERS_CONTENT.removeConfirmDescriptionPrefix}${member.username}${GROUP_MEMBERS_CONTENT.removeConfirmDescriptionSuffix}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="danger"
                disabled={isRemoving}
                onClick={() => {
                  void confirmRemove();
                }}
              >
                {isRemoving
                  ? GROUP_MEMBERS_CONTENT.removeWorkingLabel
                  : GROUP_MEMBERS_CONTENT.removeConfirmActionLabel}
              </Button>
              <Button
                ref={cancelRef}
                type="button"
                variant="secondary"
                disabled={isRemoving}
                onClick={() => setConfirming(false)}
              >
                {GROUP_MEMBERS_CONTENT.removeCancelLabel}
              </Button>
            </div>
          </div>
        ) : null}
      </article>
    </li>
  );
}
