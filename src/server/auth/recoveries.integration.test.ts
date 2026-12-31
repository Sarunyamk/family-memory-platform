import { randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient, User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import { ApiError } from "@/server/http/api-error";
import {
  issueAdminRecoveryLink,
  redeemRecovery,
  reissueAdminRecoveryLink,
  revokeAdminRecoveryLink,
} from "./recoveries";
import { hashRecoveryToken, verifyRecoveryActivationCode } from "./recovery-secrets";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const SECRET = "integration-recovery-secret-0123456789-abcdef";
const PREFIX = `itest-recovery-link-${Date.now().toString(36)}`;
const USER_PREFIX = `itrl${Date.now().toString(36).slice(-6)}`;
const OLD_PASSPHRASE = "OldRootsPass2026!";
const NEW_PASSPHRASE = "NewRootsPass2026!";

type AuthError = ApiError & { status: number; code: string };

async function expectApiError(
  promise: Promise<unknown>,
  expected: { status: number; code: string },
): Promise<AuthError> {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject(expected);
  return error as AuthError;
}

describe.runIf(runDbTests)("admin-issued recovery link + redeem (integration)", () => {
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  const createdFamilyIds: string[] = [];
  let sa: User;
  let oldPasswordHash = "";

  async function createUser(
    suffix: string,
    options: { platformRole?: "platform_super_admin"; status?: "active" | "inactive" } = {},
  ) {
    const user = await prisma.user.create({
      data: {
        name: `Recovery Test ${suffix}`,
        email: `${PREFIX}-${suffix}@local.invalid`,
        username: `${USER_PREFIX}_${suffix}`,
        platformRole: options.platformRole ?? null,
        status: options.status ?? "active",
      },
    });
    createdUserIds.push(user.id);
    return user;
  }

  async function createRecoverableTarget(suffix: string) {
    const target = await createUser(suffix);
    const passwordHash = oldPasswordHash;
    await prisma.account.create({
      data: {
        accountId: target.id,
        providerId: "credential",
        userId: target.id,
        password: passwordHash,
      },
    });
    return target;
  }

  async function createSessions(userId: string, count = 2): Promise<void> {
    const now = Date.now();
    for (let index = 0; index < count; index += 1) {
      await prisma.session.create({
        data: {
          userId,
          token: randomUUID(),
          expiresAt: new Date(now + 12 * 60 * 60 * 1000),
          policy: {
            create: {
              rememberDevice: false,
              absoluteExpiresAt: new Date(now + 12 * 60 * 60 * 1000),
              idleExpiresAt: new Date(now + 60 * 60 * 1000),
              lastActivityAt: new Date(now),
            },
          },
        },
      });
    }
  }

  async function createLinkage(
    target: User,
    suffix: string,
  ): Promise<{ familyId: string; memberId: string }> {
    const family = await prisma.family.create({
      data: { name: `${PREFIX} family ${suffix}` },
    });
    createdFamilyIds.push(family.id);
    await prisma.membership.create({
      data: { familyId: family.id, userId: target.id, roles: ["family_viewer"] },
    });
    const member = await prisma.member.create({
      data: {
        familyId: family.id,
        nickname: `Recovery Member ${suffix}`,
        birthYearUnknown: true,
        ownerUserId: target.id,
      },
    });
    return { familyId: family.id, memberId: member.id };
  }

  beforeAll(async () => {
    prisma = getPrisma();
    process.env.BETTER_AUTH_SECRET = SECRET;
    process.env.NEXT_PUBLIC_APP_URL = BASE;
    resetServerEnvCacheForTests();
    oldPasswordHash = await hashPassword(OLD_PASSPHRASE);
    sa = await createUser("sa", { platformRole: "platform_super_admin" });
  });

  afterAll(async () => {
    await prisma.recoveryToken.deleteMany({
      where: {
        OR: [{ createdByUserId: { in: createdUserIds } }, { userId: { in: createdUserIds } }],
      },
    });
    await prisma.family.deleteMany({ where: { id: { in: createdFamilyIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
    resetServerEnvCacheForTests();
  });

  it("issues hashed secrets once, replaces prior active links, and enforces SA + target guards", async () => {
    const target = await createRecoverableTarget("issue");
    const requestId = randomUUID();
    const issued = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId,
      db: prisma,
    });
    expect(issued.userId).toBe(target.id);
    expect(issued.username).toBe(target.username);
    expect(issued.linkToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(issued.activationCode).toMatch(/^\d{6}$/);
    const ttlMs = new Date(issued.expiresAt).getTime() - Date.now();
    expect(ttlMs).toBeGreaterThan(23 * 60 * 60 * 1000);
    expect(ttlMs).toBeLessThanOrEqual(24 * 60 * 60 * 1000);

    const row = await prisma.recoveryToken.findUniqueOrThrow({ where: { id: issued.recoveryId } });
    expect(row.tokenHash).toBe(hashRecoveryToken(issued.linkToken));
    expect(row.codeHash).not.toContain(issued.activationCode);
    expect(row.attempts).toBe(0);
    expect(row.consumedAt).toBeNull();
    expect(row.revokedAt).toBeNull();
    expect(verifyRecoveryActivationCode(SECRET, row.id, issued.activationCode, row.codeHash)).toBe(
      true,
    );
    expect(JSON.stringify(row)).not.toContain(issued.linkToken);
    expect(JSON.stringify(row)).not.toContain(issued.activationCode);

    const issueAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: "recovery_issue", targetId: issued.recoveryId, requestId },
    });
    expect(issueAudit.actorUserId).toBe(sa.id);
    expect(JSON.stringify(issueAudit)).not.toContain(issued.linkToken);
    expect(JSON.stringify(issueAudit)).not.toContain(issued.activationCode);

    const secondRequestId = randomUUID();
    const second = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId: secondRequestId,
      db: prisma,
    });
    const oldRow = await prisma.recoveryToken.findUniqueOrThrow({
      where: { id: issued.recoveryId },
    });
    expect(oldRow.revokedAt).not.toBeNull();
    const newRow = await prisma.recoveryToken.findUniqueOrThrow({
      where: { id: second.recoveryId },
    });
    expect(newRow.revokedAt).toBeNull();
    const activeRows = await prisma.recoveryToken.findMany({
      where: { userId: target.id, consumedAt: null, revokedAt: null },
    });
    expect(activeRows.map((item) => item.id)).toEqual([second.recoveryId]);
    const replaceAudit = await prisma.auditEvent.findFirstOrThrow({
      where: {
        action: "recovery_revoke",
        targetId: issued.recoveryId,
        requestId: secondRequestId,
      },
    });
    expect(replaceAudit.reason).toBe("replaced");
    const secondAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: "recovery_issue", targetId: second.recoveryId, requestId: secondRequestId },
    });
    expect(secondAudit.changeSummary).toMatchObject({
      replacedRecoveryIds: [issued.recoveryId],
    });

    const nonSa = await createUser("non-sa");
    await expectApiError(
      issueAdminRecoveryLink({
        actor: nonSa,
        targetUserId: target.id,
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 403, code: "ACTION_FORBIDDEN" },
    );
    const inactive = await createRecoverableTarget("inactive");
    await prisma.user.update({ where: { id: inactive.id }, data: { status: "inactive" } });
    await expectApiError(
      issueAdminRecoveryLink({
        actor: sa,
        targetUserId: inactive.id,
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 409, code: "STATE_CONFLICT" },
    );
    const noCredential = await createUser("no-cred");
    await expectApiError(
      issueAdminRecoveryLink({
        actor: sa,
        targetUserId: noCredential.id,
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 409, code: "STATE_CONFLICT" },
    );
    await expectApiError(
      issueAdminRecoveryLink({
        actor: sa,
        targetUserId: randomUUID(),
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 404, code: "NOT_FOUND_OR_NO_ACCESS" },
    );
    await expectApiError(
      issueAdminRecoveryLink({
        actor: sa,
        targetUserId: "not-a-uuid",
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 404, code: "NOT_FOUND_OR_NO_ACCESS" },
    );
  });

  it("revokes idempotently and reissues pending, expired, and revoked links but not used ones", async () => {
    const target = await createRecoverableTarget("revoke");
    const issued = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId: randomUUID(),
      db: prisma,
    });
    const revokeRequestId = randomUUID();
    await revokeAdminRecoveryLink({
      actor: sa,
      recoveryId: issued.recoveryId,
      requestId: revokeRequestId,
      db: prisma,
    });
    const revoked = await prisma.recoveryToken.findUniqueOrThrow({
      where: { id: issued.recoveryId },
    });
    expect(revoked.revokedAt).not.toBeNull();
    const revokeAuditCount = async (id: string) =>
      prisma.auditEvent.count({
        where: { action: "recovery_revoke", targetId: id, reason: "revoked_by_admin" },
      });
    expect(await revokeAuditCount(issued.recoveryId)).toBe(1);
    await revokeAdminRecoveryLink({
      actor: sa,
      recoveryId: issued.recoveryId,
      requestId: randomUUID(),
      db: prisma,
    });
    expect(await revokeAuditCount(issued.recoveryId)).toBe(1);

    const reissued = await reissueAdminRecoveryLink({
      actor: sa,
      recoveryId: issued.recoveryId,
      requestId: randomUUID(),
      db: prisma,
    });
    expect(reissued.recoveryId).not.toBe(issued.recoveryId);
    expect(reissued.linkToken).not.toBe(issued.linkToken);
    const reissueAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: "recovery_issue", targetId: reissued.recoveryId },
    });
    expect(reissueAudit.changeSummary).toMatchObject({
      reissuedFromRecoveryId: issued.recoveryId,
    });

    const pending = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId: randomUUID(),
      db: prisma,
    });
    const pendingReissueRequestId = randomUUID();
    const pendingReissue = await reissueAdminRecoveryLink({
      actor: sa,
      recoveryId: pending.recoveryId,
      requestId: pendingReissueRequestId,
      db: prisma,
    });
    const oldPending = await prisma.recoveryToken.findUniqueOrThrow({
      where: { id: pending.recoveryId },
    });
    expect(oldPending.revokedAt).not.toBeNull();
    const pendingReissueAudit = await prisma.auditEvent.findFirstOrThrow({
      where: {
        action: "recovery_revoke",
        targetId: pending.recoveryId,
        requestId: pendingReissueRequestId,
      },
    });
    expect(pendingReissueAudit.reason).toBe("reissued");

    await prisma.recoveryToken.update({
      where: { id: pendingReissue.recoveryId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await expectApiError(
      revokeAdminRecoveryLink({
        actor: sa,
        recoveryId: pendingReissue.recoveryId,
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 409, code: "STATE_CONFLICT" },
    );
    const expiredReissue = await reissueAdminRecoveryLink({
      actor: sa,
      recoveryId: pendingReissue.recoveryId,
      requestId: randomUUID(),
      db: prisma,
    });
    expect(expiredReissue.recoveryId).not.toBe(pendingReissue.recoveryId);

    const usedToken = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId: randomUUID(),
      db: prisma,
    });
    await prisma.recoveryToken.update({
      where: { id: usedToken.recoveryId },
      data: { consumedAt: new Date() },
    });
    await expectApiError(
      revokeAdminRecoveryLink({
        actor: sa,
        recoveryId: usedToken.recoveryId,
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 409, code: "STATE_CONFLICT" },
    );
    await expectApiError(
      reissueAdminRecoveryLink({
        actor: sa,
        recoveryId: usedToken.recoveryId,
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 409, code: "STATE_CONFLICT" },
    );
    await expectApiError(
      revokeAdminRecoveryLink({
        actor: sa,
        recoveryId: randomUUID(),
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 404, code: "NOT_FOUND_OR_NO_ACCESS" },
    );
  });

  it("redeems atomically: updates password hash, revokes all sessions, keeps linkage, audits without secrets", async () => {
    const target = await createRecoverableTarget("redeem");
    const linkage = await createLinkage(target, "redeem");
    await createSessions(target.id, 2);
    const issued = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId: randomUUID(),
      db: prisma,
    });
    const requestId = randomUUID();
    await expect(
      redeemRecovery({
        input: {
          token: issued.linkToken,
          code: issued.activationCode,
          newPassphrase: NEW_PASSPHRASE,
        },
        requestId,
        db: prisma,
      }),
    ).resolves.toEqual({ recovered: true });

    const tokenRow = await prisma.recoveryToken.findUniqueOrThrow({
      where: { id: issued.recoveryId },
    });
    expect(tokenRow.consumedAt).not.toBeNull();
    const account = await prisma.account.findFirstOrThrow({
      where: { userId: target.id, providerId: "credential" },
    });
    expect(account.password).not.toBe(oldPasswordHash);
    await expect(
      verifyPassword({ hash: account.password ?? "", password: NEW_PASSPHRASE }),
    ).resolves.toBe(true);
    await expect(
      verifyPassword({ hash: account.password ?? "", password: OLD_PASSPHRASE }),
    ).resolves.toBe(false);
    expect(await prisma.session.count({ where: { userId: target.id } })).toBe(0);
    expect(await prisma.sessionPolicy.count({ where: { session: { userId: target.id } } })).toBe(0);

    const freshUser = await prisma.user.findUniqueOrThrow({ where: { id: target.id } });
    expect(freshUser.status).toBe("active");
    expect(freshUser.accountRevision).toBe(target.accountRevision);
    const membership = await prisma.membership.findUniqueOrThrow({
      where: { familyId_userId: { familyId: linkage.familyId, userId: target.id } },
    });
    expect(membership.roles).toEqual(["family_viewer"]);
    const member = await prisma.member.findUniqueOrThrow({ where: { id: linkage.memberId } });
    expect(member.ownerUserId).toBe(target.id);

    const audit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: "recovery_redeem", targetId: target.id, requestId },
    });
    expect(audit.actorUserId).toBe(target.id);
    expect(audit.actorRoleSummary).toBe("recovered_user");
    expect(audit.changeSummary).toMatchObject({
      recoveryId: issued.recoveryId,
      sessionsRevoked: 2,
    });
    const auditText = JSON.stringify(audit);
    expect(auditText).not.toContain(issued.linkToken);
    expect(auditText).not.toContain(issued.activationCode);
    expect(auditText).not.toContain(NEW_PASSPHRASE);
    expect(auditText).not.toContain(OLD_PASSPHRASE);
  });

  it("rejects invalid, expired, used, inactive, and weak-passphrase redemptions without partial updates", async () => {
    const target = await createRecoverableTarget("reject");
    await createSessions(target.id, 1);
    const issued = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId: randomUUID(),
      db: prisma,
    });
    const input = {
      token: issued.linkToken,
      code: issued.activationCode,
      newPassphrase: NEW_PASSPHRASE,
    };

    // Weak passphrase -> 422 and token stays usable.
    const weakError = await expectApiError(
      redeemRecovery({
        input: { ...input, newPassphrase: "short" },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 422, code: "VALIDATION_FAILED" },
    );
    expect(weakError.fieldErrors?.[0]?.field).toBe("newPassphrase");
    const afterWeak = await prisma.recoveryToken.findUniqueOrThrow({
      where: { id: issued.recoveryId },
    });
    expect(afterWeak.consumedAt).toBeNull();
    expect(afterWeak.attempts).toBe(0);

    // Five wrong codes revoke the token and audit without secrets.
    const wrongCode = issued.activationCode === "000000" ? "111111" : "000000";
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await expectApiError(
        redeemRecovery({
          input: { ...input, code: wrongCode },
          requestId: randomUUID(),
          db: prisma,
        }),
        { status: 400, code: "RECOVERY_INVALID" },
      );
      const row = await prisma.recoveryToken.findUniqueOrThrow({
        where: { id: issued.recoveryId },
      });
      expect(row.attempts).toBe(attempt);
      expect(row.revokedAt).toBeNull();
    }
    const fifthRequestId = randomUUID();
    await expectApiError(
      redeemRecovery({
        input: { ...input, code: wrongCode },
        requestId: fifthRequestId,
        db: prisma,
      }),
      { status: 400, code: "RECOVERY_INVALID" },
    );
    const afterFifth = await prisma.recoveryToken.findUniqueOrThrow({
      where: { id: issued.recoveryId },
    });
    expect(afterFifth.attempts).toBe(5);
    expect(afterFifth.revokedAt).not.toBeNull();
    const revokeAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: "recovery_revoke", targetId: issued.recoveryId, requestId: fifthRequestId },
    });
    expect(revokeAudit.reason).toBe("max_attempts_exceeded");
    expect(JSON.stringify(revokeAudit)).not.toContain(wrongCode);
    await expectApiError(redeemRecovery({ input, requestId: randomUUID(), db: prisma }), {
      status: 400,
      code: "RECOVERY_INVALID",
    });

    // Expired token.
    const expiring = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId: randomUUID(),
      db: prisma,
    });
    await prisma.recoveryToken.update({
      where: { id: expiring.recoveryId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await expectApiError(
      redeemRecovery({
        input: {
          token: expiring.linkToken,
          code: expiring.activationCode,
          newPassphrase: NEW_PASSPHRASE,
        },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 400, code: "RECOVERY_INVALID" },
    );

    // Unknown token.
    await expectApiError(
      redeemRecovery({
        input: { token: "x".repeat(43), code: "123456", newPassphrase: NEW_PASSPHRASE },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 400, code: "RECOVERY_INVALID" },
    );

    // Inactive target after issue: generic failure, token not consumed.
    const active = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId: randomUUID(),
      db: prisma,
    });
    await prisma.user.update({ where: { id: target.id }, data: { status: "inactive" } });
    await expectApiError(
      redeemRecovery({
        input: {
          token: active.linkToken,
          code: active.activationCode,
          newPassphrase: NEW_PASSPHRASE,
        },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 400, code: "RECOVERY_INVALID" },
    );
    const activeRow = await prisma.recoveryToken.findUniqueOrThrow({
      where: { id: active.recoveryId },
    });
    expect(activeRow.consumedAt).toBeNull();
    expect(await prisma.session.count({ where: { userId: target.id } })).toBe(1);
    await prisma.user.update({ where: { id: target.id }, data: { status: "active" } });

    // Successful redeem, then the same token cannot be reused.
    await expect(
      redeemRecovery({
        input: {
          token: active.linkToken,
          code: active.activationCode,
          newPassphrase: NEW_PASSPHRASE,
        },
        requestId: randomUUID(),
        db: prisma,
      }),
    ).resolves.toEqual({ recovered: true });
    await expectApiError(
      redeemRecovery({
        input: {
          token: active.linkToken,
          code: active.activationCode,
          newPassphrase: NEW_PASSPHRASE,
        },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 400, code: "RECOVERY_INVALID" },
    );
  });

  it("allows exactly one of two concurrent redemptions to succeed", async () => {
    const target = await createRecoverableTarget("concurrent");
    await createSessions(target.id, 2);
    const issued = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId: randomUUID(),
      db: prisma,
    });
    const input = {
      token: issued.linkToken,
      code: issued.activationCode,
      newPassphrase: NEW_PASSPHRASE,
    };
    const results = await Promise.allSettled([
      redeemRecovery({ input, requestId: randomUUID(), db: prisma }),
      redeemRecovery({ input, requestId: randomUUID(), db: prisma }),
    ]);
    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    const rejection = rejected[0] as PromiseRejectedResult;
    expect(rejection.reason).toBeInstanceOf(ApiError);
    expect(rejection.reason).toMatchObject({ status: 400, code: "RECOVERY_INVALID" });
    expect(await prisma.session.count({ where: { userId: target.id } })).toBe(0);
    const auditCount = await prisma.auditEvent.count({
      where: { action: "recovery_redeem", targetId: target.id },
    });
    expect(auditCount).toBe(1);
    const tokenRow = await prisma.recoveryToken.findUniqueOrThrow({
      where: { id: issued.recoveryId },
    });
    expect(tokenRow.consumedAt).not.toBeNull();
  });
});
