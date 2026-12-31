import { randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient, User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import { ApiError } from "@/server/http/api-error";
import { issueAdminRecoveryLink, redeemRecovery } from "./recoveries";
import { hashRecoveryCode } from "./recovery-codes";
import { issueOwnRecoveryCodes, redeemUserRecoveryCode } from "./user-recovery-codes";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const SECRET = "integration-user-recovery-secret-0123456789-abcdef";
const PREFIX = `itest-user-recovery-codes-${Date.now().toString(36)}`;
const USER_PREFIX = `iurc${Date.now().toString(36).slice(-6)}`;
const OLD_PASSPHRASE = "OldUserCodesPass2026!";
const NEW_PASSPHRASE = "NewUserCodesPass2026!";
const NEW_PASSPHRASE_2 = "AnotherUserCodes2026!";

async function expectApiError(
  promise: Promise<unknown>,
  expected: { status: number; code: string },
): Promise<ApiError> {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject(expected);
  return error as ApiError;
}

describe.runIf(runDbTests)("user-held recovery codes (integration)", () => {
  let prisma: PrismaClient;
  const createdUserIds: string[] = [];
  const createdFamilyIds: string[] = [];
  let oldPasswordHash = "";

  async function createUser(
    suffix: string,
    options: {
      platformRole?: "platform_super_admin";
      status?: "active" | "inactive";
      withCredential?: boolean;
    } = {},
  ): Promise<User> {
    const user = await prisma.user.create({
      data: {
        name: `User Recovery ${suffix}`,
        email: `${PREFIX}-${suffix}@local.invalid`,
        username: `${USER_PREFIX}_${suffix}`,
        platformRole: options.platformRole ?? null,
        status: options.status ?? "active",
      },
    });
    createdUserIds.push(user.id);
    if (options.withCredential !== false) {
      await prisma.account.create({
        data: {
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password: oldPasswordHash,
        },
      });
    }
    return user;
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

  async function activeRecoveryRows(userId: string) {
    return prisma.recoveryCode.findMany({
      where: { userId, usedAt: null, revokedAt: null },
    });
  }

  beforeAll(async () => {
    prisma = getPrisma();
    process.env.BETTER_AUTH_SECRET = SECRET;
    process.env.NEXT_PUBLIC_APP_URL = BASE;
    resetServerEnvCacheForTests();
    oldPasswordHash = await hashPassword(OLD_PASSPHRASE);
  });

  afterAll(async () => {
    await prisma.recoveryToken.deleteMany({
      where: {
        OR: [{ createdByUserId: { in: createdUserIds } }, { userId: { in: createdUserIds } }],
      },
    });
    await prisma.recoveryCode.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.family.deleteMany({ where: { id: { in: createdFamilyIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
    resetServerEnvCacheForTests();
  });

  it("issues 10 hashed codes once, rotates the batch, and rejects ineligible accounts", async () => {
    const target = await createUser("issue");
    const requestId = randomUUID();
    const first = await issueOwnRecoveryCodes({ actor: target, requestId, db: prisma });
    expect(first.count).toBe(10);
    expect(first.recoveryCodes).toHaveLength(10);
    expect(new Set(first.recoveryCodes).size).toBe(10);
    expect(first.recoveryCodes.every((code) => /^[A-Za-z0-9_-]{22}$/.test(code))).toBe(true);

    const rows = await prisma.recoveryCode.findMany({ where: { userId: target.id } });
    expect(rows).toHaveLength(10);
    expect(new Set(rows.map((row) => row.batchId)).size).toBe(1);
    expect(rows.every((row) => row.revokedAt === null && row.usedAt === null)).toBe(true);
    for (const code of first.recoveryCodes) {
      expect(rows.some((row) => row.codeHash === hashRecoveryCode(code))).toBe(true);
    }
    expect(JSON.stringify(rows)).not.toContain(first.recoveryCodes[0]);
    const issueAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: "recovery_codes_issue", targetId: target.id, requestId },
    });
    expect(issueAudit.actorUserId).toBe(target.id);
    expect(issueAudit.changeSummary).toMatchObject({ count: 10, revokedPreviousCount: 0 });
    expect(JSON.stringify(issueAudit)).not.toContain(first.recoveryCodes[0]);

    const second = await issueOwnRecoveryCodes({
      actor: target,
      requestId: randomUUID(),
      db: prisma,
    });
    expect(second.recoveryCodes).not.toEqual(first.recoveryCodes);
    const oldRows = await prisma.recoveryCode.findMany({
      where: { userId: target.id, batchId: rows[0]?.batchId },
    });
    expect(oldRows.every((row) => row.revokedAt !== null)).toBe(true);
    expect(await activeRecoveryRows(target.id)).toHaveLength(10);

    const inactive = await createUser("inactive-actor", { status: "inactive" });
    await expectApiError(
      issueOwnRecoveryCodes({ actor: inactive, requestId: randomUUID(), db: prisma }),
      { status: 409, code: "STATE_CONFLICT" },
    );
    const noCredential = await createUser("no-cred", { withCredential: false });
    await expectApiError(
      issueOwnRecoveryCodes({ actor: noCredential, requestId: randomUUID(), db: prisma }),
      { status: 409, code: "STATE_CONFLICT" },
    );
  });

  it("redeems one code atomically, rotates codes, revokes sessions, and keeps linkage", async () => {
    const target = await createUser("redeem");
    const family = await prisma.family.create({
      data: { name: `${PREFIX} family redeem` },
    });
    createdFamilyIds.push(family.id);
    await prisma.membership.create({
      data: { familyId: family.id, userId: target.id, roles: ["family_viewer"] },
    });
    const member = await prisma.member.create({
      data: {
        familyId: family.id,
        nickname: "Recovery Member",
        birthYearUnknown: true,
        ownerUserId: target.id,
      },
    });
    await createSessions(target.id, 2);
    const issued = await issueOwnRecoveryCodes({
      actor: target,
      requestId: randomUUID(),
      db: prisma,
    });
    const oldCodes = issued.recoveryCodes;
    const requestId = randomUUID();
    const result = await redeemUserRecoveryCode({
      input: {
        username: target.username ?? "",
        code: oldCodes[0] ?? "",
        newPassphrase: NEW_PASSPHRASE,
      },
      requestId,
      db: prisma,
    });
    expect(result.recovered).toBe(true);
    expect(result.count).toBe(10);
    expect(result.recoveryCodes).toHaveLength(10);
    expect(result.recoveryCodes).not.toEqual(oldCodes);

    const oldRows = await prisma.recoveryCode.findMany({ where: { userId: target.id } });
    const oldBatchRows = oldRows.filter(
      (row) =>
        hashRecoveryCode(oldCodes[0] ?? "") === row.codeHash ||
        oldCodes.some((code) => hashRecoveryCode(code) === row.codeHash),
    );
    expect(oldBatchRows).toHaveLength(10);
    expect(oldBatchRows.every((row) => row.revokedAt !== null)).toBe(true);
    const activeRows = await activeRecoveryRows(target.id);
    expect(activeRows).toHaveLength(10);
    for (const code of result.recoveryCodes) {
      expect(activeRows.some((row) => row.codeHash === hashRecoveryCode(code))).toBe(true);
    }
    expect(JSON.stringify(activeRows)).not.toContain(result.recoveryCodes[0]);

    const account = await prisma.account.findFirstOrThrow({
      where: { userId: target.id, providerId: "credential" },
    });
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
      where: { familyId_userId: { familyId: family.id, userId: target.id } },
    });
    expect(membership.roles).toEqual(["family_viewer"]);
    const freshMember = await prisma.member.findUniqueOrThrow({ where: { id: member.id } });
    expect(freshMember.ownerUserId).toBe(target.id);

    const audit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: "recovery_codes_redeem", targetId: target.id, requestId },
    });
    expect(audit.actorUserId).toBe(target.id);
    expect(audit.actorRoleSummary).toBe("recovered_user");
    expect(audit.changeSummary).toMatchObject({
      sessionsRevoked: 2,
      revokedPreviousCount: 10,
    });
    expect(typeof (audit.changeSummary as { newBatchId?: unknown } | null)?.newBatchId).toBe(
      "string",
    );
    const auditText = JSON.stringify(audit);
    for (const secret of [oldCodes[0] ?? "", result.recoveryCodes[0] ?? "", NEW_PASSPHRASE]) {
      expect(auditText).not.toContain(secret);
    }

    // Consumed/old codes cannot be reused; a newly issued code rotates again.
    await expectApiError(
      redeemUserRecoveryCode({
        input: {
          username: target.username ?? "",
          code: oldCodes[1] ?? "",
          newPassphrase: NEW_PASSPHRASE_2,
        },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 400, code: "RECOVERY_INVALID" },
    );
    const secondRedeem = await redeemUserRecoveryCode({
      input: {
        username: target.username ?? "",
        code: result.recoveryCodes[0] ?? "",
        newPassphrase: NEW_PASSPHRASE_2,
      },
      requestId: randomUUID(),
      db: prisma,
    });
    expect(secondRedeem.recoveryCodes).not.toEqual(result.recoveryCodes);
  });

  it("rejects invalid codes, usernames, inactive accounts, and weak passphrases without consuming codes", async () => {
    const target = await createUser("reject");
    const issued = await issueOwnRecoveryCodes({
      actor: target,
      requestId: randomUUID(),
      db: prisma,
    });
    const code = issued.recoveryCodes[0] ?? "";

    const weakError = await expectApiError(
      redeemUserRecoveryCode({
        input: { username: target.username ?? "", code, newPassphrase: "short" },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 422, code: "VALIDATION_FAILED" },
    );
    expect(weakError.fieldErrors?.[0]?.field).toBe("newPassphrase");
    expect(await activeRecoveryRows(target.id)).toHaveLength(10);

    await expectApiError(
      redeemUserRecoveryCode({
        input: {
          username: target.username ?? "",
          code: "x".repeat(22),
          newPassphrase: NEW_PASSPHRASE,
        },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 400, code: "RECOVERY_INVALID" },
    );
    await expectApiError(
      redeemUserRecoveryCode({
        input: { username: `${USER_PREFIX}_missing`, code, newPassphrase: NEW_PASSPHRASE },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 400, code: "RECOVERY_INVALID" },
    );

    await prisma.user.update({ where: { id: target.id }, data: { status: "inactive" } });
    await expectApiError(
      redeemUserRecoveryCode({
        input: { username: target.username ?? "", code, newPassphrase: NEW_PASSPHRASE },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 400, code: "RECOVERY_INVALID" },
    );
    expect(await activeRecoveryRows(target.id)).toHaveLength(10);
    await prisma.user.update({ where: { id: target.id }, data: { status: "active" } });

    // Revoked batch after rotation cannot be used.
    const rotated = await issueOwnRecoveryCodes({
      actor: target,
      requestId: randomUUID(),
      db: prisma,
    });
    await expectApiError(
      redeemUserRecoveryCode({
        input: { username: target.username ?? "", code, newPassphrase: NEW_PASSPHRASE },
        requestId: randomUUID(),
        db: prisma,
      }),
      { status: 400, code: "RECOVERY_INVALID" },
    );
    await expect(
      redeemUserRecoveryCode({
        input: {
          username: target.username ?? "",
          code: rotated.recoveryCodes[0] ?? "",
          newPassphrase: NEW_PASSPHRASE,
        },
        requestId: randomUUID(),
        db: prisma,
      }),
    ).resolves.toMatchObject({ recovered: true });
  });

  it("allows exactly one of two concurrent redemptions of the same code", async () => {
    const target = await createUser("concurrent");
    await createSessions(target.id, 2);
    const issued = await issueOwnRecoveryCodes({
      actor: target,
      requestId: randomUUID(),
      db: prisma,
    });
    const code = issued.recoveryCodes[0] ?? "";
    const results = await Promise.allSettled([
      redeemUserRecoveryCode({
        input: { username: target.username ?? "", code, newPassphrase: NEW_PASSPHRASE },
        requestId: randomUUID(),
        db: prisma,
      }),
      redeemUserRecoveryCode({
        input: { username: target.username ?? "", code, newPassphrase: NEW_PASSPHRASE_2 },
        requestId: randomUUID(),
        db: prisma,
      }),
    ]);
    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
      status: 400,
      code: "RECOVERY_INVALID",
    });
    expect(await prisma.session.count({ where: { userId: target.id } })).toBe(0);
    expect(await activeRecoveryRows(target.id)).toHaveLength(10);
    expect(
      await prisma.auditEvent.count({
        where: { action: "recovery_codes_redeem", targetId: target.id },
      }),
    ).toBe(1);
  });

  it("revokes active user-held codes when an admin-issued recovery link is redeemed", async () => {
    const sa = await createUser("sa", { platformRole: "platform_super_admin" });
    const target = await createUser("admin-link");
    await createSessions(target.id, 2);
    const issuedCodes = await issueOwnRecoveryCodes({
      actor: target,
      requestId: randomUUID(),
      db: prisma,
    });
    expect(await activeRecoveryRows(target.id)).toHaveLength(10);

    const link = await issueAdminRecoveryLink({
      actor: sa,
      targetUserId: target.id,
      requestId: randomUUID(),
      db: prisma,
    });
    const requestId = randomUUID();
    await expect(
      redeemRecovery({
        input: {
          token: link.linkToken,
          code: link.activationCode,
          newPassphrase: NEW_PASSPHRASE,
        },
        requestId,
        db: prisma,
      }),
    ).resolves.toEqual({ recovered: true });

    const codeRows = await prisma.recoveryCode.findMany({ where: { userId: target.id } });
    expect(codeRows).toHaveLength(10);
    expect(codeRows.every((row) => row.revokedAt !== null)).toBe(true);
    expect(codeRows.every((row) => row.usedAt === null)).toBe(true);
    expect(await activeRecoveryRows(target.id)).toHaveLength(0);
    const audit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: "recovery_redeem", targetId: target.id, requestId },
    });
    expect(audit.changeSummary).toMatchObject({ revokedUserCodeCount: 10, sessionsRevoked: 2 });
    expect(JSON.stringify(audit)).not.toContain(issuedCodes.recoveryCodes[0] ?? "");
    const account = await prisma.account.findFirstOrThrow({
      where: { userId: target.id, providerId: "credential" },
    });
    await expect(
      verifyPassword({ hash: account.password ?? "", password: NEW_PASSPHRASE }),
    ).resolves.toBe(true);
  });
});
