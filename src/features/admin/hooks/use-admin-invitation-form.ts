"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ADMIN_ACCOUNTS_CONTENT } from "../constants/admin-accounts-content";
import type { AdminFamilyOption, AdminUserView, IssuedInvitationData } from "../types";

type InvitableRole = "family_editor" | "family_viewer";

export function useAdminInvitationForm(params: {
  users: readonly AdminUserView[];
  families: readonly AdminFamilyOption[];
  onIssue: (input: {
    targetUserId: string;
    familyId: string;
    memberId?: string;
    roles: readonly InvitableRole[];
  }) => Promise<ApiEnvelope<IssuedInvitationData>>;
}) {
  const { users, families, onIssue } = params;
  const activeUsers = users.filter((user) => user.status === "active");
  const [targetUserId, setTargetUserId] = useState("");
  const [familyId, setFamilyId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [roles, setRoles] = useState<readonly InvitableRole[]>(["family_viewer"]);
  const [pending, setPending] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const selectedFamily = families.find((family) => family.familyId === familyId) ?? null;
  const eligibleMembers = selectedFamily
    ? selectedFamily.members.filter(
        (member) => member.ownerUserId === null || member.ownerUserId === targetUserId,
      )
    : [];
  const effectiveMemberId = eligibleMembers.some((member) => member.memberId === memberId)
    ? memberId
    : "";

  function toggleRole(role: InvitableRole): void {
    setRoles((current) =>
      current.includes(role) ? current.filter((item) => item !== role) : [...current, role],
    );
  }

  async function submit(): Promise<void> {
    if (pending) return;
    setFieldError(null);
    setErrorMessage(null);
    if (targetUserId.length === 0) {
      setFieldError(ADMIN_ACCOUNTS_CONTENT.inviteValidation.targetRequired);
      return;
    }
    if (familyId.length === 0) {
      setFieldError(ADMIN_ACCOUNTS_CONTENT.inviteValidation.familyRequired);
      return;
    }
    if (roles.length === 0) {
      setFieldError(ADMIN_ACCOUNTS_CONTENT.inviteValidation.rolesRequired);
      return;
    }
    setPending(true);
    const envelope = await onIssue({
      targetUserId,
      familyId,
      ...(effectiveMemberId.length > 0 ? { memberId: effectiveMemberId } : {}),
      roles,
    });
    setPending(false);
    if (!envelope.ok) {
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setTargetUserId("");
    setFamilyId("");
    setMemberId("");
    setRoles(["family_viewer"]);
  }

  return {
    activeUsers,
    targetUserId,
    setTargetUserId,
    familyId,
    setFamilyId,
    memberId: effectiveMemberId,
    setMemberId,
    selectedFamily,
    eligibleMembers,
    roles,
    toggleRole,
    pending,
    fieldError,
    errorMessage,
    submit,
  };
}
