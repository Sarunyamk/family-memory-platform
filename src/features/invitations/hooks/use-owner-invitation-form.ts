"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { ownerInvitationFormSchema } from "../schemas/owner-invitation-form-schema";
import type { FamilyInvitationCreateInput, IssuedInvitationData } from "../types";

type InvitableRole = "family_editor" | "family_viewer";

export function useOwnerInvitationForm(params: {
  onIssue: (input: FamilyInvitationCreateInput) => Promise<ApiEnvelope<IssuedInvitationData>>;
}) {
  const { onIssue } = params;
  const [username, setUsername] = useState("");
  const [memberId, setMemberId] = useState("");
  const [roles, setRoles] = useState<readonly InvitableRole[]>(["family_viewer"]);
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    username?: string;
    roles?: string;
  }>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function toggleRole(role: InvitableRole): void {
    setRoles((current) =>
      current.includes(role) ? current.filter((item) => item !== role) : [...current, role],
    );
  }

  async function submit(): Promise<void> {
    if (pending) return;
    setFieldErrors({});
    setErrorMessage(null);
    const parsed = ownerInvitationFormSchema.safeParse({ username, roles });
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        username: flattened.username?.[0],
        roles: flattened.roles?.[0],
      });
      return;
    }
    setPending(true);
    const envelope = await onIssue({
      username: parsed.data.username,
      ...(memberId.length > 0 ? { memberId } : {}),
      roles: parsed.data.roles,
    });
    setPending(false);
    if (!envelope.ok) {
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setUsername("");
    setMemberId("");
    setRoles(["family_viewer"]);
  }

  return {
    username,
    setUsername,
    memberId,
    setMemberId,
    roles,
    toggleRole,
    pending,
    fieldErrors,
    errorMessage,
    submit,
  };
}
