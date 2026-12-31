"use client";

import { useState } from "react";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import type {
  AdminFamilyOption,
  AdminInvitationView,
  AdminRecoveryView,
  AdminUserView,
  CreatePendingUserResult,
  IssuedInvitationData,
  IssuedRecoveryData,
  UpdatePlatformRoleResult,
  UpdateUserStatusResult,
} from "../types";
import { requestCreatePendingUser } from "../utils/request-create-pending-user";
import { requestIssueAdminInvitation } from "../utils/request-issue-admin-invitation";
import { requestIssueAdminRecovery } from "../utils/request-issue-admin-recovery";
import { requestReissueAdminInvitation } from "../utils/request-reissue-admin-invitation";
import { requestReissueAdminRecovery } from "../utils/request-reissue-admin-recovery";
import { requestRevokeAdminInvitation } from "../utils/request-revoke-admin-invitation";
import { requestRevokeAdminRecovery } from "../utils/request-revoke-admin-recovery";
import { requestUpdatePlatformRole } from "../utils/request-update-platform-role";
import { requestUpdateUserStatus } from "../utils/request-update-user-status";

function upsertUser(users: readonly AdminUserView[], updated: AdminUserView): AdminUserView[] {
  const exists = users.some((user) => user.userId === updated.userId);
  if (!exists) {
    return [...users, updated].sort((first, second) =>
      first.username.localeCompare(second.username, "th"),
    );
  }
  return users
    .map((user) => (user.userId === updated.userId ? updated : user))
    .sort((first, second) => first.username.localeCompare(second.username, "th"));
}

function upsertInvitation(
  invitations: readonly AdminInvitationView[],
  updated: AdminInvitationView,
): AdminInvitationView[] {
  const exists = invitations.some((invitation) => invitation.invitationId === updated.invitationId);
  if (!exists) return [updated, ...invitations];
  return invitations.map((invitation) =>
    invitation.invitationId === updated.invitationId ? updated : invitation,
  );
}

function applyIssuedRecovery(
  current: readonly AdminRecoveryView[],
  issued: IssuedRecoveryData,
): AdminRecoveryView[] {
  const revoked = current.map((item) =>
    item.userId === issued.userId && item.status === "pending"
      ? { ...item, status: "revoked" as const }
      : item,
  );
  const next: AdminRecoveryView = {
    recoveryId: issued.recoveryId,
    userId: issued.userId,
    username: issued.username,
    status: "pending",
    expiresAt: issued.expiresAt,
    createdAt: new Date().toISOString(),
  };
  return [next, ...revoked.filter((item) => item.recoveryId !== issued.recoveryId)];
}

export function useAdminAccountsExplorer(params: {
  initialUsers: readonly AdminUserView[];
  initialInvitations: readonly AdminInvitationView[];
  initialRecoveries: readonly AdminRecoveryView[];
  families: readonly AdminFamilyOption[];
}) {
  const { initialUsers, initialInvitations, initialRecoveries, families } = params;
  const [users, setUsers] = useState<readonly AdminUserView[]>(initialUsers);
  const [invitations, setInvitations] =
    useState<readonly AdminInvitationView[]>(initialInvitations);
  const [recoveries, setRecoveries] = useState<readonly AdminRecoveryView[]>(initialRecoveries);
  const [issued, setIssued] = useState<IssuedInvitationData | null>(null);
  const [issuedRecovery, setIssuedRecovery] = useState<IssuedRecoveryData | null>(null);

  async function createPendingUser(
    username: string,
  ): Promise<ApiEnvelope<CreatePendingUserResult>> {
    const envelope = await requestCreatePendingUser({
      username,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setUsers((current) =>
        upsertUser(current, {
          userId: envelope.data.userId,
          username: envelope.data.username,
          status: envelope.data.status,
          platformRole: null,
          accountRevision: envelope.data.accountRevision,
          hasCredential: false,
          memberships: [],
        }),
      );
    }
    return envelope;
  }

  async function updateUserStatus(
    userId: string,
    status: "active" | "inactive",
    expectedRevision: number,
  ): Promise<ApiEnvelope<UpdateUserStatusResult>> {
    const envelope = await requestUpdateUserStatus({
      userId,
      status,
      expectedRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setUsers((current) =>
        current.map((user) =>
          user.userId === userId
            ? {
                ...user,
                status: envelope.data.status,
                accountRevision: envelope.data.accountRevision,
              }
            : user,
        ),
      );
    }
    return envelope;
  }

  async function updatePlatformRole(
    userId: string,
    role: "platform_super_admin" | null,
    expectedRevision: number,
  ): Promise<ApiEnvelope<UpdatePlatformRoleResult>> {
    const envelope = await requestUpdatePlatformRole({
      userId,
      role,
      expectedRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setUsers((current) =>
        current.map((user) =>
          user.userId === userId
            ? {
                ...user,
                platformRole: envelope.data.platformRole,
                accountRevision: envelope.data.accountRevision,
              }
            : user,
        ),
      );
    }
    return envelope;
  }

  async function issueInvitation(input: {
    targetUserId: string;
    familyId: string;
    memberId?: string;
    roles: readonly ("family_editor" | "family_viewer")[];
  }): Promise<ApiEnvelope<IssuedInvitationData>> {
    const envelope = await requestIssueAdminInvitation({
      userId: input.targetUserId,
      familyId: input.familyId,
      memberId: input.memberId,
      roles: input.roles,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      const user = users.find((item) => item.userId === input.targetUserId);
      const family = families.find((item) => item.familyId === input.familyId);
      const member = family?.members.find((item) => item.memberId === input.memberId);
      const invitation: AdminInvitationView = {
        invitationId: envelope.data.invitationId,
        familyId: input.familyId,
        familyName: family?.name ?? input.familyId,
        targetUserId: input.targetUserId,
        targetUsername: user?.username ?? input.targetUserId,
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
    const envelope = await requestRevokeAdminInvitation({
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
    const envelope = await requestReissueAdminInvitation({
      invitationId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok && old) {
      const next: AdminInvitationView = {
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

  async function issueRecovery(userId: string): Promise<ApiEnvelope<IssuedRecoveryData>> {
    const envelope = await requestIssueAdminRecovery({
      userId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setIssuedRecovery(envelope.data);
      setRecoveries((current) => applyIssuedRecovery(current, envelope.data));
    }
    return envelope;
  }

  async function revokeRecovery(recoveryId: string): Promise<ApiEnvelope<null>> {
    const envelope = await requestRevokeAdminRecovery({
      recoveryId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setRecoveries((current) =>
        current.map((recovery) =>
          recovery.recoveryId === recoveryId ? { ...recovery, status: "revoked" } : recovery,
        ),
      );
    }
    return envelope;
  }

  async function reissueRecovery(recoveryId: string): Promise<ApiEnvelope<IssuedRecoveryData>> {
    const envelope = await requestReissueAdminRecovery({
      recoveryId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    if (envelope.ok) {
      setIssuedRecovery(envelope.data);
      setRecoveries((current) => {
        const marked = current.map((recovery) =>
          recovery.recoveryId === recoveryId
            ? { ...recovery, status: "revoked" as const }
            : recovery,
        );
        return applyIssuedRecovery(marked, envelope.data);
      });
    }
    return envelope;
  }

  function dismissIssued(): void {
    setIssued(null);
  }

  function dismissIssuedRecovery(): void {
    setIssuedRecovery(null);
  }

  return {
    users,
    invitations,
    recoveries,
    families,
    issued,
    issuedRecovery,
    createPendingUser,
    updateUserStatus,
    updatePlatformRole,
    issueInvitation,
    revokeInvitation,
    reissueInvitation,
    issueRecovery,
    revokeRecovery,
    reissueRecovery,
    dismissIssued,
    dismissIssuedRecovery,
  };
}
