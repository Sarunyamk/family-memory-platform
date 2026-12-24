import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { validatePassphrase } from "@/domain/auth/passphrase";
import { AUTH_POLICY } from "@/domain/constants/auth";
import { FAMILY_ROLE_LABELS_TH, type InvitableFamilyRole } from "@/domain/constants/family-roles";
import {
  invitationRolesSchema,
  type InspectInvitationInput,
  type RedeemInvitationInput,
} from "@/domain/schemas/invitation";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { getServerEnv } from "@/server/env";
import { invitationInvalidError, validationFailedError } from "@/server/http/api-errors";
import { getCurrentUserSession } from "./current-session";
import { getAuth } from "./config";
import { hashInvitationToken, verifyInvitationActivationCode } from "./invitation-secrets";
import type { AccountMode, InspectedInvitation, RedeemedInvitation } from "./invitation-types";

const invitationPublicInclude = {
  family: { select: { id: true, name: true } },
  member: { select: { id: true, nickname: true, deletedAt: true, familyId: true } },
  targetUser: {
    select: {
      id: true,
      username: true,
      status: true,
      accounts: {
        where: { providerId: "credential" },
        select: { id: true, password: true },
      },
    },
  },
} satisfies Prisma.InvitationInclude;

type PublicInvitation = Prisma.InvitationGetPayload<{
  include: typeof invitationPublicInclude;
}>;

function hasCredentialPassword(accounts: ReadonlyArray<{ password: string | null }>): boolean {
  return accounts.some((account) => Boolean(account.password));
}

function narrowInvitableRoles(roles: readonly string[]): InvitableFamilyRole[] | null {
  const parsed = invitationRolesSchema.safeParse(roles);
  return parsed.success ? parsed.data : null;
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

async function recordFailedActivationAttempt(
  db: PrismaClient,
  invitation: Pick<PublicInvitation, "id" | "familyId">,
  now: Date,
  requestId: string,
): Promise<void> {
  await db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<Array<{ attempts: number; status: string }>>`
      UPDATE "auth_invitation"
      SET "attempts" = "attempts" + 1,
          "status" = CASE
            WHEN "attempts" + 1 >= ${AUTH_POLICY.inviteMaxAttempts}
              THEN 'revoked'::"invitation_status"
            ELSE "status"
          END,
          "revokedAt" = CASE
            WHEN "attempts" + 1 >= ${AUTH_POLICY.inviteMaxAttempts}
              THEN CAST(${now} AS timestamptz)
            ELSE "revokedAt"
          END
      WHERE "id" = CAST(${invitation.id} AS uuid)
        AND "status" = 'pending'
        AND "expiresAt" > CAST(${now} AS timestamptz)
      RETURNING "attempts", "status"::text AS "status"
    `;
    const updated = rows[0];
    if (updated?.status === "revoked") {
      await writeAuditEvent(tx, {
        action: "invite_revoke",
        actorUserId: null,
        actorRoleSummary: "system",
        familyId: invitation.familyId,
        targetType: "invitation",
        targetId: invitation.id,
        outcome: "success",
        reason: "max_attempts_exceeded",
        requestId,
        changeSummary: { attempts: Number(updated.attempts), reason: "max_attempts_exceeded" },
      });
    }
  }, DB_TRANSACTION_OPTIONS);
}

async function expireInvitationIfNeeded(
  db: PrismaClient,
  invitation: PublicInvitation,
  now: Date,
): Promise<void> {
  if (invitation.status !== "pending") return;
  if (now.getTime() < invitation.expiresAt.getTime()) return;
  await db.invitation.updateMany({
    where: { id: invitation.id, status: "pending" },
    data: { status: "expired" },
  });
}

type VerifiedInvitation = {
  invitation: PublicInvitation;
  roles: InvitableFamilyRole[];
  accountMode: AccountMode;
  targetUserId: string;
  targetUsername: string;
};

/**
 * Resolves token+activation code for public flows. Failure reasons stay
 * indistinguishable; wrong activation codes increment the shared attempt
 * counter and revoke the invitation at the limit.
 */
async function loadVerifiedInvitation(params: {
  db: PrismaClient;
  token: string;
  activationCode: string;
  now: Date;
  requestId: string;
}): Promise<VerifiedInvitation> {
  const { db, token, activationCode, now, requestId } = params;
  const invitation = await db.invitation.findUnique({
    where: { tokenHash: hashInvitationToken(token) },
    include: invitationPublicInclude,
  });

  if (!invitation) throw invitationInvalidError();

  if (invitation.status === "pending" && now.getTime() >= invitation.expiresAt.getTime()) {
    await expireInvitationIfNeeded(db, invitation, now);
    throw invitationInvalidError();
  }
  if (invitation.status !== "pending") throw invitationInvalidError();

  const codeValid = verifyInvitationActivationCode(
    getServerEnv().BETTER_AUTH_SECRET,
    invitation.id,
    activationCode,
    invitation.activationCodeHash,
  );
  if (!codeValid) {
    await recordFailedActivationAttempt(db, invitation, now, requestId);
    throw invitationInvalidError();
  }

  const target = invitation.targetUser;
  if (!target || target.status !== "active" || !target.username) {
    throw invitationInvalidError();
  }

  const roles = narrowInvitableRoles(invitation.roles);
  if (!roles) throw invitationInvalidError();

  return {
    invitation,
    roles,
    accountMode: hasCredentialPassword(target.accounts) ? "existing" : "new",
    targetUserId: target.id,
    targetUsername: target.username,
  };
}

export async function inspectInvitation(params: {
  input: InspectInvitationInput;
  requestId: string;
  db: PrismaClient;
}): Promise<InspectedInvitation> {
  const { input, requestId, db } = params;
  const now = new Date();
  const verified = await loadVerifiedInvitation({
    db,
    token: input.token,
    activationCode: input.activationCode,
    now,
    requestId,
  });

  return {
    invitationId: verified.invitation.id,
    familyName: verified.invitation.family.name,
    memberNickname:
      verified.invitation.member &&
      !verified.invitation.member.deletedAt &&
      verified.invitation.member.familyId === verified.invitation.familyId
        ? verified.invitation.member.nickname
        : null,
    roleLabelsToGrant: verified.roles.map((role) => FAMILY_ROLE_LABELS_TH[role]),
    accountMode: verified.accountMode,
  };
}

async function declineInvitation(params: {
  db: PrismaClient;
  verified: VerifiedInvitation;
  request: Request;
  requestId: string;
  now: Date;
}): Promise<RedeemedInvitation> {
  const { db, verified, request, requestId, now } = params;
  const { invitation } = verified;

  if (verified.accountMode === "existing") {
    const current = await getCurrentUserSession(request, db);
    if (!current || current.user.id !== verified.targetUserId) {
      throw invitationInvalidError();
    }
  }

  await db.$transaction(async (tx) => {
    const updated = await tx.invitation.updateMany({
      where: {
        id: invitation.id,
        status: "pending",
        expiresAt: { gt: now },
      },
      data: { status: "declined", consumedAt: now },
    });
    if (updated.count !== 1) throw invitationInvalidError();

    await writeAuditEvent(tx, {
      action: "invite_revoke",
      actorUserId: verified.targetUserId,
      actorRoleSummary: "invite_recipient",
      familyId: invitation.familyId,
      targetType: "invitation",
      targetId: invitation.id,
      outcome: "success",
      reason: "declined_by_recipient",
      requestId,
      changeSummary: { status: "declined" },
    });
  }, DB_TRANSACTION_OPTIONS);

  return {
    invitationId: invitation.id,
    familyId: invitation.familyId,
    familyName: invitation.family.name,
    userId: verified.targetUserId,
    status: "declined",
    accountMode: verified.accountMode,
  };
}

type AcceptOutcome = {
  result: Extract<RedeemedInvitation, { status: "accepted" }>;
  sessionHeaders: Headers | null;
};

async function acceptInvitation(params: {
  db: PrismaClient;
  verified: VerifiedInvitation;
  input: RedeemInvitationInput;
  request: Request;
  requestId: string;
  now: Date;
}): Promise<AcceptOutcome> {
  const { db, verified, input, request, requestId, now } = params;
  const { invitation, roles, accountMode } = verified;

  let normalizedPassphrase: string | null = null;
  let passwordHash: string | null = null;

  if (accountMode === "existing") {
    if (input.newPassphrase !== undefined) {
      throw validationFailedError([{ field: "newPassphrase", code: "NOT_ALLOWED" }]);
    }
    const current = await getCurrentUserSession(request, db);
    if (!current || current.user.id !== verified.targetUserId) {
      throw invitationInvalidError();
    }
  } else {
    const passphraseResult = validatePassphrase(input.newPassphrase);
    if (!passphraseResult.ok) {
      throw validationFailedError([{ field: "newPassphrase", code: passphraseResult.code }]);
    }
    normalizedPassphrase = passphraseResult.normalized;
    passwordHash = await hashPassword(normalizedPassphrase);
  }

  let familyAuthorizationRevision: number;
  try {
    familyAuthorizationRevision = await db.$transaction(async (tx) => {
      const updated = await tx.invitation.updateMany({
        where: {
          id: invitation.id,
          status: "pending",
          expiresAt: { gt: now },
          attempts: { lt: AUTH_POLICY.inviteMaxAttempts },
        },
        data: { status: "accepted", consumedAt: now },
      });
      if (updated.count !== 1) throw invitationInvalidError();

      const inviter = await tx.user.findUnique({
        where: { id: invitation.createdByUserId },
        select: { id: true, status: true, platformRole: true },
      });
      if (!inviter || inviter.status !== "active") throw invitationInvalidError();
      if (inviter.platformRole !== "platform_super_admin") {
        const inviterMembership = await tx.membership.findUnique({
          where: {
            familyId_userId: { familyId: invitation.familyId, userId: inviter.id },
          },
          select: { roles: true },
        });
        if (!inviterMembership || !inviterMembership.roles.includes("family_owner")) {
          throw invitationInvalidError();
        }
      }

      const target = await tx.user.findUnique({
        where: { id: verified.targetUserId },
        select: {
          id: true,
          status: true,
          accounts: {
            where: { providerId: "credential" },
            select: { password: true },
          },
        },
      });
      if (!target || target.status !== "active") throw invitationInvalidError();

      const freshMode: AccountMode = hasCredentialPassword(target.accounts) ? "existing" : "new";
      if (freshMode !== accountMode) throw invitationInvalidError();

      const existingMembership = await tx.membership.findUnique({
        where: {
          familyId_userId: { familyId: invitation.familyId, userId: target.id },
        },
        select: { id: true },
      });
      if (existingMembership) throw invitationInvalidError();

      if (freshMode === "new") {
        if (!passwordHash) throw invitationInvalidError();
        await tx.account.create({
          data: {
            id: randomUUID(),
            accountId: target.id,
            providerId: "credential",
            userId: target.id,
            password: passwordHash,
          },
        });
      }

      await tx.membership.create({
        data: {
          familyId: invitation.familyId,
          userId: target.id,
          roles,
        },
      });

      if (invitation.memberId) {
        await acquireTransactionAdvisoryLock(tx, `member-custody:${invitation.memberId}`);
        const member = await tx.member.findFirst({
          where: { id: invitation.memberId, familyId: invitation.familyId },
        });
        if (!member || member.deletedAt) throw invitationInvalidError();
        if (member.ownerUserId && member.ownerUserId !== target.id) {
          throw invitationInvalidError();
        }
        if (!member.ownerUserId) {
          const otherOwned = await tx.member.findFirst({
            where: {
              familyId: invitation.familyId,
              ownerUserId: target.id,
              id: { not: member.id },
            },
            select: { id: true },
          });
          if (otherOwned) throw invitationInvalidError();
          const suspended = await tx.profileHelper.updateMany({
            where: { memberId: member.id, status: "active" },
            data: { status: "suspended", confirmedAt: null },
          });
          const boundMember = await tx.member.update({
            where: { id: member.id },
            data: {
              ownerUserId: target.id,
              custodianUserId: null,
              custodyRevision: { increment: 1 },
            },
            select: { custodyRevision: true },
          });
          await writeAuditEvent(tx, {
            action: "profile_access_change",
            actorUserId: target.id,
            actorRoleSummary: freshMode === "new" ? "new_user" : "existing_user",
            familyId: invitation.familyId,
            targetType: "member",
            targetId: member.id,
            outcome: "success",
            requestId,
            changeSummary: {
              action: "owner_bind",
              invitationId: invitation.id,
              previousCustodianUserId: member.custodianUserId,
              suspendedHelperCount: suspended.count,
              custodyRevisionBefore: member.custodyRevision,
              custodyRevisionAfter: boundMember.custodyRevision,
            },
          });
        }
      }

      const family = await tx.family.update({
        where: { id: invitation.familyId },
        data: { authorizationRevision: { increment: 1 } },
        select: { authorizationRevision: true },
      });

      await writeAuditEvent(tx, {
        action: "invite_redeem",
        actorUserId: target.id,
        actorRoleSummary: freshMode === "new" ? "new_user" : "existing_user",
        familyId: invitation.familyId,
        targetType: "invitation",
        targetId: invitation.id,
        outcome: "success",
        requestId,
        changeSummary: {
          accountMode: freshMode,
          roles,
          memberId: invitation.memberId,
          inviterUserId: invitation.createdByUserId,
          familyAuthorizationRevision: family.authorizationRevision,
        },
      });

      return family.authorizationRevision;
    }, DB_TRANSACTION_OPTIONS);
  } catch (error) {
    if (isUniqueConstraintError(error)) throw invitationInvalidError();
    throw error;
  }

  const result: AcceptOutcome["result"] = {
    invitationId: invitation.id,
    familyId: invitation.familyId,
    familyName: invitation.family.name,
    userId: verified.targetUserId,
    roles,
    status: "accepted",
    accountMode,
    familyAuthorizationRevision,
  };

  if (accountMode === "new") {
    if (!normalizedPassphrase) throw new Error("Normalized passphrase missing");
    const auth = getAuth();
    const signIn = await auth.api.signInUsername({
      body: {
        username: verified.targetUsername,
        password: normalizedPassphrase,
        rememberMe: false,
      },
      headers: request.headers,
      returnHeaders: true,
    });

    const sessionHeaders = new Headers();
    for (const cookie of signIn.headers.getSetCookie()) {
      sessionHeaders.append("set-cookie", cookie);
    }
    return { result, sessionHeaders };
  }

  return { result, sessionHeaders: null };
}

export async function redeemInvitation(params: {
  input: RedeemInvitationInput;
  request: Request;
  requestId: string;
  db: PrismaClient;
}): Promise<AcceptOutcome | { result: RedeemedInvitation; sessionHeaders: null }> {
  const { input, request, requestId, db } = params;
  const now = new Date();
  const verified = await loadVerifiedInvitation({
    db,
    token: input.token,
    activationCode: input.activationCode,
    now,
    requestId,
  });

  if (!input.accept) {
    return {
      result: await declineInvitation({ db, verified, request, requestId, now }),
      sessionHeaders: null,
    };
  }

  return acceptInvitation({ db, verified, input, request, requestId, now });
}
