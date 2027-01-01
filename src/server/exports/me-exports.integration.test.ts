import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type {
  Board,
  Family,
  Media,
  Member,
  Memory,
  PrismaClient,
  User,
} from "@/generated/prisma/client";
import {
  EXPORT_ARTIFACT_TTL_MS,
  EXPORT_AUDIT_ACTIONS,
  type ExportKind,
} from "@/domain/constants/exports";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import { InMemoryMediaObjectStorage } from "@/server/media/in-memory-media-storage";
import type { MediaObjectStorage } from "@/server/media/media-object-storage";
import {
  createUserExportJob,
  downloadUserExport,
  getUserExport,
  listUserExports,
} from "./me-exports";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const PREFIX = `itexp_${Date.now().toString(36).slice(-6)}`;
const NOW = new Date("2027-01-02T00:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function readZipEntries(bytes: Uint8Array): Map<string, Uint8Array> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = bytes.byteLength - 22;
  expect(view.getUint32(eocd, true)).toBe(0x06054b50);
  const total = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  const entries = new Map<string, Uint8Array>();
  for (let i = 0; i < total; i += 1) {
    expect(view.getUint32(offset, true)).toBe(0x02014b50);
    const size = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = new TextDecoder().decode(bytes.slice(offset + 46, offset + 46 + nameLength));
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    entries.set(name, bytes.slice(dataStart, dataStart + size));
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

describe.runIf(runDbTests)("user exports service (integration)", () => {
  let prisma: PrismaClient;
  let storage: InMemoryMediaObjectStorage;
  let userA: User;
  let userB: User;
  let family: Family;
  let memberA: Member;
  let mediaA: Media;
  let memoryA: Memory;
  let boardA: Board;
  let objectAId: string;
  let objectBId: string;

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
    await prisma.exportJob.deleteMany({ where: { actorUserId: { in: userIds } } });
    await prisma.idempotencyRecord.deleteMany({
      where: { actorScope: { in: userIds.map((id) => `user:${id}`) } },
    });
    await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
    await prisma.media.deleteMany({ where: { uploaderId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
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
    storage = new InMemoryMediaObjectStorage();
    userA = await createUser("a");
    userB = await createUser("b");
    family = await prisma.family.create({
      data: { id: randomUUID(), name: `${PREFIX} family` },
    });
    memberA = await prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        nickname: `${PREFIX} owned by A`,
        birthYearUnknown: true,
        ownerUserId: userA.id,
      },
    });
    await prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        nickname: `${PREFIX} owned by B`,
        birthYearUnknown: true,
        ownerUserId: userB.id,
      },
    });
    mediaA = await prisma.media.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        uploaderId: userA.id,
        type: "image",
        purpose: "memory_scene_image",
        status: "ready",
        visibility: "visible",
        consentHold: false,
        primaryStorageKey: `media/${family.id}/${randomUUID()}/primary.jpg`,
        primaryBytes: 11,
        mimeType: "image/jpeg",
        width: 10,
        height: 10,
      },
    });
    await storage.putObject({
      key: mediaA.primaryStorageKey,
      body: new TextEncoder().encode("hello-media"),
      contentType: "image/jpeg",
    });
    const hiddenMedia = await prisma.media.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        uploaderId: userA.id,
        type: "image",
        purpose: "memory_scene_image",
        status: "ready",
        visibility: "hidden",
        consentHold: false,
        primaryStorageKey: `media/${family.id}/${randomUUID()}/primary.jpg`,
        primaryBytes: 3,
        mimeType: "image/jpeg",
      },
    });
    await storage.putObject({
      key: hiddenMedia.primaryStorageKey,
      body: new TextEncoder().encode("hid"),
      contentType: "image/jpeg",
    });
    const consentMedia = await prisma.media.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        uploaderId: userA.id,
        type: "image",
        purpose: "memory_scene_image",
        status: "ready",
        visibility: "visible",
        consentHold: true,
        primaryStorageKey: `media/${family.id}/${randomUUID()}/primary.jpg`,
        primaryBytes: 3,
        mimeType: "image/jpeg",
      },
    });
    await storage.putObject({
      key: consentMedia.primaryStorageKey,
      body: new TextEncoder().encode("hold"),
      contentType: "image/jpeg",
    });
    const mediaB = await prisma.media.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        uploaderId: userB.id,
        type: "image",
        purpose: "memory_scene_image",
        status: "ready",
        visibility: "visible",
        consentHold: false,
        primaryStorageKey: `media/${family.id}/${randomUUID()}/primary.jpg`,
        primaryBytes: 5,
        mimeType: "image/jpeg",
      },
    });
    await storage.putObject({
      key: mediaB.primaryStorageKey,
      body: new TextEncoder().encode("other"),
      contentType: "image/jpeg",
    });
    memoryA = await prisma.memory.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        creatorUserId: userA.id,
        title: "ความทรงจำของ A",
        status: "published",
      },
    });
    await prisma.memoryScene.create({
      data: {
        id: randomUUID(),
        memoryId: memoryA.id,
        position: 0,
        mediaId: mediaA.id,
        text: "scene text A",
      },
    });
    await prisma.memoryTag.create({
      data: { id: randomUUID(), memoryId: memoryA.id, memberId: memberA.id },
    });
    await prisma.memory.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        creatorUserId: userB.id,
        title: "ความทรงจำของ B",
      },
    });
    boardA = await prisma.board.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        creatorUserId: userA.id,
        name: "บอร์ดของ A",
      },
    });
    const objectA = await prisma.boardObject.create({
      data: {
        id: randomUUID(),
        boardId: boardA.id,
        creatorUserId: userA.id,
        type: "text",
        x: 1,
        y: 2,
        width: 100,
        height: 50,
        layer: 0,
        payload: { text: "hello board" },
      },
    });
    objectAId = objectA.id;
    const objectB = await prisma.boardObject.create({
      data: {
        id: randomUUID(),
        boardId: boardA.id,
        creatorUserId: userB.id,
        type: "text",
        x: 3,
        y: 4,
        width: 90,
        height: 40,
        layer: 1,
        payload: { text: "other user content" },
      },
    });
    objectBId = objectB.id;
    await prisma.board.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        creatorUserId: userB.id,
        name: "บอร์ดของ B",
      },
    });
  }, 120_000);

  afterAll(async () => {
    await cleanup();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 120_000);

  it("creates, downloads, expires, invalidates, and paginates user exports with audit and ZIP contents", async () => {
    const first = await createUserExportJob({
      db: prisma,
      storage,
      actor: userA,
      requestId: "export-create-1",
      now: NOW,
    });
    expect(first).toMatchObject({
      kind: "user",
      format: "zip",
      status: "ready",
      familyId: null,
      errorCode: null,
      invalidatedAt: null,
      invalidationReason: null,
      expiresAt: new Date(NOW.getTime() + EXPORT_ARTIFACT_TTL_MS).toISOString(),
    });
    expect(first.fileSize).toBeGreaterThan(0);
    const firstRow = await prisma.exportJob.findUniqueOrThrow({ where: { id: first.exportId } });
    expect(firstRow.artifactKey).toBe(`exports/user/${userA.id}/${first.exportId}/export.zip`);
    expect(firstRow.artifactSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(firstRow.sourceDigest).toMatch(/^[a-f0-9]{64}$/);
    expect(Number(firstRow.artifactBytes)).toBe(first.fileSize);
    expect(
      await prisma.auditEvent.count({
        where: {
          action: EXPORT_AUDIT_ACTIONS.create,
          targetId: first.exportId,
          requestId: "export-create-1",
        },
      }),
    ).toBe(1);
    expect(storage.objects.has(firstRow.artifactKey ?? "")).toBe(true);

    await expect(
      createUserExportJob({
        db: prisma,
        storage,
        actor: userA,
        requestId: "export-create-active",
        now: new Date(NOW.getTime() + HOUR),
      }),
    ).rejects.toMatchObject({ status: 409, code: "EXPORT_ALREADY_ACTIVE" });

    const downloaded = await downloadUserExport({
      db: prisma,
      storage,
      actor: userA,
      exportId: first.exportId,
      requestId: "export-download-1",
      now: new Date(NOW.getTime() + HOUR),
    });
    expect(downloaded.contentType).toBe("application/zip");
    expect(downloaded.filename).toBe(`our-roots-export-${first.exportId}.zip`);
    expect(downloaded.fileSize).toBe(first.fileSize);
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.download, targetId: first.exportId },
      }),
    ).toBe(1);

    const entries = readZipEntries(downloaded.bytes);
    expect([...entries.keys()].sort()).toEqual(["manifest.json", `media/${mediaA.id}.jpg`].sort());
    expect(new TextDecoder().decode(entries.get(`media/${mediaA.id}.jpg`))).toBe("hello-media");
    const manifestText = new TextDecoder().decode(entries.get("manifest.json"));
    const manifest = JSON.parse(manifestText) as {
      account: { userId: string; email: string };
      ownedMembers: Array<{ memberId: string }>;
      memories: Array<{ memoryId: string; title: string }>;
      boards: Array<{ boardId: string; objects: Array<{ objectId: string }> }>;
      media: Array<{ mediaId: string; filePath: string }>;
    };
    expect(manifest.account.userId).toBe(userA.id);
    expect(manifest.account.email).toBe(userA.email);
    expect(manifest.ownedMembers.map((item) => item.memberId)).toEqual([memberA.id]);
    expect(manifest.memories.map((item) => item.memoryId)).toEqual([memoryA.id]);
    expect(manifest.boards.map((item) => item.boardId)).toEqual([boardA.id]);
    expect(manifest.boards[0]?.objects.map((item) => item.objectId)).toEqual([objectAId]);
    expect(manifest.boards[0]?.objects.map((item) => item.objectId)).not.toContain(objectBId);
    expect(manifest.media).toEqual([
      expect.objectContaining({
        mediaId: mediaA.id,
        filePath: `media/${mediaA.id}.jpg`,
      }),
    ]);
    expect(manifestText).not.toContain(mediaA.primaryStorageKey);
    expect(manifestText).not.toContain("ความทรงจำของ B");
    expect(manifestText).not.toContain("บอร์ดของ B");
    expect(manifestText).not.toContain("other user content");
    expect(manifestText).not.toContain("password");
    expect(manifestText).not.toContain("passwordHash");
    expect(manifestText).not.toContain("recoveryCode");
    expect(manifestText).not.toContain("sessionId");

    await expect(
      getUserExport({
        db: prisma,
        actor: userB,
        exportId: first.exportId,
        requestId: "foreign-get",
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      downloadUserExport({
        db: prisma,
        storage,
        actor: userB,
        exportId: first.exportId,
        requestId: "foreign-download",
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      getUserExport({ db: prisma, actor: userA, exportId: "not-a-uuid", requestId: "bad-id" }),
    ).rejects.toMatchObject({ status: 404 });

    const listOne = await listUserExports({
      db: prisma,
      actor: userA,
      query: {},
      requestId: "export-list-1",
      now: NOW,
    });
    expect(listOne.exports.map((item) => item.exportId)).toEqual([first.exportId]);
    expect(listOne.pageInfo.hasMore).toBe(false);

    const afterExpiry = new Date(NOW.getTime() + 7 * DAY + HOUR);
    const expiredList = await listUserExports({
      db: prisma,
      actor: userA,
      query: {},
      requestId: "export-list-expire",
      now: afterExpiry,
    });
    expect(expiredList.exports[0]?.status).toBe("expired");
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.expire, targetId: first.exportId },
      }),
    ).toBe(1);
    await expect(
      downloadUserExport({
        db: prisma,
        storage,
        actor: userA,
        exportId: first.exportId,
        requestId: "export-download-expired",
        now: afterExpiry,
      }),
    ).rejects.toMatchObject({ status: 409, code: "EXPORT_EXPIRED" });
    expect(
      await prisma.auditEvent.count({
        where: {
          action: EXPORT_AUDIT_ACTIONS.deny,
          targetId: first.exportId,
          reason: "expired",
        },
      }),
    ).toBeGreaterThanOrEqual(1);

    const second = await createUserExportJob({
      db: prisma,
      storage,
      actor: userA,
      requestId: "export-create-2",
      now: afterExpiry,
    });
    expect(second.status).toBe("ready");
    expect(second.exportId).not.toBe(first.exportId);
    const page1 = await listUserExports({
      db: prisma,
      actor: userA,
      query: { limit: 1 },
      requestId: "export-list-page1",
      now: afterExpiry,
    });
    expect(page1.exports).toHaveLength(1);
    expect(page1.pageInfo.hasMore).toBe(true);
    expect(page1.pageInfo.nextCursor).toBeTruthy();
    const page2 = await listUserExports({
      db: prisma,
      actor: userA,
      query: { limit: 1, cursor: page1.pageInfo.nextCursor ?? undefined },
      requestId: "export-list-page2",
      now: afterExpiry,
    });
    expect(page2.exports).toHaveLength(1);
    expect(page2.pageInfo.hasMore).toBe(false);
    expect(new Set([page1.exports[0]?.exportId, page2.exports[0]?.exportId])).toEqual(
      new Set([first.exportId, second.exportId]),
    );

    // Source change after generation invalidates the artifact and frees the active slot.
    await prisma.memory.update({
      where: { id: memoryA.id },
      data: { title: "เปลี่ยนชื่อความทรงจำ" },
    });
    const secondRowBefore = await prisma.exportJob.findUniqueOrThrow({
      where: { id: second.exportId },
    });
    await expect(
      downloadUserExport({
        db: prisma,
        storage,
        actor: userA,
        exportId: second.exportId,
        requestId: "export-download-invalidated",
        now: new Date(afterExpiry.getTime() + HOUR),
      }),
    ).rejects.toMatchObject({ status: 409, code: "EXPORT_INVALIDATED" });
    const secondRowAfter = await prisma.exportJob.findUniqueOrThrow({
      where: { id: second.exportId },
    });
    expect(secondRowAfter.status).toBe("expired");
    expect(secondRowAfter.invalidatedAt).not.toBeNull();
    expect(secondRowAfter.invalidationReason).toBe("source_changed");
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.invalidate, targetId: second.exportId },
      }),
    ).toBe(1);
    expect(storage.objects.has(secondRowBefore.artifactKey ?? "")).toBe(false);

    const third = await createUserExportJob({
      db: prisma,
      storage,
      actor: userA,
      requestId: "export-create-3",
      now: new Date(afterExpiry.getTime() + 2 * HOUR),
    });
    expect(third.status).toBe("ready");
    const thirdDownload = await downloadUserExport({
      db: prisma,
      storage,
      actor: userA,
      exportId: third.exportId,
      requestId: "export-download-3",
      now: new Date(afterExpiry.getTime() + 2 * HOUR),
    });
    const thirdManifest = JSON.parse(
      new TextDecoder().decode(readZipEntries(thirdDownload.bytes).get("manifest.json")),
    ) as { memories: Array<{ title: string }> };
    expect(thirdManifest.memories[0]?.title).toBe("เปลี่ยนชื่อความทรงจำ");
  }, 120_000);

  it("marks failed generation when storage fails and allows a later retry", async () => {
    const failingStorage: MediaObjectStorage = {
      createPresignedUploadUrl: (params) => storage.createPresignedUploadUrl(params),
      createPresignedDownloadUrl: (params) => storage.createPresignedDownloadUrl(params),
      putObject: async () => {
        throw new Error("simulated storage outage");
      },
      getObject: (params) => storage.getObject(params),
      deleteObject: (params) => storage.deleteObject(params),
    };
    const failed = await createUserExportJob({
      db: prisma,
      storage: failingStorage,
      actor: userB,
      requestId: "export-create-fail",
      now: NOW,
    });
    expect(failed).toMatchObject({
      status: "failed",
      errorCode: "export_failed",
      fileSize: null,
    });
    expect(
      await prisma.auditEvent.count({
        where: {
          action: EXPORT_AUDIT_ACTIONS.failed,
          targetId: failed.exportId,
          outcome: "failed",
        },
      }),
    ).toBe(1);
    await expect(
      downloadUserExport({
        db: prisma,
        storage,
        actor: userB,
        exportId: failed.exportId,
        requestId: "export-download-failed",
        now: new Date(NOW.getTime() + HOUR),
      }),
    ).rejects.toMatchObject({ status: 409, code: "EXPORT_NOT_READY" });
    const retry = await createUserExportJob({
      db: prisma,
      storage,
      actor: userB,
      requestId: "export-create-retry",
      now: new Date(NOW.getTime() + HOUR),
    });
    expect(retry.status).toBe("ready");
    expect(retry.exportId).not.toBe(failed.exportId);
    expect((retry.kind as ExportKind) === "user").toBe(true);
  }, 120_000);
});
