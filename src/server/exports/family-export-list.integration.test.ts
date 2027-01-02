import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Family, PrismaClient, User } from "@/generated/prisma/client";
import { EXPORT_AUDIT_ACTIONS } from "@/domain/constants/exports";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import { listFamilyExports } from "./family-exports";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const PREFIX = `itfel_${Date.now().toString(36).slice(-6)}`;
const NOW = new Date("2027-01-02T00:00:00.000Z");
const HOUR = 60 * 60 * 1000;

describe.runIf(runDbTests)("family export list service (integration)", () => {
  let prisma: PrismaClient;
  let owner: User;
  let otherOwner: User;
  let editor: User;
  let outsider: User;
  let superAdmin: User;
  let familyA: Family;
  let familyB: Family;
  let overdueJobId: string;
  let readyJobA1Id: string;
  let failedJobA2Id: string;
  let expiredJobA3Id: string;
  let otherActorJobId: string;
  let userKindJobId: string;

  async function cleanup(): Promise<void> {
    const users = await prisma.user.findMany({
      where: { username: { startsWith: PREFIX } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);
    const families = await prisma.family.findMany({
      where: { name: { startsWith: PREFIX } },
      select: { id: true },
    });
    const familyIds = families.map((item) => item.id);
    await prisma.exportJob.deleteMany({
      where: {
        OR: [{ actorUserId: { in: userIds } }, { familyId: { in: familyIds } }],
      },
    });
    await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }

  async function createAccount(suffix: string, isSuperAdmin = false): Promise<User> {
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
        platformRole: isSuperAdmin ? "platform_super_admin" : null,
        accountRevision: 1,
      },
    });
  }

  async function addMembership(
    userId: string,
    familyId: string,
    roles: Array<"family_owner" | "family_editor" | "family_viewer">,
  ): Promise<void> {
    await prisma.membership.create({
      data: { id: randomUUID(), familyId, userId, roles },
    });
  }

  async function seedJob(input: {
    id?: string;
    actorUserId: string;
    familyId: string | null;
    kind: "user" | "family";
    status: "pending" | "processing" | "ready" | "failed" | "expired";
    createdAt: Date;
    expiresAt: Date;
    artifactKey?: string | null;
    artifactBytes?: bigint | null;
  }): Promise<string> {
    const id = input.id ?? randomUUID();
    await prisma.exportJob.create({
      data: {
        id,
        actorUserId: input.actorUserId,
        familyId: input.familyId,
        kind: input.kind,
        format: "zip",
        status: input.status,
        createdAt: input.createdAt,
        updatedAt: input.createdAt,
        expiresAt: input.expiresAt,
        artifactKey: input.artifactKey ?? null,
        artifactBytes: input.artifactBytes ?? null,
      },
    });
    return id;
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "integration-test-secret-0123456789-abcdef";
    resetServerEnvCacheForTests();
    prisma = getPrisma();
    await cleanup();

    owner = await createAccount("owner");
    otherOwner = await createAccount("other");
    editor = await createAccount("editor");
    outsider = await createAccount("outsider");
    superAdmin = await createAccount("sa", true);
    familyA = await prisma.family.create({
      data: { id: randomUUID(), name: `${PREFIX} family A` },
    });
    familyB = await prisma.family.create({
      data: { id: randomUUID(), name: `${PREFIX} family B` },
    });
    await addMembership(owner.id, familyA.id, ["family_owner"]);
    await addMembership(owner.id, familyB.id, ["family_owner"]);
    await addMembership(otherOwner.id, familyA.id, ["family_owner"]);
    await addMembership(editor.id, familyA.id, ["family_editor"]);

    overdueJobId = await seedJob({
      actorUserId: owner.id,
      familyId: familyA.id,
      kind: "family",
      status: "ready",
      createdAt: new Date(NOW.getTime() - 4 * HOUR),
      expiresAt: new Date(NOW.getTime() - HOUR),
      artifactKey: `exports/family/${familyA.id}/${randomUUID()}/export.zip`,
      artifactBytes: 1024n,
    });
    readyJobA1Id = await seedJob({
      actorUserId: owner.id,
      familyId: familyA.id,
      kind: "family",
      status: "expired",
      createdAt: new Date(NOW.getTime() - 3 * HOUR),
      expiresAt: new Date(NOW.getTime() - 2 * HOUR),
      artifactKey: `exports/family/${familyA.id}/${randomUUID()}/export.zip`,
      artifactBytes: 2048n,
    });
    failedJobA2Id = await seedJob({
      actorUserId: owner.id,
      familyId: familyA.id,
      kind: "family",
      status: "failed",
      createdAt: new Date(NOW.getTime() - 2 * HOUR),
      expiresAt: new Date(NOW.getTime() + 24 * HOUR),
    });
    expiredJobA3Id = await seedJob({
      actorUserId: owner.id,
      familyId: familyA.id,
      kind: "family",
      status: "expired",
      createdAt: new Date(NOW.getTime() - HOUR),
      expiresAt: new Date(NOW.getTime() - HOUR),
    });
    otherActorJobId = await seedJob({
      actorUserId: otherOwner.id,
      familyId: familyA.id,
      kind: "family",
      status: "ready",
      createdAt: new Date(NOW.getTime() - 30 * 60 * 1000),
      expiresAt: new Date(NOW.getTime() + 24 * HOUR),
    });
    await seedJob({
      actorUserId: owner.id,
      familyId: familyB.id,
      kind: "family",
      status: "expired",
      createdAt: new Date(NOW.getTime() - 45 * 60 * 1000),
      expiresAt: new Date(NOW.getTime() - 45 * 60 * 1000),
    });
    userKindJobId = await seedJob({
      actorUserId: owner.id,
      familyId: null,
      kind: "user",
      status: "expired",
      createdAt: new Date(NOW.getTime() - 20 * 60 * 1000),
      expiresAt: new Date(NOW.getTime() - 20 * 60 * 1000),
    });
  });

  afterAll(async () => {
    await cleanup();
  });

  it("lists only the actor's family export jobs newest first with cursor pagination and lazy expiry", async () => {
    const page1 = await listFamilyExports({
      db: prisma,
      actor: owner,
      familyId: familyA.id,
      query: { limit: 2 },
      requestId: "family-list-page1",
      now: NOW,
    });
    expect(page1.exports).toHaveLength(2);
    expect(page1.exports.map((item) => item.exportId)).toEqual([expiredJobA3Id, failedJobA2Id]);
    expect(page1.pageInfo.hasMore).toBe(true);
    expect(page1.pageInfo.nextCursor).toBeTruthy();

    const page2 = await listFamilyExports({
      db: prisma,
      actor: owner,
      familyId: familyA.id,
      query: { limit: 2, cursor: page1.pageInfo.nextCursor ?? undefined },
      requestId: "family-list-page2",
      now: NOW,
    });
    expect(page2.exports).toHaveLength(2);
    expect(page2.exports.map((item) => item.exportId)).toEqual([readyJobA1Id, overdueJobId]);
    expect(page2.exports.find((item) => item.exportId === overdueJobId)?.status).toBe("expired");
    expect(page2.pageInfo.hasMore).toBe(false);
    expect(page2.pageInfo.nextCursor).toBeNull();

    const listedIds = new Set([...page1.exports, ...page2.exports].map((item) => item.exportId));
    expect(listedIds.has(otherActorJobId)).toBe(false);
    expect(listedIds.has(userKindJobId)).toBe(false);
    expect(listedIds.size).toBe(4);

    const overdueRow = await prisma.exportJob.findUniqueOrThrow({
      where: { id: overdueJobId },
    });
    expect(overdueRow.status).toBe("expired");
    expect(overdueRow.artifactKey).not.toBeNull();
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.expire, targetId: overdueJobId },
      }),
    ).toBe(1);
  });

  it("checks current family export access and rejects invalid or cross-scope cursors", async () => {
    await expect(
      listFamilyExports({
        db: prisma,
        actor: editor,
        familyId: familyA.id,
        query: {},
        requestId: "family-list-editor",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      listFamilyExports({
        db: prisma,
        actor: outsider,
        familyId: familyA.id,
        query: {},
        requestId: "family-list-outsider",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404 });

    const ownerPage = await listFamilyExports({
      db: prisma,
      actor: owner,
      familyId: familyA.id,
      query: { limit: 1 },
      requestId: "family-list-cursor-source",
      now: NOW,
    });
    await expect(
      listFamilyExports({
        db: prisma,
        actor: owner,
        familyId: familyB.id,
        query: { cursor: ownerPage.pageInfo.nextCursor ?? undefined },
        requestId: "family-list-cross-family-cursor",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      listFamilyExports({
        db: prisma,
        actor: otherOwner,
        familyId: familyA.id,
        query: { cursor: ownerPage.pageInfo.nextCursor ?? undefined },
        requestId: "family-list-cross-actor-cursor",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 400 });

    const otherPage = await listFamilyExports({
      db: prisma,
      actor: otherOwner,
      familyId: familyA.id,
      query: {},
      requestId: "family-list-other-actor",
      now: NOW,
    });
    expect(otherPage.exports.map((item) => item.exportId)).toEqual([otherActorJobId]);

    const superAdminPage = await listFamilyExports({
      db: prisma,
      actor: superAdmin,
      familyId: familyA.id,
      query: {},
      requestId: "family-list-super-admin",
      now: NOW,
    });
    expect(superAdminPage.exports).toEqual([]);
  });
});
