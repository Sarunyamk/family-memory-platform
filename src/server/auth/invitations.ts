import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { AUTH_POLICY } from "@/domain/constants/auth";
import type { InvitableFamilyRole } from "@/domain/constants/family-roles";
import {
  invitationRolesSchema,
  type IssueAdminInvitationInput,
  type IssueOwnerInvitationInput,
} from "@/domain/schemas/invitation";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { getServerEnv } from "@/server/env";
import {
  notFoundOrNoAccessError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { assertFamilyOwnerOrSuperAdmin, assertSuperAdmin } from "./authorization";
import { createInvitationSecrets } from "./invitation-secrets";
import type { IssuedInvitation } from "./invitation-types";

function actorRoleSummary(actor: User): string {
  return actor.platformRole === "platform_super_admin" ? "platform_super_admin" : "family_owner";
}

async function reassertFamilyManager(
  tx: Prisma.TransactionClient,
  actor: User,
  familyId: string,
): Promise<void> {
  await assertFamilyOwnerOrSuperAdmin(tx, actor, familyId);
}

function toInvitableRoles(roles: readonly string[]): InvitableFamilyRole[] | null {
  const parsed = invitationRolesSchema.safeParse(roles);
  return parsed.success ? parsed.data : null;
}

async function expireStalePendingInvitations(
  tx: Prisma.TransactionClient,
  familyId: string,
  targetUserId: string,
  now: Date,
): Promise<void> {
  await tx.invitation.updateMany({
    where: {
      familyId,
      targetUserId,
      status: "pending",
      expiresAt: { lte: now },
    },
    data: { status: "expired" },
  });
}

async function assertTargetEligibleInTransaction(
  tx: Prisma.TransactionClient,
  familyId: string,
  targetUserId: string,
  now: Date,
  excludeInvitationId?: string,
): Promise<void> {
  const target = await tx.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, status: true, username: true },
  });
  if (!target || target.status !== "active" || !target.username) {
    throw notFoundOrNoAccessError();
  }

  const family = await tx.family.findUnique({ where: { id: familyId }, select: { id: true } });
  if (!family) throw notFoundOrNoAccessError();

  const membership = await tx.membership.findUnique({
    where: { familyId_userId: { familyId, userId: targetUserId } },
    select: { id: true },
  });
  if (membership) {
    throw stateConflictError("ผู้ใช้นี้เป็นสมาชิกของครอบครัวนี้อยู่แล้ว");
  }

  await expireStalePendingInvitations(tx, familyId, targetUserId, now);

  const pending = await tx.invitation.findFirst({
    where: {
      familyId,
      targetUserId,
      status: "pending",
      ...(excludeInvitationId ? { id: { not: excludeInvitationId } } : {}),
    },
    select: { id: true },
  });
  if (pending) {
    throw stateConflictError("มีคำเชิญที่รอตอบรับอยู่แล้วสำหรับผู้ใช้นี้");
  }
}

async function assertMemberLinkableInTransaction(
  tx: Prisma.TransactionClient,
  params: { familyId: string; memberId: string | null; targetUserId: string },
): Promise<void> {
  const { familyId, memberId, targetUserId } = params;
  if (!memberId) return;
  if (!isUuid(memberId)) {
    throw validationFailedError([{ field: "memberId", code: "INVALID_MEMBER" }]);
  }
  const member = await tx.member.findFirst({
    where: { id: memberId, familyId, deletedAt: null },
    select: { id: true, ownerUserId: true },
  });
  if (!member) {
    throw validationFailedError([{ field: "memberId", code: "INVALID_MEMBER" }]);
  }
  if (member.ownerUserId && member.ownerUserId !== targetUserId) {
    throw stateConflictError("โปรไฟล์นี้ผูกบัญชีผู้ใช้อื่นอยู่แล้ว");
  }
  const otherOwned = await tx.member.findFirst({
    where: {
      familyId,
      ownerUserId: targetUserId,
      id: { not: member.id },
    },
    select: { id: true },
  });
  if (otherOwned) {
    throw stateConflictError("ผู้ใช้นี้ผูกโปรไฟล์อื่นในครอบครัวนี้อยู่แล้ว");
  }
}

async function createInvitationInTransaction(
  tx: Prisma.TransactionClient,
  params: {
    actor: User;
    familyId: string;
    targetUserId: string;
    memberId: string | null;
    roles: InvitableFamilyRole[];
    requestId: string;
    now: Date;
    reissuedFromInvitationId?: string;
  },
): Promise<IssuedInvitation> {
  const secret = getServerEnv().BETTER_AUTH_SECRET;
  const secrets = createInvitationSecrets(secret);
  const expiresAt = new Date(params.now.getTime() + AUTH_POLICY.inviteTtlMs);
  const roleSummary = actorRoleSummary(params.actor);

  await tx.invitation.create({
    data: {
      id: secrets.invitationId,
      tokenHash: secrets.tokenHash,
      activationCodeHash: secrets.activationCodeHash,
      familyId: params.familyId,
      memberId: params.memberId,
      targetUserId: params.targetUserId,
      roles: params.roles,
      status: "pending",
      attempts: 0,
      expiresAt,
      createdByUserId: params.actor.id,
    },
  });

  await writeAuditEvent(tx, {
    action: "invite_create",
    actorUserId: params.actor.id,
    actorRoleSummary: roleSummary,
    familyId: params.familyId,
    targetType: "invitation",
    targetId: secrets.invitationId,
    outcome: "success",
    requestId: params.requestId,
    changeSummary: {
      targetUserId: params.targetUserId,
      roles: params.roles,
      memberId: params.memberId,
      expiresAt: expiresAt.toISOString(),
      ...(params.reissuedFromInvitationId
        ? { reissuedFromInvitationId: params.reissuedFromInvitationId }
        : {}),
    },
  });

  return {
    invitationId: secrets.invitationId,
    expiresAt: expiresAt.toISOString(),
    linkToken: secrets.linkToken,
    activationCode: secrets.activationCode,
  };
}

/**
 * Super Admin issues an invitation to an existing or pending target User in a
 * Family. Secrets are returned once and only hashes are stored.
 */
export async function issueAdminInvitation(params: {
  actor: User;
  targetUserId: string;
  input: IssueAdminInvitationInput;
  requestId: string;
  db: PrismaClient;
}): Promise<IssuedInvitation> {
  const { actor, targetUserId, input, requestId, db } = params;
  assertSuperAdmin(actor);
  if (!isUuid(targetUserId) || !isUuid(input.familyId)) throw notFoundOrNoAccessError();

  const now = new Date();
  return db.$transaction(async (tx) => {
    await assertTargetEligibleInTransaction(tx, input.familyId, targetUserId, now);
    await assertMemberLinkableInTransaction(tx, {
      familyId: input.familyId,
      memberId: input.memberId ?? null,
      targetUserId,
    });
    return createInvitationInTransaction(tx, {
      actor,
      familyId: input.familyId,
      targetUserId,
      memberId: input.memberId ?? null,
      roles: input.roles,
      requestId,
      now,
    });
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Family Owner (or Super Admin) invites an existing active User by exact
 * username. No directory/search is exposed and every ineligible target gives
 * the same generic 404 response.
 */
export async function issueOwnerInvitation(params: {
  actor: User;
  familyId: string;
  input: IssueOwnerInvitationInput;
  requestId: string;
  db: PrismaClient;
}): Promise<IssuedInvitation> {
  const { actor, familyId, input, requestId, db } = params;
  await assertFamilyOwnerOrSuperAdmin(db, actor, familyId);

  const now = new Date();
  return db.$transaction(async (tx) => {
    await reassertFamilyManager(tx, actor, familyId);

    const target = await tx.user.findUnique({
      where: { username: input.username },
      include: {
        accounts: {
          where: { providerId: "credential" },
          select: { password: true },
        },
      },
    });
    if (
      !target ||
      target.status !== "active" ||
      !target.accounts.some((account) => Boolean(account.password))
    ) {
      throw notFoundOrNoAccessError();
    }

    await assertTargetEligibleInTransaction(tx, familyId, target.id, now);
    await assertMemberLinkableInTransaction(tx, {
      familyId,
      memberId: input.memberId ?? null,
      targetUserId: target.id,
    });

    return createInvitationInTransaction(tx, {
      actor,
      familyId,
      targetUserId: target.id,
      memberId: input.memberId ?? null,
      roles: input.roles,
      requestId,
      now,
    });
  }, DB_TRANSACTION_OPTIONS);
}

async function revokeInvitationInTransaction(
  tx: Prisma.TransactionClient,
  params: {
    actor: User;
    invitationId: string;
    scopedFamilyId: string | null;
    requestId: string;
    now: Date;
  },
): Promise<void> {
  const invitation = await tx.invitation.findUnique({
    where: { id: params.invitationId },
    select: { id: true, familyId: true, status: true, expiresAt: true },
  });
  if (!invitation) throw notFoundOrNoAccessError();
  if (params.scopedFamilyId !== null && invitation.familyId !== params.scopedFamilyId) {
    throw notFoundOrNoAccessError();
  }

  if (invitation.status === "revoked") return;
  if (invitation.status === "pending" && params.now.getTime() >= invitation.expiresAt.getTime()) {
    throw stateConflictError("คำเชิญนี้หมดอายุแล้ว");
  }
  if (invitation.status !== "pending") {
    throw stateConflictError("คำเชิญนี้ปิดแล้วไม่สามารถเพิกถอนได้");
  }

  const updated = await tx.invitation.updateMany({
    where: { id: invitation.id, status: "pending" },
    data: { status: "revoked", revokedAt: params.now },
  });
  if (updated.count !== 1) {
    throw stateConflictError("สถานะคำเชิญเปลี่ยนไปแล้ว กรุณาลองใหม่อีกครั้ง");
  }

  await writeAuditEvent(tx, {
    action: "invite_revoke",
    actorUserId: params.actor.id,
    actorRoleSummary: actorRoleSummary(params.actor),
    familyId: invitation.familyId,
    targetType: "invitation",
    targetId: invitation.id,
    outcome: "success",
    reason: "revoked_by_admin",
    requestId: params.requestId,
    changeSummary: { status: "revoked" },
  });
}

export async function revokeAdminInvitation(params: {
  actor: User;
  invitationId: string;
  requestId: string;
  db: PrismaClient;
}): Promise<void> {
  const { actor, invitationId, requestId, db } = params;
  assertSuperAdmin(actor);
  if (!isUuid(invitationId)) throw notFoundOrNoAccessError();
  const now = new Date();

  await db.$transaction(async (tx) => {
    await revokeInvitationInTransaction(tx, {
      actor,
      invitationId,
      scopedFamilyId: null,
      requestId,
      now,
    });
  }, DB_TRANSACTION_OPTIONS);
}

export async function revokeFamilyInvitation(params: {
  actor: User;
  familyId: string;
  invitationId: string;
  requestId: string;
  db: PrismaClient;
}): Promise<void> {
  const { actor, familyId, invitationId, requestId, db } = params;
  await assertFamilyOwnerOrSuperAdmin(db, actor, familyId);
  if (!isUuid(invitationId)) throw notFoundOrNoAccessError();
  const now = new Date();

  await db.$transaction(async (tx) => {
    await reassertFamilyManager(tx, actor, familyId);
    await revokeInvitationInTransaction(tx, {
      actor,
      invitationId,
      scopedFamilyId: familyId,
      requestId,
      now,
    });
  }, DB_TRANSACTION_OPTIONS);
}

async function reissueInvitationInTransaction(
  tx: Prisma.TransactionClient,
  params: {
    actor: User;
    invitationId: string;
    scopedFamilyId: string | null;
    requestId: string;
    now: Date;
  },
): Promise<IssuedInvitation> {
  const old = await tx.invitation.findUnique({
    where: { id: params.invitationId },
    select: {
      id: true,
      familyId: true,
      memberId: true,
      targetUserId: true,
      roles: true,
      status: true,
      expiresAt: true,
    },
  });
  if (!old) throw notFoundOrNoAccessError();
  if (params.scopedFamilyId !== null && old.familyId !== params.scopedFamilyId) {
    throw notFoundOrNoAccessError();
  }
  if (old.status === "accepted" || old.status === "declined") {
    throw stateConflictError("คำเชิญนี้ถูกตอบรับหรือปฏิเสธแล้ว ไม่สามารถออกใหม่ได้");
  }
  if (!old.targetUserId) {
    throw stateConflictError("คำเชิญนี้ไม่มีผู้รับที่ผูกบัญชีอยู่");
  }

  const roles = toInvitableRoles(old.roles);
  if (!roles) throw stateConflictError("คำเชิญเดิมมีบทบาทที่ไม่สามารถออกใหม่ได้");

  if (old.status !== "revoked") {
    const revoked = await tx.invitation.updateMany({
      where: { id: old.id, status: { in: ["pending", "expired"] } },
      data: { status: "revoked", revokedAt: params.now },
    });
    if (revoked.count !== 1) {
      throw stateConflictError("สถานะคำเชิญเปลี่ยนไปแล้ว กรุณาลองใหม่อีกครั้ง");
    }
    await writeAuditEvent(tx, {
      action: "invite_revoke",
      actorUserId: params.actor.id,
      actorRoleSummary: actorRoleSummary(params.actor),
      familyId: old.familyId,
      targetType: "invitation",
      targetId: old.id,
      outcome: "success",
      reason: "reissued",
      requestId: params.requestId,
      changeSummary: { status: "revoked", reissued: true },
    });
  }

  await assertTargetEligibleInTransaction(tx, old.familyId, old.targetUserId, params.now, old.id);
  await assertMemberLinkableInTransaction(tx, {
    familyId: old.familyId,
    memberId: old.memberId,
    targetUserId: old.targetUserId,
  });

  return createInvitationInTransaction(tx, {
    actor: params.actor,
    familyId: old.familyId,
    targetUserId: old.targetUserId,
    memberId: old.memberId,
    roles,
    requestId: params.requestId,
    now: params.now,
    reissuedFromInvitationId: old.id,
  });
}

export async function reissueAdminInvitation(params: {
  actor: User;
  invitationId: string;
  requestId: string;
  db: PrismaClient;
}): Promise<IssuedInvitation> {
  const { actor, invitationId, requestId, db } = params;
  assertSuperAdmin(actor);
  if (!isUuid(invitationId)) throw notFoundOrNoAccessError();
  const now = new Date();

  return db.$transaction(async (tx) => {
    return reissueInvitationInTransaction(tx, {
      actor,
      invitationId,
      scopedFamilyId: null,
      requestId,
      now,
    });
  }, DB_TRANSACTION_OPTIONS);
}

export async function reissueFamilyInvitation(params: {
  actor: User;
  familyId: string;
  invitationId: string;
  requestId: string;
  db: PrismaClient;
}): Promise<IssuedInvitation> {
  const { actor, familyId, invitationId, requestId, db } = params;
  await assertFamilyOwnerOrSuperAdmin(db, actor, familyId);
  if (!isUuid(invitationId)) throw notFoundOrNoAccessError();
  const now = new Date();

  return db.$transaction(async (tx) => {
    await reassertFamilyManager(tx, actor, familyId);
    return reissueInvitationInTransaction(tx, {
      actor,
      invitationId,
      scopedFamilyId: familyId,
      requestId,
      now,
    });
  }, DB_TRANSACTION_OPTIONS);
}
