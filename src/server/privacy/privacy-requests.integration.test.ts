import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient, User } from "@/generated/prisma/client";
import { PRIVACY_REQUEST_AUDIT_ACTIONS } from "@/domain/constants/privacy";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import {
  createOwnPrivacyRequest,
  getOwnPrivacyRequest,
  listOwnPrivacyRequests,
  withdrawOwnPrivacyRequest,
} from "./privacy-requests";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const PREFIX = `itpriv_${Date.now().toString(36).slice(-6)}`;
const NOW = new Date("2027-01-01T00:00:00.000Z");

describe.runIf(runDbTests)("privacy requests service (integration)", () => {
  let prisma: PrismaClient;
  let userA: User;
  let userB: User;

  async function cleanup(): Promise<void> {
    const users = await prisma.user.findMany({
      where: { username: { startsWith: PREFIX } },
      select: { id: true },
    });
    const ids = users.map((user) => user.id);
    if (ids.length > 0) {
      await prisma.privacyRequest.deleteMany({
        where: { requesterUserId: { in: ids } },
      });
      await prisma.idempotencyRecord.deleteMany({
        where: { actorScope: { in: ids.map((id) => `user:${id}`) } },
      });
      await prisma.user.deleteMany({ where: { id: { in: ids } } });
    }
  }

  async function createUser(suffix: string): Promise<User> {
    const username = `${PREFIX}_${suffix}`;
    return prisma.user.create({
      data: {
        id: randomUUID(),
        name: username,
        email: `${username}@local.invalid`,
        emailVerified: false,
        username,
        displayUsername: username,
        status: "active",
        accountRevision: 1,
      },
    });
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "integration-test-secret-0123456789-abcdef";
    resetServerEnvCacheForTests();
    prisma = getPrisma();
    await cleanup();
    userA = await createUser("a");
    userB = await createUser("b");
  }, 120_000);

  afterAll(async () => {
    await cleanup();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 120_000);

  it("creates, deduplicates open requests, isolates ownership, and withdraws with revision/state guards + audit", async () => {
    const created = await createOwnPrivacyRequest({
      db: prisma,
      actor: userA,
      requestId: "req-create-1",
      now: NOW,
      input: {
        type: "access_export",
        targetRefs: [{ resourceType: "memory", resourceId: "m1" }],
        summary: "  ขอตรวจสอบข้อมูล  ",
      },
    });
    expect(created).toMatchObject({
      type: "access_export",
      requesterKind: "user",
      requesterUserId: userA.id,
      submittedByUserId: userA.id,
      channel: "in_app_user",
      targetRefs: [{ resourceType: "memory", resourceId: "m1" }],
      summary: "ขอตรวจสอบข้อมูล",
      state: "received",
      requestRevision: 1,
      slaTargetAt: "2027-01-08T00:00:00.000Z",
    });
    expect(created).not.toHaveProperty("assignedRole");
    expect(
      await prisma.auditEvent.count({
        where: {
          action: PRIVACY_REQUEST_AUDIT_ACTIONS.created,
          targetId: created.requestId,
          requestId: "req-create-1",
        },
      }),
    ).toBe(1);

    expect(
      (await listOwnPrivacyRequests({ db: prisma, actor: userA })).map((item) => item.requestId),
    ).toEqual([created.requestId]);
    expect(await listOwnPrivacyRequests({ db: prisma, actor: userB })).toEqual([]);
    await expect(
      getOwnPrivacyRequest({ db: prisma, actor: userA, requestId: created.requestId }),
    ).resolves.toMatchObject({ requestId: created.requestId });
    await expect(
      getOwnPrivacyRequest({ db: prisma, actor: userB, requestId: created.requestId }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      getOwnPrivacyRequest({ db: prisma, actor: userA, requestId: "not-a-uuid" }),
    ).rejects.toMatchObject({ status: 404 });

    await expect(
      createOwnPrivacyRequest({
        db: prisma,
        actor: userA,
        requestId: "req-create-duplicate",
        input: {
          type: "access_export",
          targetRefs: [{ resourceType: "memory", resourceId: "m1" }],
        },
      }),
    ).rejects.toMatchObject({ status: 409, code: "PRIVACY_REQUEST_OPEN" });

    const distinctTarget = await createOwnPrivacyRequest({
      db: prisma,
      actor: userA,
      requestId: "req-create-2",
      input: {
        type: "access_export",
        targetRefs: [{ resourceType: "memory", resourceId: "m2" }],
      },
    });
    expect(distinctTarget.requestId).not.toBe(created.requestId);

    await expect(
      withdrawOwnPrivacyRequest({
        db: prisma,
        actor: userB,
        requestId: created.requestId,
        input: { expectedRequestRevision: 1 },
        auditRequestId: "req-withdraw-other",
      }),
    ).rejects.toMatchObject({ status: 404 });

    await expect(
      withdrawOwnPrivacyRequest({
        db: prisma,
        actor: userA,
        requestId: created.requestId,
        input: { expectedRequestRevision: 9 },
        auditRequestId: "req-withdraw-stale",
      }),
    ).rejects.toMatchObject({ status: 409, code: "REVISION_CONFLICT" });

    const withdrawn = await withdrawOwnPrivacyRequest({
      db: prisma,
      actor: userA,
      requestId: created.requestId,
      input: { expectedRequestRevision: 1 },
      auditRequestId: "req-withdraw-1",
      now: new Date(NOW.getTime() + 60_000),
    });
    expect(withdrawn).toMatchObject({ state: "withdrawn", requestRevision: 2 });
    const dbRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: created.requestId },
    });
    expect(dbRow.openKey).toBeNull();
    expect(
      await prisma.auditEvent.count({
        where: {
          action: PRIVACY_REQUEST_AUDIT_ACTIONS.transition,
          targetId: created.requestId,
          requestId: "req-withdraw-1",
        },
      }),
    ).toBe(1);
    await expect(
      withdrawOwnPrivacyRequest({
        db: prisma,
        actor: userA,
        requestId: created.requestId,
        input: { expectedRequestRevision: 2 },
        auditRequestId: "req-withdraw-closed",
      }),
    ).rejects.toMatchObject({ status: 409, code: "STATE_CONFLICT" });

    const reopened = await createOwnPrivacyRequest({
      db: prisma,
      actor: userA,
      requestId: "req-create-reopened",
      input: {
        type: "access_export",
        targetRefs: [{ resourceType: "memory", resourceId: "m1" }],
      },
    });
    expect(reopened.requestId).not.toBe(created.requestId);
    expect(reopened.state).toBe("received");
  });
});
