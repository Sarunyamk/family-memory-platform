import { randomUUID } from "node:crypto";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Family, Group, Media, Member, PrismaClient, User } from "@/generated/prisma/client";
import { EXPORT_AUDIT_ACTIONS } from "@/domain/constants/exports";
import { TREE_ROOT_SCOPE_KEY_FAMILY, treeRootScopeKeyForGroup } from "@/domain/constants/tree";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import { InMemoryMediaObjectStorage } from "@/server/media/in-memory-media-storage";
import {
  createTreePdfExportJob,
  downloadTreePdfExport,
  getTreePdfExport,
  loadTreePdfModelForScope,
} from "./tree-pdf-export";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const PREFIX = `ittpdf_${Date.now().toString(36).slice(-6)}`;
const NOW = new Date("2027-01-02T00:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const TINY_JPEG_BASE64 =
  "/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAKAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAT/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAABv/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/ALwBkxf/2Q==";
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAICAYAAADA+m62AAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAFklEQVQYlWPQqNjynxjMMKpQA0/wAAC3yrnxEC+yYAAAAABJRU5ErkJggg==";

function countPdfImages(bytes: Uint8Array): Promise<number> {
  return PDFDocument.load(bytes).then(
    (loaded) =>
      loaded.context
        .enumerateIndirectObjects()
        .filter(
          ([, object]) =>
            object instanceof PDFRawStream &&
            object.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"),
        ).length,
  );
}

describe.runIf(runDbTests)("tree PDF export service (integration)", () => {
  let prisma: PrismaClient;
  let storage: InMemoryMediaObjectStorage;
  let viewer: User;
  let owner: User;
  let outsider: User;
  let family: Family;
  let group: Group;
  let member1: Member;
  let member2: Member;
  let member3: Member;
  let member4: Member;
  let member5: Member;
  let member1CardMedia: Media;
  let member2PortraitMedia: Media;
  let member2PreviewStorageKey: string;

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
    await prisma.treeRoot.deleteMany({ where: { familyId: { in: familyIds } } });
    await prisma.group.deleteMany({ where: { familyId: { in: familyIds } } });
    await prisma.relationship.deleteMany({ where: { familyId: { in: familyIds } } });
    await prisma.member.deleteMany({ where: { familyId: { in: familyIds } } });
    await prisma.mediaReference.deleteMany({
      where: { media: { familyId: { in: familyIds } } },
    });
    await prisma.mediaVariant.deleteMany({
      where: { media: { familyId: { in: familyIds } } },
    });
    await prisma.media.deleteMany({ where: { familyId: { in: familyIds } } });
    await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }

  async function createAccount(suffix: string): Promise<User> {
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

  async function seedMember(
    nickname: string,
    createdAt: Date,
    overrides: Partial<Member> = {},
  ): Promise<Member> {
    const birthYear = overrides.birthYear ?? null;
    return prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        nickname,
        birthYear,
        birthYearUnknown: overrides.birthYearUnknown ?? birthYear === null,
        createdAt,
        ...overrides,
      },
    });
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "integration-test-secret-0123456789-abcdef";
    resetServerEnvCacheForTests();
    prisma = getPrisma();
    storage = new InMemoryMediaObjectStorage();
    await cleanup();

    viewer = await createAccount("viewer");
    owner = await createAccount("owner");
    outsider = await createAccount("outsider");
    family = await prisma.family.create({
      data: { id: randomUUID(), name: `${PREFIX} family` },
    });
    group = await prisma.group.create({
      data: { id: randomUUID(), familyId: family.id, name: `${PREFIX} branch` },
    });
    await prisma.membership.create({
      data: { id: randomUUID(), familyId: family.id, userId: viewer.id, roles: ["family_viewer"] },
    });
    await prisma.membership.create({
      data: { id: randomUUID(), familyId: family.id, userId: owner.id, roles: ["family_owner"] },
    });
    member1 = await seedMember("ปู่สมปอง", new Date(NOW.getTime() - 5 * HOUR), { birthYear: 2480 });
    member2 = await seedMember("ย่ามาลี", new Date(NOW.getTime() - 4 * HOUR), { birthYear: 2482 });
    member3 = await seedMember("พ่ออรุณ", new Date(NOW.getTime() - 3 * HOUR), { birthYear: 2505 });
    member4 = await seedMember("อาเพ็ญ", new Date(NOW.getTime() - 2 * HOUR), { birthYear: 2508 });
    member5 = await seedMember("ลูกพี่ลูกน้อง", new Date(NOW.getTime() - 1 * HOUR), {
      birthYear: 2528,
    });
    const partnerFromId = member1.id < member2.id ? member1.id : member2.id;
    const partnerToId = member1.id < member2.id ? member2.id : member1.id;
    await prisma.relationship.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        kind: "partner",
        fromMemberId: partnerFromId,
        toMemberId: partnerToId,
        subtype: "married",
        activeKey: `it-${PREFIX}-partner`,
      },
    });
    for (const [from, to] of [
      [member1, member3],
      [member2, member3],
      [member1, member4],
      [member2, member5],
    ] as const) {
      await prisma.relationship.create({
        data: {
          id: randomUUID(),
          familyId: family.id,
          kind: "parent_child",
          fromMemberId: from.id,
          toMemberId: to.id,
          subtype: "biological",
          activeKey: `it-${PREFIX}-${from.id}-${to.id}`,
        },
      });
    }
    await prisma.treeRoot.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        scopeKey: TREE_ROOT_SCOPE_KEY_FAMILY,
        rootMemberIds: [member1.id],
      },
    });
    await prisma.treeRoot.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        groupId: group.id,
        scopeKey: treeRootScopeKeyForGroup(group.id),
        rootMemberIds: [member3.id],
      },
    });

    const jpegBytes = Buffer.from(TINY_JPEG_BASE64, "base64");
    const pngBytes = Buffer.from(TINY_PNG_BASE64, "base64");
    async function createProfileMedia(input: {
      purpose: "profile_card_image" | "profile_portrait";
      visibility?: "visible" | "hidden";
      consentHold?: boolean;
      mimeType: "image/jpeg" | "image/png";
      byteLength: number;
    }): Promise<Media> {
      return prisma.media.create({
        data: {
          id: randomUUID(),
          familyId: family.id,
          uploaderId: owner.id,
          type: "image",
          purpose: input.purpose,
          status: "ready",
          visibility: input.visibility ?? "visible",
          consentHold: input.consentHold ?? false,
          primaryStorageKey: `media/${PREFIX}/${randomUUID()}/primary`,
          primaryBytes: input.byteLength,
          mimeType: input.mimeType,
          width: 8,
          height: 10,
        },
      });
    }
    async function createMediaVariant(input: {
      mediaId: string;
      kind: "thumbnail" | "preview";
      mimeType: "image/jpeg" | "image/png";
      bytes: Buffer | null;
    }): Promise<string> {
      const storageKey = `media/${PREFIX}/${randomUUID()}/${input.kind}`;
      await prisma.mediaVariant.create({
        data: {
          mediaId: input.mediaId,
          kind: input.kind,
          storageKey,
          mimeType: input.mimeType,
          bytes: input.bytes?.byteLength ?? 10,
          width: 8,
          height: 10,
        },
      });
      if (input.bytes) {
        await storage.putObject({
          key: storageKey,
          body: input.bytes,
          contentType: input.mimeType,
        });
      }
      return storageKey;
    }

    member1CardMedia = await createProfileMedia({
      purpose: "profile_card_image",
      mimeType: "image/jpeg",
      byteLength: jpegBytes.byteLength,
    });
    await createMediaVariant({
      mediaId: member1CardMedia.id,
      kind: "thumbnail",
      mimeType: "image/jpeg",
      bytes: jpegBytes,
    });
    await prisma.member.update({
      where: { id: member1.id },
      data: { cardImageMediaId: member1CardMedia.id },
    });

    member2PortraitMedia = await createProfileMedia({
      purpose: "profile_portrait",
      mimeType: "image/png",
      byteLength: pngBytes.byteLength,
    });
    member2PreviewStorageKey = await createMediaVariant({
      mediaId: member2PortraitMedia.id,
      kind: "preview",
      mimeType: "image/png",
      bytes: pngBytes,
    });
    await prisma.member.update({
      where: { id: member2.id },
      data: { portraitMediaId: member2PortraitMedia.id },
    });

    const hiddenMedia = await createProfileMedia({
      purpose: "profile_portrait",
      visibility: "hidden",
      mimeType: "image/jpeg",
      byteLength: jpegBytes.byteLength,
    });
    await createMediaVariant({
      mediaId: hiddenMedia.id,
      kind: "thumbnail",
      mimeType: "image/jpeg",
      bytes: jpegBytes,
    });
    await prisma.member.update({
      where: { id: member3.id },
      data: { portraitMediaId: hiddenMedia.id },
    });

    const missingObjectMedia = await createProfileMedia({
      purpose: "profile_card_image",
      mimeType: "image/jpeg",
      byteLength: jpegBytes.byteLength,
    });
    await createMediaVariant({
      mediaId: missingObjectMedia.id,
      kind: "thumbnail",
      mimeType: "image/jpeg",
      bytes: null,
    });
    await prisma.member.update({
      where: { id: member4.id },
      data: { cardImageMediaId: missingObjectMedia.id },
    });

    const consentHoldMedia = await createProfileMedia({
      purpose: "profile_portrait",
      consentHold: true,
      mimeType: "image/jpeg",
      byteLength: jpegBytes.byteLength,
    });
    await createMediaVariant({
      mediaId: consentHoldMedia.id,
      kind: "thumbnail",
      mimeType: "image/jpeg",
      bytes: jpegBytes,
    });
    await prisma.member.update({
      where: { id: member5.id },
      data: { portraitMediaId: consentHoldMedia.id },
    });
  });

  afterAll(async () => {
    await cleanup();
  }, 120_000);

  it("builds whole, branch, and generation-range models with scoped membership", async () => {
    const whole = await loadTreePdfModelForScope({
      db: prisma,
      actor: viewer,
      familyId: family.id,
      input: { scope: "whole" },
      now: NOW,
    });
    expect(whole.model.scopeLabel).toBe("ทั้งผัง");
    expect(whole.model.members).toHaveLength(5);
    expect(whole.model.relationships).toHaveLength(5);
    expect(whole.digest).toMatch(/^[0-9a-f]{64}$/);
    const wholeMembersById = new Map(
      whole.model.members.map((member) => [member.memberId, member]),
    );
    expect(wholeMembersById.get(member1.id)?.displayImage).toMatchObject({
      mediaId: member1CardMedia.id,
      mediaRevision: 1,
      mimeType: "image/jpeg",
    });
    expect(wholeMembersById.get(member2.id)?.displayImage).toEqual({
      mediaId: member2PortraitMedia.id,
      mediaRevision: 1,
      storageKey: member2PreviewStorageKey,
      mimeType: "image/png",
    });
    expect(wholeMembersById.get(member3.id)?.displayImage).toBeNull();
    expect(wholeMembersById.get(member4.id)?.displayImage).not.toBeNull();
    expect(wholeMembersById.get(member5.id)?.displayImage).toBeNull();

    const branch = await loadTreePdfModelForScope({
      db: prisma,
      actor: viewer,
      familyId: family.id,
      input: { scope: "branch" },
      now: NOW,
    });
    expect(branch.model.scopeLabel).toBe("สาขา");
    expect(branch.model.members.map((member) => member.memberId).sort()).toEqual(
      [member1.id, member2.id, member3.id, member4.id].sort(),
    );

    const groupBranch = await loadTreePdfModelForScope({
      db: prisma,
      actor: viewer,
      familyId: family.id,
      input: { scope: "branch", rootContext: "group", groupContext: group.id },
      now: NOW,
    });
    expect(groupBranch.model.scopeLabel).toContain(group.name);
    expect(groupBranch.model.members.map((member) => member.memberId)).toEqual([member3.id]);

    const range = await loadTreePdfModelForScope({
      db: prisma,
      actor: viewer,
      familyId: family.id,
      input: { scope: "generation_range", generationFrom: 2, generationTo: 2 },
      now: NOW,
    });
    expect(range.model.scopeLabel).toContain("ช่วงรุ่น");
    expect(range.model.members).toHaveLength(3);
    expect(range.model.members.every((member) => member.effectiveGeneration === 2)).toBe(true);
    expect(range.model.layout.rowCount).toBe(1);
    expect(range.model.layout.padding).toBe(48);

    await expect(
      loadTreePdfModelForScope({
        db: prisma,
        actor: viewer,
        familyId: family.id,
        input: { scope: "branch", rootContext: "group", groupContext: randomUUID() },
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      loadTreePdfModelForScope({
        db: prisma,
        actor: outsider,
        familyId: family.id,
        input: { scope: "whole" },
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404 });
  }, 120_000);

  it("creates, lists, downloads, invalidates, and revokes viewer tree PDF exports", async () => {
    const first = await createTreePdfExportJob({
      db: prisma,
      storage,
      actor: viewer,
      familyId: family.id,
      input: { scope: "whole" },
      requestId: "tree-pdf-create-1",
      now: NOW,
    });
    expect(first.status).toBe("ready");
    expect(first.kind).toBe("tree_pdf");
    expect(first.format).toBe("pdf");
    expect(first.familyId).toBe(family.id);
    expect(first.fileSize).toBeGreaterThan(2_000);

    const row = await prisma.exportJob.findUniqueOrThrow({ where: { id: first.exportId } });
    expect(row.artifactKey).toBe(`exports/family/${family.id}/${first.exportId}/tree.pdf`);
    expect(row.sourceDigest).toMatch(/^[0-9a-f]{64}$/);
    expect(row.options).toEqual({ scope: "whole" });
    const stored = await storage.getObject({
      key: row.artifactKey ?? "",
      maxBytes: 50 * 1024 * 1024,
    });
    expect(new TextDecoder().decode(stored.body.slice(0, 5))).toBe("%PDF-");
    expect(await countPdfImages(stored.body)).toBe(2);
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.create, targetId: first.exportId },
      }),
    ).toBe(1);

    await expect(
      createTreePdfExportJob({
        db: prisma,
        storage,
        actor: viewer,
        familyId: family.id,
        input: { scope: "branch" },
        requestId: "tree-pdf-create-2",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 409 });

    const detail = await getTreePdfExport({
      db: prisma,
      actor: viewer,
      familyId: family.id,
      exportId: first.exportId,
      requestId: "tree-pdf-detail",
      now: NOW,
    });
    expect(detail.exportId).toBe(first.exportId);
    await expect(
      getTreePdfExport({
        db: prisma,
        actor: owner,
        familyId: family.id,
        exportId: first.exportId,
        requestId: "tree-pdf-detail-other",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      createTreePdfExportJob({
        db: prisma,
        storage,
        actor: outsider,
        familyId: family.id,
        input: { scope: "whole" },
        requestId: "tree-pdf-outsider",
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404 });

    const downloaded = await downloadTreePdfExport({
      db: prisma,
      storage,
      actor: viewer,
      familyId: family.id,
      exportId: first.exportId,
      requestId: "tree-pdf-download",
      now: NOW,
    });
    expect(downloaded.contentType).toBe("application/pdf");
    expect(downloaded.filename).toBe(`our-roots-tree-export-${first.exportId}.pdf`);
    expect(new TextDecoder().decode(downloaded.bytes.slice(0, 5))).toBe("%PDF-");
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.download, targetId: first.exportId },
      }),
    ).toBe(1);

    // Source change invalidates the artifact and removes it from storage.
    await prisma.member.update({
      where: { id: member3.id },
      data: { nickname: "พ่ออรุณ (แก้ชื่อ)" },
    });
    await expect(
      downloadTreePdfExport({
        db: prisma,
        storage,
        actor: viewer,
        familyId: family.id,
        exportId: first.exportId,
        requestId: "tree-pdf-download-stale",
        now: new Date(NOW.getTime() + HOUR),
      }),
    ).rejects.toMatchObject({ status: 409, code: "EXPORT_INVALIDATED" });
    const invalidatedRow = await prisma.exportJob.findUniqueOrThrow({
      where: { id: first.exportId },
    });
    expect(invalidatedRow.status).toBe("expired");
    expect(invalidatedRow.invalidationReason).toBe("source_changed");
    expect(invalidatedRow.artifactKey).toBeNull();
    expect(
      await prisma.auditEvent.count({
        where: { action: EXPORT_AUDIT_ACTIONS.invalidate, targetId: first.exportId },
      }),
    ).toBe(1);

    // Active slot is free again after invalidation; revoking membership blocks download + audits.
    const second = await createTreePdfExportJob({
      db: prisma,
      storage,
      actor: viewer,
      familyId: family.id,
      input: { scope: "generation_range", generationFrom: 1, generationTo: 1 },
      requestId: "tree-pdf-create-3",
      now: new Date(NOW.getTime() + 2 * HOUR),
    });
    expect(second.status).toBe("ready");
    const secondDownload = await downloadTreePdfExport({
      db: prisma,
      storage,
      actor: viewer,
      familyId: family.id,
      exportId: second.exportId,
      requestId: "tree-pdf-download-second",
      now: new Date(NOW.getTime() + 2 * HOUR),
    });
    expect(secondDownload.contentType).toBe("application/pdf");
    expect(new TextDecoder().decode(secondDownload.bytes.slice(0, 5))).toBe("%PDF-");
    expect(await countPdfImages(secondDownload.bytes)).toBe(2);

    // Changing the selected profile image invalidates an existing export.
    await prisma.member.update({
      where: { id: member1.id },
      data: { cardImageMediaId: null },
    });
    await expect(
      downloadTreePdfExport({
        db: prisma,
        storage,
        actor: viewer,
        familyId: family.id,
        exportId: second.exportId,
        requestId: "tree-pdf-download-image-stale",
        now: new Date(NOW.getTime() + 3 * HOUR),
      }),
    ).rejects.toMatchObject({ status: 409, code: "EXPORT_INVALIDATED" });
    const secondInvalidated = await prisma.exportJob.findUniqueOrThrow({
      where: { id: second.exportId },
    });
    expect(secondInvalidated.status).toBe("expired");
    expect(secondInvalidated.invalidationReason).toBe("source_changed");

    await prisma.membership.deleteMany({ where: { userId: viewer.id, familyId: family.id } });
    await expect(
      downloadTreePdfExport({
        db: prisma,
        storage,
        actor: viewer,
        familyId: family.id,
        exportId: second.exportId,
        requestId: "tree-pdf-download-revoked",
        now: new Date(NOW.getTime() + 2 * HOUR),
      }),
    ).rejects.toMatchObject({ status: 404 });
    expect(
      await prisma.auditEvent.count({
        where: {
          action: EXPORT_AUDIT_ACTIONS.deny,
          targetId: second.exportId,
          reason: "access_revoked",
        },
      }),
    ).toBe(1);
  }, 120_000);
});
