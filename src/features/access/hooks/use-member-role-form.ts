"use client";

import { useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ACCESS_CONTENT } from "../constants/access-content";
import type { AccessMember, UpdateMemberRolesResult } from "../types";
import {
  resolvePrimaryFamilyRole,
  type EditableFamilyRole,
} from "../utils/resolve-primary-family-role";

export function useMemberRoleForm(params: {
  member: AccessMember;
  authorizationRevision: number;
  onUpdate: (
    userId: string,
    roles: readonly EditableFamilyRole[],
    expectedRevision: number,
  ) => Promise<ApiEnvelope<UpdateMemberRolesResult>>;
}) {
  const { member, authorizationRevision, onUpdate } = params;
  const currentRole = resolvePrimaryFamilyRole(member.roles);
  const [selectedRole, setSelectedRole] = useState<EditableFamilyRole>(currentRole);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function submit(): Promise<void> {
    if (pending) return;
    setErrorMessage(null);
    setConflict(false);
    setSuccessMessage(null);
    setPending(true);
    const envelope = await onUpdate(member.userId, [selectedRole], authorizationRevision);
    setPending(false);
    if (!envelope.ok) {
      if (envelope.error.code === API_ERROR_CODES.revisionConflict) {
        setConflict(true);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setSuccessMessage(
      `${ACCESS_CONTENT.memberRoleSuccessPrefix}${member.username ?? member.userId}${ACCESS_CONTENT.memberRoleSuccessSuffix}`,
    );
  }

  function reloadLatest(): void {
    window.location.reload();
  }

  return {
    currentRole,
    selectedRole,
    setSelectedRole,
    canSave: !pending && selectedRole !== currentRole,
    pending,
    errorMessage,
    conflict,
    successMessage,
    submit,
    reloadLatest,
  };
}
