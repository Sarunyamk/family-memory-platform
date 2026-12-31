"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { GROUP_MEMBERS_CONTENT } from "../constants/group-members-content";
import type {
  GroupDetailView,
  GroupMemberCandidate,
  GroupMemberView,
  GroupRoleValue,
} from "../types";
import { requestAddGroupMember } from "../utils/request-add-group-member";
import { requestAssignGroupOwner } from "../utils/request-assign-group-owner";
import { requestDeleteGroup } from "../utils/request-delete-group";
import { requestRemoveGroupMember } from "../utils/request-remove-group-member";
import { requestUpdateGroupMember } from "../utils/request-update-group-member";

export type GroupMembersPendingAction =
  "add" | "owner" | "delete" | `role:${string}` | `remove:${string}` | null;

export type GroupMembersError = {
  title: string;
  message: string;
} | null;

type AssignableGroupRole = "group_editor" | "group_viewer";

export function useGroupMembersManager(params: {
  familyId: string;
  groupId: string;
  initialGroup: GroupDetailView;
  candidates: readonly GroupMemberCandidate[];
}) {
  const { familyId, groupId, initialGroup, candidates } = params;
  const router = useRouter();
  const [group, setGroup] = useState<GroupDetailView>(initialGroup);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<GroupMembersError>(null);
  const [conflict, setConflict] = useState(false);
  const [pendingAction, setPendingAction] = useState<GroupMembersPendingAction>(null);
  const [addUserId, setAddUserId] = useState("");
  const [addRole, setAddRole] = useState<AssignableGroupRole>("group_viewer");
  const [ownerUserIdSelection, setOwnerUserIdSelection] = useState("");

  const availableCandidates = candidates.filter(
    (candidate) => !group.members.some((member) => member.userId === candidate.userId),
  );
  const effectiveAddUserId = availableCandidates.some((candidate) => candidate.userId === addUserId)
    ? addUserId
    : (availableCandidates[0]?.userId ?? "");
  const effectiveOwnerUserId = group.members.some(
    (member) => member.userId === ownerUserIdSelection,
  )
    ? ownerUserIdSelection
    : (group.ownerUserId ?? group.members[0]?.userId ?? "");

  function handleFailure(failure: ApiErrorPayload, title: string): void {
    if (failure.code === API_ERROR_CODES.revisionConflict) {
      setConflict(true);
      return;
    }
    setError({ title, message: formatApiErrorNotice(failure) });
  }

  function usernameFor(userId: string): string {
    return (
      group.members.find((member) => member.userId === userId)?.username ??
      candidates.find((candidate) => candidate.userId === userId)?.username ??
      userId
    );
  }

  async function addMember(userId: string, role: AssignableGroupRole): Promise<boolean> {
    if (pendingAction !== null || conflict) return false;
    setPendingAction("add");
    setNotice(null);
    setError(null);
    const envelope = await requestAddGroupMember({
      familyId,
      groupId,
      input: { userId, roles: [role] },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error, GROUP_MEMBERS_CONTENT.addErrorTitle);
      return false;
    }
    const username = usernameFor(userId);
    setGroup((current) => ({
      ...current,
      groupRevision: envelope.data.groupRevision,
      members: [...current.members, { userId, username, roles: envelope.data.roles }],
    }));
    setNotice(
      `${GROUP_MEMBERS_CONTENT.addSuccessPrefix}${username}${GROUP_MEMBERS_CONTENT.addSuccessSuffix}`,
    );
    return true;
  }

  async function updateMemberRole(userId: string, role: AssignableGroupRole): Promise<boolean> {
    if (pendingAction !== null || conflict) return false;
    setPendingAction(`role:${userId}`);
    setNotice(null);
    setError(null);
    const envelope = await requestUpdateGroupMember({
      familyId,
      groupId,
      userId,
      input: { roles: [role], expectedGroupRevision: group.groupRevision },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error, GROUP_MEMBERS_CONTENT.roleErrorTitle);
      return false;
    }
    const username = usernameFor(userId);
    setGroup((current) => ({
      ...current,
      groupRevision: envelope.data.groupRevision,
      members: current.members.map((member): GroupMemberView =>
        member.userId === userId ? { ...member, roles: envelope.data.roles } : member,
      ),
    }));
    setNotice(
      `${GROUP_MEMBERS_CONTENT.roleSuccessPrefix}${username}${GROUP_MEMBERS_CONTENT.roleSuccessSuffix}`,
    );
    return true;
  }

  async function removeMember(userId: string): Promise<boolean> {
    if (pendingAction !== null || conflict) return false;
    const username = usernameFor(userId);
    setPendingAction(`remove:${userId}`);
    setNotice(null);
    setError(null);
    const envelope = await requestRemoveGroupMember({
      familyId,
      groupId,
      userId,
      expectedGroupRevision: group.groupRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error, GROUP_MEMBERS_CONTENT.removeErrorTitle);
      return false;
    }
    setGroup((current) => ({
      ...current,
      groupRevision: current.groupRevision + 1,
      members: current.members.filter((member) => member.userId !== userId),
    }));
    setNotice(
      `${GROUP_MEMBERS_CONTENT.removeSuccessPrefix}${username}${GROUP_MEMBERS_CONTENT.removeSuccessSuffix}`,
    );
    return true;
  }

  async function assignOwner(userId: string): Promise<boolean> {
    if (pendingAction !== null || conflict) return false;
    const username = usernameFor(userId);
    setPendingAction("owner");
    setNotice(null);
    setError(null);
    const envelope = await requestAssignGroupOwner({
      familyId,
      groupId,
      input: { userId, expectedGroupRevision: group.groupRevision },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error, GROUP_MEMBERS_CONTENT.ownerErrorTitle);
      return false;
    }
    setGroup((current) => ({
      ...current,
      groupRevision: envelope.data.groupRevision,
      ownerUserId: envelope.data.ownerUserId,
      members: current.members.map((member): GroupMemberView => {
        if (member.userId === userId) {
          return {
            ...member,
            roles: [
              "group_owner",
              ...member.roles.filter((role) => role !== "group_owner"),
            ] as GroupRoleValue[],
          };
        }
        if (member.roles.includes("group_owner")) {
          const remaining = member.roles.filter((role) => role !== "group_owner");
          return {
            ...member,
            roles: (remaining.length > 0 ? remaining : ["group_viewer"]) as GroupRoleValue[],
          };
        }
        return member;
      }),
    }));
    setNotice(
      `${GROUP_MEMBERS_CONTENT.ownerSuccessPrefix}${username}${GROUP_MEMBERS_CONTENT.ownerSuccessSuffix}`,
    );
    return true;
  }

  async function submitAddMember(): Promise<void> {
    if (effectiveAddUserId.length === 0) return;
    const success = await addMember(effectiveAddUserId, addRole);
    if (success) {
      setAddUserId("");
      setAddRole("group_viewer");
    }
  }

  async function submitAssignOwner(): Promise<void> {
    if (effectiveOwnerUserId.length === 0) return;
    const success = await assignOwner(effectiveOwnerUserId);
    if (success) setOwnerUserIdSelection(effectiveOwnerUserId);
  }

  async function deleteGroup(): Promise<boolean> {
    if (pendingAction !== null || conflict) return false;
    setPendingAction("delete");
    setNotice(null);
    setError(null);
    const envelope = await requestDeleteGroup({
      familyId,
      groupId,
      expectedGroupRevision: group.groupRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      handleFailure(envelope.error, GROUP_MEMBERS_CONTENT.deleteErrorTitle);
      return false;
    }
    router.push(`/families/${encodeURIComponent(familyId)}/groups`);
    return true;
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    group,
    notice,
    error,
    conflict,
    pendingAction,
    addRole,
    effectiveAddUserId,
    effectiveOwnerUserId,
    availableCandidates,
    setAddRole,
    setAddUserId,
    setOwnerUserIdSelection,
    submitAddMember,
    submitAssignOwner,
    updateMemberRole,
    removeMember,
    deleteGroup,
    reloadLatest,
  };
}
