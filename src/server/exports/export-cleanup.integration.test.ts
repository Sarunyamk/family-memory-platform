import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient, User } from "@/generated/prisma/client";
import { EXPORT_AUDIT_ACTIONS } from "@/domain/constants/exports";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import { InMemoryMediaObjectStorage } from "@/server/media/in-memory-media-storage";
import type { MediaObjectStorage } from "@/server/media/media-object-storage";
import { cleanupExpiredExportArtifacts } from "./export-cleanup";
import { expireOverdueExportsForActor } from "./export-job-helpers";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const PREFIX = `itcln_${Date.now().toString(36).slice(-6)}`;
const NOW = new Date("2027-01-02T00:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

describe.runIf(runDbTests)("export artifact cleanup (integration)", () => {
  let prisma: PrismaClient;
  let storage: InMemoryMediaObjectStorage;
  let user: User;
  let userB: User;

  async function cleanup(): Promise<void> {
    const users = await prisma.user.findMany({
      where: { username: { startsWith: PREFIX } },
      select: { id: true },
    });
    const userIds = users.map((item) => item.id);
    await prisma.exportJob.deleteMany({ where: { actorUserId: { in: userIds } } });
    await prisma.idempotencyRecord.deleteMany({
      where: { actorScope: { in: userIds.map((id) => `user:${id}`) } },
    });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }

  async function seedJob(params: {
    status: "ready" | "failed" | "expired";
    artifactKey: string | null;
    expiresAt: Date;
    actorUserId?: string;
  }): Promise<string> {
    const id = randomUUID();
    await prisma.exportJob.create({
      data: {
        id,
        actorUserId: params.actorUserId ?? user.id,
        kind: "user",
        format: "zip",
        status: params.status,
        artifactKey: params.artifactKey,
        artifactBytes: params.artifactKey ? BigInt(5) : null,
        expiresAt: params.expiresAt,
        createdAt: NOW,
        updatedAt: NOW,
      },
    });
    if (params.artifactKey) {
      await storage.putObject({
        key: params.artifactKey,
        body: new TextEncoder().encode("zip-data"),
        contentType: "application/zip",
      });
    }
    return id;
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "integration-test-secret-0123456789-abcdef";
    resetServerEnvCacheForTests();
    prisma = getPrisma();
    await cleanup();
    storage = new InMemoryMediaObjectStorage();
    const username = `${PREFIX}_user`;
    user = await prisma.user.create({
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
    const usernameB = `${PREFIX}_user_b`;
    userB = await prisma.user.create({
      data: {
        id: randomUUID(),
        name: usernameB,
        email: `${usernameB}@local.invalid`,
        emailVerified: false,
        username: usernameB,
        displayUsername: usernameB,
        status: "active",
        accountRevision: 1,
      },
    });
  }, 120_000);

  afterAll(async () => {
    await cleanup();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 120_000);

  it("deletes expired/failed artifacts, clears references, audits cleanup, and leaves active jobs untouched", async () => {
    const expiredKey = `exports/user/${user.id}/${randomUUID()}/export.zip`;
    const failedKey = `exports/user/${user.id}/${randomUUID()}/export.zip`;
    const activeKey = `exports/user/${user.id}/${randomUUID()}/export.zip`;
    const expiredId = await seedJob({
      status: "expired",
      artifactKey: expiredKey,
      expiresAt: new Date(NOW.getTime() - DAY),
    });
    const failedId = await seedJob({
      status: "failed",
      artifactKey: failedKey,
      expiresAt: new Date(NOW.getTime() - HOUR),
    });
    const activeId = await seedJob({
      status: "ready",
      artifactKey: activeKey,
      expiresAt: new Date(NOW.getTime() + 7 * DAY),
    });
    const nullKeyId = await seedJob({
      status: "expired",
      artifactKey: null,
      expiresAt: new Date(NOW.getTime() - DAY),
    });

    const result = await cleanupExpiredExportArtifacts({
      db: prisma,
      storage,
      requestId: `${PREFIX}-cleanup-run-1`,
      now: NOW,
      limit: 10,
    });
    expect(result).toEqual({ scanned: 2, cleaned: 2, failed: 0 });
    expect(storage.objects.has(expiredKey)).toBe(false);
    expect(storage.objects.has(failedKey)).toBe(false);
    expect(storage.objects.has(activeKey)).toBe(true);
    const expiredRow = await prisma.exportJob.findUniqueOrThrow({ where: { id: expiredId } });
    expect(expiredRow.artifactKey).toBeNull();
    expect(expiredRow.artifactBytes).toBeNull();
    expect(expiredRow.status).toBe("expired");
    const failedRow = await prisma.exportJob.findUniqueOrThrow({ where: { id: failedId } });
    expect(failedRow.artifactKey).toBeNull();
    expect(failedRow.status).toBe("failed");
    const activeRow = await prisma.exportJob.findUniqueOrThrow({ where: { id: activeId } });
    expect(activeRow.artifactKey).toBe(activeKey);
    const nullKeyRow = await prisma.exportJob.findUniqueOrThrow({ where: { id: nullKeyId } });
    expect(nullKeyRow.artifactKey).toBeNull();
    expect(
      await prisma.auditEvent.count({
        where: {
          action: EXPORT_AUDIT_ACTIONS.cleanup,
          requestId: `${PREFIX}-cleanup-run-1`,
          targetId: { in: [expiredId, failedId] },
        },
      }),
    ).toBe(2);
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.cleanup, targetId: expiredId },
      }),
    ).toBe(1);

    const rerun = await cleanupExpiredExportArtifacts({
      db: prisma,
      storage,
      requestId: `${PREFIX}-cleanup-run-2`,
      now: new Date(NOW.getTime() + 1000),
      limit: 10,
    });
    expect(rerun).toEqual({ scanned: 0, cleaned: 0, failed: 0 });
  });

  it("retries failed deletions on a later run and deletes artifacts during lazy expiry when storage is available", async () => {
    const failingKey = `exports/user/${user.id}/${randomUUID()}/export.zip`;
    const failingId = await seedJob({
      status: "expired",
      artifactKey: failingKey,
      expiresAt: new Date(NOW.getTime() - DAY),
      actorUserId: userB.id,
    });
    const failingStorage: MediaObjectStorage = {
      createPresignedUploadUrl: (params) => storage.createPresignedUploadUrl(params),
      createPresignedDownloadUrl: (params) => storage.createPresignedDownloadUrl(params),
      putObject: (params) => storage.putObject(params),
      getObject: (params) => storage.getObject(params),
      deleteObject: async (params) => {
        if (params.key === failingKey) throw new Error("simulated delete failure");
        await storage.deleteObject(params);
      },
    };
    const failedRun = await cleanupExpiredExportArtifacts({
      db: prisma,
      storage: failingStorage,
      requestId: "cleanup-fail-1",
      now: NOW,
      limit: 10,
    });
    expect(failedRun).toEqual({ scanned: 1, cleaned: 0, failed: 1 });
    expect(storage.objects.has(failingKey)).toBe(true);
    expect(
      (await prisma.exportJob.findUniqueOrThrow({ where: { id: failingId } })).artifactKey,
    ).toBe(failingKey);
    const retryRun = await cleanupExpiredExportArtifacts({
      db: prisma,
      storage,
      requestId: "cleanup-retry-1",
      now: new Date(NOW.getTime() + 1000),
      limit: 10,
    });
    expect(retryRun).toEqual({ scanned: 1, cleaned: 1, failed: 0 });
    expect(storage.objects.has(failingKey)).toBe(false);
    expect(
      (await prisma.exportJob.findUniqueOrThrow({ where: { id: failingId } })).artifactKey,
    ).toBeNull();
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.cleanup, targetId: failingId },
      }),
    ).toBe(1);

    const lazyKey = `exports/user/${user.id}/${randomUUID()}/export.zip`;
    const lazyId = await seedJob({
      status: "ready",
      artifactKey: lazyKey,
      expiresAt: new Date(NOW.getTime() - HOUR),
      actorUserId: userB.id,
    });
    await expireOverdueExportsForActor(prisma, {
      actorUserId: userB.id,
      requestId: "lazy-expire-with-storage",
      now: NOW,
      storage,
    });
    expect(storage.objects.has(lazyKey)).toBe(false);
    const lazyRow = await prisma.exportJob.findUniqueOrThrow({ where: { id: lazyId } });
    expect(lazyRow.status).toBe("expired");
    expect(lazyRow.artifactKey).toBeNull();
    expect(lazyRow.artifactBytes).toBeNull();
    const lazyAudit = await prisma.auditEvent.findFirstOrThrow({
      where: {
        action: EXPORT_AUDIT_ACTIONS.expire,
        targetId: lazyId,
        requestId: "lazy-expire-with-storage",
      },
    });
    expect(lazyAudit.changeSummary).toMatchObject({ artifactDeleted: true });

    const noStorageKey = `exports/user/${user.id}/${randomUUID()}/export.zip`;
    const noStorageId = await seedJob({
      status: "ready",
      artifactKey: noStorageKey,
      expiresAt: new Date(NOW.getTime() - HOUR),
      actorUserId: userB.id,
    });
    await expireOverdueExportsForActor(prisma, {
      actorUserId: userB.id,
      requestId: "lazy-expire-without-storage",
      now: new Date(NOW.getTime() + 2000),
    });
    expect(storage.objects.has(noStorageKey)).toBe(true);
    const noStorageRow = await prisma.exportJob.findUniqueOrThrow({
      where: { id: noStorageId },
    });
    expect(noStorageRow.status).toBe("expired");
    expect(noStorageRow.artifactKey).toBe(noStorageKey);
    const noStorageAudit = await prisma.auditEvent.findFirstOrThrow({
      where: {
        action: EXPORT_AUDIT_ACTIONS.expire,
        targetId: noStorageId,
        requestId: "lazy-expire-without-storage",
      },
    });
    expect(noStorageAudit.changeSummary).toMatchObject({ artifactDeleted: false });
    const cleanupAfterLazy = await cleanupExpiredExportArtifacts({
      db: prisma,
      storage,
      requestId: "cleanup-after-lazy",
      now: new Date(NOW.getTime() + 3000),
      limit: 10,
    });
    expect(cleanupAfterLazy).toEqual({ scanned: 1, cleaned: 1, failed: 0 });
    expect(storage.objects.has(noStorageKey)).toBe(false);
  }, 120_000);
});
