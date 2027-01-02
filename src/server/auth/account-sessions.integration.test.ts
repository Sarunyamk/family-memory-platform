import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { listOwnAccountSessions, revokeOwnAccountSession } from "./account-sessions";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const PREFIX = `itest-account-sessions-${Date.now().toString(36)}`;

describe.runIf(runDbTests)("account sessions (integration)", () => {
  let prisma: PrismaClient;
  let userId = "";
  let otherUserId = "";
  let ownCurrentId = "";
  let ownOtherId = "";
  let ownExpiredId = "";
  let otherSessionId = "";

  beforeAll(async () => {
    prisma = getPrisma();
    const now = Date.now();
    const user = await prisma.user.create({
      data: {
        name: "Account Sessions Integration",
        email: `${PREFIX}@local.invalid`,
        username: `acs_${Date.now().toString(36)}`,
      },
    });
    const other = await prisma.user.create({
      data: {
        name: "Account Sessions Other",
        email: `${PREFIX}-other@local.invalid`,
        username: `acso_${Date.now().toString(36)}`,
      },
    });
    userId = user.id;
    otherUserId = other.id;

    const ownCurrent = await prisma.session.create({
      data: {
        userId,
        token: randomUUID(),
        createdAt: new Date(now - 60_000),
        expiresAt: new Date(now + 60 * 60 * 1000),
        policy: {
          create: {
            rememberDevice: false,
            absoluteExpiresAt: new Date(now + 60 * 60 * 1000),
            idleExpiresAt: new Date(now + 60 * 60 * 1000),
            lastActivityAt: new Date(now - 10_000),
          },
        },
      },
    });
    const ownOther = await prisma.session.create({
      data: {
        userId,
        token: randomUUID(),
        createdAt: new Date(now - 120_000),
        expiresAt: new Date(now + 30 * 24 * 60 * 60 * 1000),
        policy: {
          create: {
            rememberDevice: true,
            absoluteExpiresAt: new Date(now + 30 * 24 * 60 * 60 * 1000),
            idleExpiresAt: new Date(now + 14 * 24 * 60 * 60 * 1000),
            lastActivityAt: new Date(now - 5_000),
          },
        },
      },
    });
    const ownExpired = await prisma.session.create({
      data: {
        userId,
        token: randomUUID(),
        createdAt: new Date(now - 120_000),
        expiresAt: new Date(now - 1_000),
        policy: {
          create: {
            rememberDevice: false,
            absoluteExpiresAt: new Date(now - 1_000),
            idleExpiresAt: new Date(now - 1_000),
            lastActivityAt: new Date(now - 60_000),
          },
        },
      },
    });
    const otherSession = await prisma.session.create({
      data: {
        userId: otherUserId,
        token: randomUUID(),
        createdAt: new Date(now - 60_000),
        expiresAt: new Date(now + 60 * 60 * 1000),
      },
    });
    ownCurrentId = ownCurrent.id;
    ownOtherId = ownOther.id;
    ownExpiredId = ownExpired.id;
    otherSessionId = otherSession.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { startsWith: PREFIX } } });
    await prisma.$disconnect();
  });

  it("lists own active sessions with current flag and hides foreign/expired rows", async () => {
    const data = await listOwnAccountSessions({
      db: prisma,
      userId,
      currentSessionId: ownCurrentId,
    });
    expect(data.sessions.map((session) => session.id)).toEqual([ownCurrentId, ownOtherId]);
    expect(data.sessions[0]).toMatchObject({ current: true, rememberDevice: false });
    expect(data.sessions[1]).toMatchObject({ current: false, rememberDevice: true });
    expect(data.sessions[0]?.lastUsedAt).not.toBeNull();
    const serialized = JSON.stringify(data.sessions);
    expect(serialized).not.toContain(otherSessionId);
    expect(serialized).not.toContain(ownExpiredId);
    expect(serialized).not.toContain("token");
  });

  it("revokes only the caller's session and returns 404 for foreign or missing rows", async () => {
    await expect(
      revokeOwnAccountSession({
        db: prisma,
        userId,
        sessionId: otherSessionId,
        requestId: "revoke-foreign",
      }),
    ).rejects.toMatchObject({ status: 404, code: "NOT_FOUND_OR_NO_ACCESS" });
    expect(await prisma.session.count({ where: { id: otherSessionId } })).toBe(1);
    expect(
      await prisma.auditEvent.count({
        where: { action: "account_session_revoke", targetId: otherSessionId },
      }),
    ).toBe(0);

    await expect(
      revokeOwnAccountSession({
        db: prisma,
        userId,
        sessionId: ownOtherId,
        actorRoleSummary: "user",
        requestId: "revoke-own-other",
      }),
    ).resolves.toEqual({ sessionId: ownOtherId });
    expect(await prisma.session.count({ where: { id: ownOtherId } })).toBe(0);
    expect(await prisma.sessionPolicy.count({ where: { sessionId: ownOtherId } })).toBe(0);
    const auditRows = await prisma.auditEvent.findMany({
      where: { action: "account_session_revoke", targetId: ownOtherId },
    });
    expect(auditRows).toHaveLength(1);
    expect(auditRows[0]).toMatchObject({
      actorUserId: userId,
      actorRoleSummary: "user",
      targetType: "session",
      targetId: ownOtherId,
      outcome: "success",
      requestId: "revoke-own-other",
    });

    await expect(
      revokeOwnAccountSession({
        db: prisma,
        userId,
        sessionId: ownOtherId,
        requestId: "revoke-own-other-repeat",
      }),
    ).rejects.toMatchObject({ status: 404, code: "NOT_FOUND_OR_NO_ACCESS" });

    const remaining = await listOwnAccountSessions({
      db: prisma,
      userId,
      currentSessionId: ownCurrentId,
    });
    expect(remaining.sessions.map((session) => session.id)).toEqual([ownCurrentId]);
    expect(await prisma.user.findUnique({ where: { id: userId } })).toMatchObject({
      accountRevision: 1,
    });
  });
});
