"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import type {
  FamilyInvitationCreateInput,
  FamilyInvitationView,
  FamilyUnlinkedMemberOption,
  IssuedInvitationData,
} from "../types";
import { requestIssueOwnerInvitation } from "../utils/request-issue-owner-invitation";
import { requestReissueFamilyInvitation } from "../utils/request-reissue-family-invitation";
import { requestRevokeFamilyInvitation } from "../utils/request-revoke-family-invitation";

function upsertInvitation(
  invitations: readonly FamilyInvitationView[],
  updated: FamilyInvitationView,
): FamilyInvitationView[] {
  const exists = invitations.some((invitation) => invitation.invitationId === updated.invitationId);
  if (!exists) return [updated, ...invitations];
  return invitations.map((invitation) =>
    invitation.invitationId === updated.invitationId ? updated : invitation,
  );
}

export function useFamilyInvitationsExplorer(params: {
  familyId: string;
  initialInvitations: readonly FamilyInvitationView[];
  members: readonly FamilyUnlinkedMemberOption[];
}) {
  const { familyId, initialInvitations, members } = params;
  const [invitations, setInvitations] =
    useState<readonly FamilyInvitationView[]>(initialInvitations);
  const [issued, setIssued] = useState<IssuedInvitationData | null>(null);

  async function issueInvitation(
    input: FamilyInvitationCreateInput,
  ): Promise<ApiEnvelope<IssuedInvitationData>> {
    const envelope = await requestIssueOwnerInvitation({
      familyId,
      username: input.username,
      memberId: input.memberId,
      roles: input.roles,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      const member = members.find((item) => item.memberId === input.memberId);
      const invitation: FamilyInvitationView = {
        invitationId: envelope.data.invitationId,
        familyId,
        targetUserId: "",
        targetUsername: input.username,
        memberId: input.memberId ?? null,
        memberNickname: member?.nickname ?? null,
        roles: [...input.roles],
        status: "pending",
        expiresAt: envelope.data.expiresAt,
        createdAt: new Date().toISOString(),
      };
      setInvitations((current) => upsertInvitation(current, invitation));
      setIssued(envelope.data);
    }
    return envelope;
  }

  async function revokeInvitation(invitationId: string): Promise<ApiEnvelope<null>> {
    const envelope = await requestRevokeFamilyInvitation({
      familyId,
      invitationId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setInvitations((current) =>
        current.map((invitation) =>
          invitation.invitationId === invitationId
            ? { ...invitation, status: "revoked" }
            : invitation,
        ),
      );
    }
    return envelope;
  }

  async function reissueInvitation(
    invitationId: string,
  ): Promise<ApiEnvelope<IssuedInvitationData>> {
    const old = invitations.find((invitation) => invitation.invitationId === invitationId);
    const envelope = await requestReissueFamilyInvitation({
      familyId,
      invitationId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok && old) {
      const next: FamilyInvitationView = {
        ...old,
        invitationId: envelope.data.invitationId,
        status: "pending",
        expiresAt: envelope.data.expiresAt,
        createdAt: new Date().toISOString(),
      };
      setInvitations((current) => {
        const marked = current.map((invitation) =>
          invitation.invitationId === invitationId
            ? { ...invitation, status: "revoked" as const }
            : invitation,
        );
        return upsertInvitation(marked, next);
      });
      setIssued(envelope.data);
    }
    return envelope;
  }

  function dismissIssued(): void {
    setIssued(null);
  }

  return {
    invitations,
    members,
    issued,
    issueInvitation,
    revokeInvitation,
    reissueInvitation,
    dismissIssued,
  };
}
