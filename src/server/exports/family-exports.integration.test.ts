import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type {
  Board,
  Family,
  Group,
  Media,
  Member,
  Memory,
  PrismaClient,
  Relationship,
  User,
} from "@/generated/prisma/client";
import { EXPORT_ARTIFACT_TTL_MS, EXPORT_AUDIT_ACTIONS } from "@/domain/constants/exports";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import { InMemoryMediaObjectStorage } from "@/server/media/in-memory-media-storage";
import { createFamilyExportJob, downloadFamilyExport, getFamilyExport } from "./family-exports";
import { createUserExportJob } from "./me-exports";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const PREFIX = `itfexp_${Date.now().toString(36).slice(-6)}`;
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

describe.runIf(runDbTests)("family exports service (integration)", () => {
  let prisma: PrismaClient;
  let storage: InMemoryMediaObjectStorage;
  let owner: User;
  let editor: User;
  let viewer: User;
  let outsider: User;
  let superAdmin: User;
  let family: Family;
  let group: Group;
  let memberA: Member;
  let memberB: Member;
  let mediaFam: Media;
  let mediaBoard: Media;
  let mediaPortrait: Media;
  let mediaHidden: Media;
  let mediaConsent: Media;
  let mediaGroup: Media;
  let mediaGroupScene: Media;
  let memoryPFamily: Memory;
  let memoryPGroup: Memory;
  let memoryDFamilyDraft: Memory;
  let memoryDGroupDraft: Memory;
  let board: Board;
  let relationship: Relationship;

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
    await prisma.idempotencyRecord.deleteMany({
      where: { actorScope: { in: userIds.map((id) => `user:${id}`) } },
    });
    await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
    await prisma.media.deleteMany({ where: { uploaderId: { in: userIds } } });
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
    roles: Array<"family_owner" | "family_editor" | "family_viewer">,
  ): Promise<void> {
    await prisma.membership.create({
      data: { id: randomUUID(), familyId: family.id, userId, roles },
    });
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "integration-test-secret-0123456789-abcdef";
    resetServerEnvCacheForTests();
    prisma = getPrisma();
    await cleanup();
    storage = new InMemoryMediaObjectStorage();
    owner = await createAccount("owner");
    editor = await createAccount("editor");
    viewer = await createAccount("viewer");
    outsider = await createAccount("outsider");
    superAdmin = await createAccount("sa", true);
    family = await prisma.family.create({
      data: { id: randomUUID(), name: `${PREFIX} family` },
    });
    group = await prisma.group.create({
      data: { id: randomUUID(), familyId: family.id, name: `${PREFIX} group` },
    });
    await addMembership(owner.id, ["family_owner"]);
    await addMembership(editor.id, ["family_editor"]);
    await addMembership(viewer.id, ["family_viewer"]);
    await prisma.groupMembership.create({
      data: { id: randomUUID(), groupId: group.id, userId: editor.id, roles: ["group_owner"] },
    });
    memberA = await prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        nickname: `${PREFIX} member A`,
        birthYearUnknown: true,
      },
    });
    memberB = await prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        nickname: `${PREFIX} member B`,
        birthYearUnknown: true,
      },
    });
    await prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        nickname: `${PREFIX} deleted member`,
        birthYearUnknown: true,
        createdAt: new Date(NOW.getTime() - 2000),
        deletedAt: new Date(NOW.getTime() - 1000),
      },
    });
    relationship = await prisma.relationship.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        kind: "parent_child",
        fromMemberId: memberA.id,
        toMemberId: memberB.id,
        subtype: "biological",
        activeKey: `relationship:${randomUUID()}`,
      },
    });
    const seedMedia = async (
      keySuffix: string,
      data: string,
      overrides: Partial<{
        visibility: "visible" | "hidden";
        consentHold: boolean;
      }> = {},
    ): Promise<Media> => {
      const media = await prisma.media.create({
        data: {
          id: randomUUID(),
          familyId: family.id,
          uploaderId: editor.id,
          type: "image",
          purpose: "memory_scene_image",
          status: "ready",
          visibility: overrides.visibility ?? "visible",
          consentHold: overrides.consentHold ?? false,
          primaryStorageKey: `media/${family.id}/${randomUUID()}/primary.jpg`,
          primaryBytes: data.length,
          mimeType: "image/jpeg",
          width: 10,
          height: 10,
        },
      });
      await storage.putObject({
        key: media.primaryStorageKey,
        body: new TextEncoder().encode(data),
        contentType: "image/jpeg",
      });
      expect(keySuffix.length).toBeGreaterThan(0);
      return media;
    };
    await prisma.member.update({
      where: { id: memberA.id },
      data: {},
    });
    mediaFam = await seedMedia("fam", "fam-media");
    mediaBoard = await seedMedia("board", "board-media");
    mediaPortrait = await seedMedia("portrait", "portrait-media");
    mediaHidden = await seedMedia("hidden", "hidden-media", { visibility: "hidden" });
    mediaConsent = await seedMedia("consent", "consent-media", { consentHold: true });
    mediaGroup = await seedMedia("group", "group-media");
    mediaGroupScene = await seedMedia("group-scene", "group-scene-media");
    mediaPortrait = await prisma.media.update({
      where: { id: mediaPortrait.id },
      data: { purpose: "profile_portrait" },
    });
    mediaGroup = await prisma.media.update({
      where: { id: mediaGroup.id },
      data: { purpose: "profile_card_image" },
    });
    await prisma.member.update({
      where: { id: memberA.id },
      data: { portraitMediaId: mediaPortrait.id, cardImageMediaId: mediaGroup.id },
    });
    memoryPFamily = await prisma.memory.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        creatorUserId: editor.id,
        title: "draft-title-should-not-leak",
        status: "published",
        audienceType: "group",
        audienceGroupId: group.id,
      },
    });
    const editionFamily = await prisma.memoryPublishedEdition.create({
      data: {
        id: randomUUID(),
        memoryId: memoryPFamily.id,
        publishedRevision: 1,
        title: `${PREFIX} published family`,
        description: "family edition",
        audienceType: "family",
        tagMemberIds: [memberA.id],
      },
    });
    await prisma.memoryPublishedScene.create({
      data: {
        id: randomUUID(),
        editionId: editionFamily.id,
        position: 0,
        mediaId: mediaFam.id,
        text: "published scene",
      },
    });
    await prisma.memoryPublishedScene.create({
      data: {
        id: randomUUID(),
        editionId: editionFamily.id,
        position: 1,
        mediaId: mediaHidden.id,
        text: "hidden scene",
      },
    });
    memoryPGroup = await prisma.memory.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        creatorUserId: editor.id,
        title: `${PREFIX} published group`,
        status: "published",
        audienceType: "group",
        audienceGroupId: group.id,
      },
    });
    const editionGroup = await prisma.memoryPublishedEdition.create({
      data: {
        id: randomUUID(),
        memoryId: memoryPGroup.id,
        publishedRevision: 1,
        title: `${PREFIX} published group edition`,
        audienceType: "group",
        audienceGroupId: group.id,
        tagMemberIds: [],
      },
    });
    await prisma.memoryPublishedScene.create({
      data: {
        id: randomUUID(),
        editionId: editionGroup.id,
        position: 0,
        mediaId: mediaGroupScene.id,
        text: "group scene",
      },
    });
    memoryDFamilyDraft = await prisma.memory.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        creatorUserId: owner.id,
        title: `${PREFIX} draft family`,
        status: "draft",
        audienceType: "family",
      },
    });
    memoryDGroupDraft = await prisma.memory.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        creatorUserId: editor.id,
        title: `${PREFIX} draft group`,
        status: "draft",
        audienceType: "group",
        audienceGroupId: group.id,
      },
    });
    board = await prisma.board.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        creatorUserId: editor.id,
        name: `${PREFIX} board`,
      },
    });
    await prisma.boardObject.create({
      data: {
        id: randomUUID(),
        boardId: board.id,
        creatorUserId: editor.id,
        type: "image",
        x: 1,
        y: 2,
        width: 100,
        height: 80,
        layer: 0,
        payload: { caption: "board caption" },
        mediaId: mediaBoard.id,
      },
    });
    await prisma.boardObject.create({
      data: {
        id: randomUUID(),
        boardId: board.id,
        creatorUserId: editor.id,
        type: "text",
        x: 3,
        y: 4,
        width: 120,
        height: 40,
        layer: 1,
        payload: { text: "board text" },
      },
    });
    await prisma.boardObject.create({
      data: {
        id: randomUUID(),
        boardId: board.id,
        creatorUserId: editor.id,
        type: "image",
        x: 5,
        y: 6,
        width: 100,
        height: 80,
        layer: 2,
        payload: { caption: "consent caption" },
        mediaId: mediaConsent.id,
      },
    });
  }, 120_000);

  afterAll(async () => {
    await cleanup();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 120_000);

  it("creates FO/SA family export with current-rights filter, ZIP media, shared active slot, invalidation, revocation, and expiry", async () => {
    for (const actor of [editor, viewer]) {
      await expect(
        createFamilyExportJob({
          db: prisma,
          storage,
          actor,
          familyId: family.id,
          requestId: "family-export-denied",
          now: NOW,
        }),
      ).rejects.toMatchObject({ status: 403 });
    }
    await expect(
      createFamilyExportJob({
        db: prisma,
        storage,
        actor: outsider,
        familyId: family.id,
        requestId: "family-export-outsider",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      createFamilyExportJob({
        db: prisma,
        storage,
        actor: owner,
        familyId: randomUUID(),
        requestId: "family-export-missing-family",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404 });

    const ownerExport = await createFamilyExportJob({
      db: prisma,
      storage,
      actor: owner,
      familyId: family.id,
      requestId: "family-export-owner-1",
      now: NOW,
    });
    expect(ownerExport).toMatchObject({
      kind: "family",
      format: "zip",
      status: "ready",
      familyId: family.id,
      errorCode: null,
      expiresAt: new Date(NOW.getTime() + EXPORT_ARTIFACT_TTL_MS).toISOString(),
    });
    expect(ownerExport.fileSize).toBeGreaterThan(0);
    const row = await prisma.exportJob.findUniqueOrThrow({ where: { id: ownerExport.exportId } });
    expect(row.artifactKey).toBe(`exports/family/${family.id}/${ownerExport.exportId}/export.zip`);
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.create, targetId: ownerExport.exportId },
      }),
    ).toBe(1);

    // Shared one-active slot across all export kinds.
    await expect(
      createFamilyExportJob({
        db: prisma,
        storage,
        actor: owner,
        familyId: family.id,
        requestId: "family-export-active-conflict",
        now: new Date(NOW.getTime() + HOUR),
      }),
    ).rejects.toMatchObject({ status: 409, code: "EXPORT_ALREADY_ACTIVE" });
    await expect(
      createUserExportJob({
        db: prisma,
        storage,
        actor: owner,
        requestId: "user-export-shared-slot",
        now: new Date(NOW.getTime() + HOUR),
      }),
    ).rejects.toMatchObject({ status: 409, code: "EXPORT_ALREADY_ACTIVE" });

    const ownerDownload = await downloadFamilyExport({
      db: prisma,
      storage,
      actor: owner,
      familyId: family.id,
      exportId: ownerExport.exportId,
      requestId: "family-export-download-1",
      now: new Date(NOW.getTime() + HOUR),
    });
    expect(ownerDownload.contentType).toBe("application/zip");
    expect(ownerDownload.filename).toBe(`our-roots-family-export-${ownerExport.exportId}.zip`);
    const entries = readZipEntries(ownerDownload.bytes);
    const manifestText = new TextDecoder().decode(entries.get("manifest.json"));
    const manifest = JSON.parse(manifestText) as {
      export: { kind: string; scope: string; familyId: string };
      family: { familyId: string; name: string };
      exportedBy: { userId: string };
      members: Array<{ memberId: string; nickname: string }>;
      relationships: Array<{ relationshipId: string }>;
      memories: Array<{
        memoryId: string;
        draft: unknown;
        published: { title: string; scenes: Array<{ mediaId: string }> } | null;
      }>;
      boards: Array<{ boardId: string; objects: Array<{ payload: { text?: string } }> }>;
      media: Array<{ mediaId: string; filePath: string }>;
    };
    expect(manifest.export).toMatchObject({
      kind: "family",
      scope: "family_current_rights",
      familyId: family.id,
    });
    expect(manifest.family).toMatchObject({ familyId: family.id, name: family.name });
    expect(manifest.exportedBy.userId).toBe(owner.id);
    expect(manifest.members.map((item) => item.memberId)).toEqual([memberA.id, memberB.id]);
    expect(manifest.relationships.map((item) => item.relationshipId)).toEqual([relationship.id]);
    expect(manifest.memories.map((item) => item.memoryId)).toEqual([
      memoryPFamily.id,
      memoryDFamilyDraft.id,
    ]);
    const familyMemory = manifest.memories.find((item) => item.memoryId === memoryPFamily.id);
    expect(familyMemory?.published?.title).toBe(`${PREFIX} published family`);
    expect(familyMemory?.published?.scenes[0]?.mediaId).toBe(mediaFam.id);
    expect(familyMemory?.draft).toBeNull();
    expect(
      manifest.memories.find((item) => item.memoryId === memoryDFamilyDraft.id)?.draft,
    ).not.toBeNull();
    expect(manifest.memories.map((item) => item.memoryId)).not.toContain(memoryPGroup.id);
    expect(manifest.memories.map((item) => item.memoryId)).not.toContain(memoryDGroupDraft.id);
    expect(manifest.boards[0]?.boardId).toBe(board.id);
    expect(manifest.boards[0]?.objects.map((item) => item.payload.text)).toContain("board text");
    expect(manifest.media.map((item) => item.mediaId).sort()).toEqual(
      [mediaFam.id, mediaBoard.id, mediaPortrait.id, mediaGroup.id].sort(),
    );
    expect(manifest.media.map((item) => item.mediaId)).not.toContain(mediaHidden.id);
    expect(manifest.media.map((item) => item.mediaId)).not.toContain(mediaConsent.id);
    expect(manifest.media.map((item) => item.mediaId)).not.toContain(mediaGroupScene.id);
    expect([...entries.keys()].sort()).toEqual(
      [
        "manifest.json",
        `media/${mediaFam.id}.jpg`,
        `media/${mediaBoard.id}.jpg`,
        `media/${mediaPortrait.id}.jpg`,
        `media/${mediaGroup.id}.jpg`,
      ].sort(),
    );
    expect(new TextDecoder().decode(entries.get(`media/${mediaFam.id}.jpg`))).toBe("fam-media");
    expect(new TextDecoder().decode(entries.get(`media/${mediaBoard.id}.jpg`))).toBe("board-media");
    expect(manifestText).not.toContain(mediaFam.primaryStorageKey);
    expect(manifestText).not.toContain("hidden-media");
    expect(manifestText).not.toContain("consent-media");
    expect(manifestText).not.toContain("password");
    expect(manifestText).not.toContain("sessionId");
    expect(manifestText).not.toContain("draft-title-should-not-leak");

    // Detail/edit/foreign access rules.
    await expect(
      getFamilyExport({
        db: prisma,
        actor: owner,
        familyId: family.id,
        exportId: ownerExport.exportId,
        requestId: "family-export-detail",
        now: NOW,
      }),
    ).resolves.toMatchObject({ exportId: ownerExport.exportId, kind: "family" });
    await expect(
      getFamilyExport({
        db: prisma,
        actor: editor,
        familyId: family.id,
        exportId: ownerExport.exportId,
        requestId: "family-export-detail-editor",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      getFamilyExport({
        db: prisma,
        actor: outsider,
        familyId: family.id,
        exportId: ownerExport.exportId,
        requestId: "family-export-detail-outsider",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      getFamilyExport({
        db: prisma,
        actor: superAdmin,
        familyId: family.id,
        exportId: ownerExport.exportId,
        requestId: "family-export-detail-sa-other",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      downloadFamilyExport({
        db: prisma,
        storage,
        actor: editor,
        familyId: family.id,
        exportId: ownerExport.exportId,
        requestId: "family-export-download-editor",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 403 });

    // Platform Super Admin can export without membership, but drafts/group-only content are excluded.
    const saExport = await createFamilyExportJob({
      db: prisma,
      storage,
      actor: superAdmin,
      familyId: family.id,
      requestId: "family-export-sa",
      now: NOW,
    });
    expect(saExport.status).toBe("ready");
    const saDownload = await downloadFamilyExport({
      db: prisma,
      storage,
      actor: superAdmin,
      familyId: family.id,
      exportId: saExport.exportId,
      requestId: "family-export-sa-download",
      now: new Date(NOW.getTime() + HOUR),
    });
    const saManifest = JSON.parse(
      new TextDecoder().decode(readZipEntries(saDownload.bytes).get("manifest.json")),
    ) as {
      memories: Array<{ memoryId: string; draft: unknown; published: unknown }>;
      media: Array<{ mediaId: string }>;
    };
    expect(saManifest.memories.map((item) => item.memoryId)).toEqual([memoryPFamily.id]);
    expect(saManifest.memories[0]?.draft).toBeNull();
    expect(saManifest.memories[0]?.published).not.toBeNull();
    expect(saManifest.media.map((item) => item.mediaId).sort()).toEqual(
      [mediaFam.id, mediaBoard.id, mediaPortrait.id, mediaGroup.id].sort(),
    );

    // Source change invalidates owner's active artifact and frees the slot.
    await prisma.member.update({
      where: { id: memberB.id },
      data: { nickname: `${PREFIX} member B changed` },
    });
    await expect(
      downloadFamilyExport({
        db: prisma,
        storage,
        actor: owner,
        familyId: family.id,
        exportId: ownerExport.exportId,
        requestId: "family-export-download-invalidated",
        now: new Date(NOW.getTime() + 2 * HOUR),
      }),
    ).rejects.toMatchObject({ status: 409, code: "EXPORT_INVALIDATED" });
    const invalidatedRow = await prisma.exportJob.findUniqueOrThrow({
      where: { id: ownerExport.exportId },
    });
    expect(invalidatedRow.status).toBe("expired");
    expect(invalidatedRow.invalidatedAt).not.toBeNull();
    expect(invalidatedRow.invalidationReason).toBe("source_changed");
    expect(storage.objects.has(row.artifactKey ?? "")).toBe(false);
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.invalidate, targetId: ownerExport.exportId },
      }),
    ).toBe(1);

    const secondOwnerExport = await createFamilyExportJob({
      db: prisma,
      storage,
      actor: owner,
      familyId: family.id,
      requestId: "family-export-owner-2",
      now: new Date(NOW.getTime() + 3 * HOUR),
    });
    expect(secondOwnerExport.status).toBe("ready");
    const secondDownload = await downloadFamilyExport({
      db: prisma,
      storage,
      actor: owner,
      familyId: family.id,
      exportId: secondOwnerExport.exportId,
      requestId: "family-export-download-2",
      now: new Date(NOW.getTime() + 3 * HOUR),
    });
    const secondManifest = JSON.parse(
      new TextDecoder().decode(readZipEntries(secondDownload.bytes).get("manifest.json")),
    ) as { members: Array<{ nickname: string }> };
    expect(secondManifest.members.map((item) => item.nickname)).toContain(
      `${PREFIX} member B changed`,
    );

    // Role revocation blocks download immediately and audits access_revoked.
    await prisma.membership.update({
      where: { familyId_userId: { familyId: family.id, userId: owner.id } },
      data: { roles: ["family_editor"] },
    });
    await expect(
      downloadFamilyExport({
        db: prisma,
        storage,
        actor: owner,
        familyId: family.id,
        exportId: secondOwnerExport.exportId,
        requestId: "family-export-download-revoked",
        now: new Date(NOW.getTime() + 4 * HOUR),
      }),
    ).rejects.toMatchObject({ status: 403 });
    expect(
      await prisma.auditEvent.count({
        where: {
          action: EXPORT_AUDIT_ACTIONS.deny,
          targetId: secondOwnerExport.exportId,
          reason: "access_revoked",
        },
      }),
    ).toBe(1);
    await prisma.membership.update({
      where: { familyId_userId: { familyId: family.id, userId: owner.id } },
      data: { roles: ["family_owner"] },
    });

    const afterExpiry = new Date(NOW.getTime() + 3 * HOUR + 7 * DAY + HOUR);
    const expiredDetail = await getFamilyExport({
      db: prisma,
      actor: owner,
      familyId: family.id,
      exportId: secondOwnerExport.exportId,
      requestId: "family-export-expiry-detail",
      now: afterExpiry,
    });
    expect(expiredDetail.status).toBe("expired");
    await expect(
      downloadFamilyExport({
        db: prisma,
        storage,
        actor: owner,
        familyId: family.id,
        exportId: secondOwnerExport.exportId,
        requestId: "family-export-expiry-download",
        now: afterExpiry,
      }),
    ).rejects.toMatchObject({ status: 409, code: "EXPORT_EXPIRED" });
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.expire, targetId: secondOwnerExport.exportId },
      }),
    ).toBeGreaterThanOrEqual(1);
  }, 120_000);
});
