import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { POST as issueFamilyInvitationRoute } from "@/app/api/families/[familyId]/invitations/route";
import { POST as inspectInvitationRoute } from "@/app/api/auth/invitations/inspect/route";
import { POST as redeemInvitationRoute } from "@/app/api/auth/invitations/redeem/route";
import {
  GET as listMembersRoute,
  POST as createMemberRoute,
} from "@/app/api/families/[familyId]/members/route";
import { DELETE as removeMembershipRoute } from "@/app/api/families/[familyId]/memberships/[userId]/route";
import {
  DELETE as deleteMemberRoute,
  GET as getMemberRoute,
  PATCH as updateMemberRoute,
} from "@/app/api/families/[familyId]/members/[memberId]/route";
import { POST as restoreMemberRoute } from "@/app/api/families/[familyId]/members/[memberId]/restore/route";
import {
  DELETE as clearMemberImageRoute,
  PUT as setMemberImageRoute,
} from "@/app/api/families/[familyId]/members/[memberId]/images/[imageKind]/route";
import {
  GET as listHelpersRoute,
  POST as addHelperRoute,
} from "@/app/api/families/[familyId]/members/[memberId]/helpers/route";
import { DELETE as removeHelperRoute } from "@/app/api/families/[familyId]/members/[memberId]/helpers/[userId]/route";
import { POST as confirmHelpersRoute } from "@/app/api/families/[familyId]/members/[memberId]/helpers/confirm/route";
import { PUT as setCustodianRoute } from "@/app/api/families/[familyId]/members/[memberId]/custodian/route";
import { PATCH as setGenerationRoute } from "@/app/api/families/[familyId]/members/[memberId]/generation/route";
import { GET as readLifeBookRoute } from "@/app/api/families/[familyId]/members/[memberId]/life-book/route";
import { POST as initiateMemberMediaUploadRoute } from "@/app/api/families/[familyId]/members/[memberId]/media-uploads/route";
import { POST as completeMediaUploadRoute } from "@/app/api/families/[familyId]/media-uploads/[uploadId]/complete/route";
import { POST as createRelationshipRoute } from "@/app/api/families/[familyId]/relationships/route";
import {
  DELETE as deleteRelationshipRoute,
  PATCH as updateRelationshipRoute,
} from "@/app/api/families/[familyId]/relationships/[relationshipId]/route";
import { POST as restoreRelationshipRoute } from "@/app/api/families/[familyId]/relationships/[relationshipId]/restore/route";
import { PUT as setSiblingOrderRoute } from "@/app/api/families/[familyId]/sibling-orders/[parentSetKey]/route";
import { PUT as setFamilyTreeRootRoute } from "@/app/api/families/[familyId]/tree/root/route";
import { PUT as setGroupTreeRootRoute } from "@/app/api/families/[familyId]/groups/[groupId]/tree/root/route";
import { MEMBER_AUDIT_ACTIONS, MEMBER_IMAGE_REFERENCE_BY_KIND } from "@/domain/constants/members";
import { buildParentSetKey } from "@/domain/tree/sibling-order";
import { resetAuthCacheForTests } from "@/server/auth/config";
import { handleAuthRequest } from "@/server/auth/handler";
import { getPrisma } from "@/server/db/prisma";
import { applyTestCsrfHeaders } from "@/server/http/csrf-test-headers";
import { resetServerEnvCacheForTests } from "@/server/env";
import { InMemoryMediaObjectStorage } from "@/server/media/in-memory-media-storage";
import {
  resetMediaObjectStorageProvider,
  setMediaObjectStorageForTests,
} from "@/server/media/media-object-storage-provider";
import {
  setLifeBookMemoryResolverForTests,
  type LifeBookMemoryResolver,
} from "@/server/members/life-book";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const TEST_SECRET = "integration-test-secret-0123456789-abcdef";
const TEST_PASSPHRASE = "MemberTreeTest2026!";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `it08${RUN_ID}`;

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.106.${((ipCounter - 1) % 200) + 1}`;
}

let keySeq = 0;
function nextKey(): string {
  keySeq += 1;
  return `idem-it08-${RUN_ID}-${String(keySeq).padStart(20, "0")}`;
}

type Envelope<T = Record<string, unknown>> = {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    fieldErrors?: Array<{ field: string; code: string }>;
    details?: Record<string, unknown>;
  };
  requestId: string;
};

type RequestOptions = {
  cookie?: string;
  idempotencyKey?: string | null;
  body?: unknown;
};

function buildRequest(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  options: RequestOptions = {},
): Request {
  const headers = new Headers();
  if (method !== "GET") headers.set("origin", BASE);
  if (options.cookie) headers.set("cookie", options.cookie);
  headers.set("x-forwarded-for", nextIp());
  applyTestCsrfHeaders(headers, method);
  if (method !== "GET" && options.idempotencyKey !== null) {
    headers.set("idempotency-key", options.idempotencyKey ?? nextKey());
  }
  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(options.body);
  }
  return new Request(`${BASE}${path}`, { method, headers, body });
}

async function readEnvelope<T = Record<string, unknown>>(response: Response): Promise<Envelope<T>> {
  return (await response.json()) as Envelope<T>;
}

async function makeImageBuffer(): Promise<Buffer> {
  const width = 240;
  const height = 180;
  const raw = Buffer.alloc(width * height * 3);
  let seed = 123456789;
  for (let i = 0; i < width * height; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const offset = i * 3;
    raw[offset] = (seed >>> 24) & 0xff;
    raw[offset + 1] = (seed >>> 16) & 0xff;
    raw[offset + 2] = (seed >>> 8) & 0xff;
  }
  return sharp(raw, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 86 })
    .toBuffer();
}

type MemberView = {
  memberId: string;
  familyId: string;
  nickname: string;
  alias: string | null;
  birthYear: number | null;
  birthYearUnknown: boolean;
  birthMonth: number | null;
  birthDay: number | null;
  deathYear: number | null;
  lifeStatus: string;
  bio: string | null;
  portrait: { mediaId: string | null; placeholder: boolean; reason: string | null } | null;
  cardImage: { mediaId: string | null; placeholder: boolean; reason: string | null } | null;
  displayImage: { source: string; mediaId: string | null };
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  generationConflict: boolean;
  ownerLinked: boolean;
  profileRevision: number;
  custodyRevision: number;
};

type RelationshipView = {
  relationshipId: string;
  kind: string;
  fromMemberId: string;
  toMemberId: string;
  subtype: string;
  roleLabel: string | null;
  startedYear: number | null;
  endedYear: number | null;
};

describe.runIf(runDbTests)(
  "members, profile custody, relationships, tree and life book (IT-008 integration)",
  () => {
    let prisma: PrismaClient;
    let storage: InMemoryMediaObjectStorage;
    let imageBytes: Buffer;

    let saUserId = "";
    let ownerId = "";
    let editorId = "";
    let editor2Id = "";
    let viewerId = "";
    let outsiderId = "";
    let groupOwnerId = "";
    let saCookie = "";
    let ownerCookie = "";
    let editorCookie = "";
    let editor2Cookie = "";
    let viewerCookie = "";
    let outsiderCookie = "";
    let groupOwnerCookie = "";
    let familyAId = "";
    let familyBId = "";
    let groupId = "";

    async function createCredentialUser(username: string): Promise<string> {
      const passwordHash = await hashPassword(TEST_PASSPHRASE);
      const userId = randomUUID();
      await prisma.user.create({
        data: {
          id: userId,
          name: username,
          email: `${username}@local.invalid`,
          emailVerified: false,
          username,
          displayUsername: username,
          status: "active",
          accountRevision: 1,
        },
      });
      await prisma.account.create({
        data: { userId, accountId: userId, providerId: "credential", password: passwordHash },
      });
      return userId;
    }

    async function signIn(username: string): Promise<string> {
      const response = await handleAuthRequest(
        buildRequest("POST", "/api/auth/sign-in/username", {
          body: { username, password: TEST_PASSPHRASE, rememberMe: false },
        }),
      );
      expect(response.status).toBe(200);
      const cookie = response.headers.getSetCookie().find((item) => item.startsWith("or_session="));
      if (!cookie) throw new Error("Expected or_session cookie");
      return cookie.split(";")[0] ?? "";
    }

    async function withSuperAdmin<T>(fn: () => Promise<T>): Promise<T> {
      await prisma.user.update({
        where: { id: saUserId },
        data: { platformRole: "platform_super_admin" },
      });
      try {
        return await fn();
      } finally {
        await prisma.user.update({
          where: { id: saUserId },
          data: { platformRole: null },
        });
      }
    }

    async function refreshSessions(
      which: Array<"owner" | "editor" | "editor2" | "viewer" | "groupOwner" | "sa">,
    ): Promise<void> {
      for (const role of which) {
        if (role === "owner") ownerCookie = await signIn(`${PREFIX}_owner`);
        if (role === "editor") editorCookie = await signIn(`${PREFIX}_editor`);
        if (role === "editor2") editor2Cookie = await signIn(`${PREFIX}_editor2`);
        if (role === "viewer") viewerCookie = await signIn(`${PREFIX}_viewer`);
        if (role === "groupOwner") groupOwnerCookie = await signIn(`${PREFIX}_groupowner`);
        if (role === "sa") saCookie = await signIn(`${PREFIX}_sa`);
      }
    }

    async function createFamilyDirect(name: string, ownerUserId: string): Promise<string> {
      const family = await prisma.family.create({ data: { name, timezone: "Asia/Bangkok" } });
      await prisma.membership.create({
        data: { familyId: family.id, userId: ownerUserId, roles: ["family_owner"] },
      });
      return family.id;
    }

    async function cleanupTestData(): Promise<void> {
      const users = await prisma.user.findMany({
        where: { username: { startsWith: "it08" } },
        select: { id: true },
      });
      const userIds = users.map((user) => user.id);
      const families = await prisma.family.findMany({
        where: { name: { startsWith: "it08" } },
        select: { id: true },
      });
      const familyIds = families.map((family) => family.id);
      const media = await prisma.media.findMany({
        where: {
          OR: [
            ...(familyIds.length > 0 ? [{ familyId: { in: familyIds } }] : []),
            ...(userIds.length > 0 ? [{ uploaderId: { in: userIds } }] : []),
          ],
        },
        select: { id: true },
      });
      const mediaIds = media.map((item) => item.id);
      if (familyIds.length > 0) {
        await prisma.treeRoot.deleteMany({ where: { familyId: { in: familyIds } } });
        await prisma.siblingOrder.deleteMany({ where: { familyId: { in: familyIds } } });
        await prisma.relationship.deleteMany({ where: { familyId: { in: familyIds } } });
        await prisma.member.deleteMany({ where: { familyId: { in: familyIds } } });
        await prisma.invitation.deleteMany({ where: { familyId: { in: familyIds } } });
      }
      if (mediaIds.length > 0) {
        await prisma.mediaReference.deleteMany({ where: { mediaId: { in: mediaIds } } });
        await prisma.mediaVariant.deleteMany({ where: { mediaId: { in: mediaIds } } });
      }
      await prisma.mediaUpload.deleteMany({
        where: {
          OR: [
            ...(familyIds.length > 0 ? [{ familyId: { in: familyIds } }] : []),
            ...(userIds.length > 0 ? [{ uploaderId: { in: userIds } }] : []),
          ],
        },
      });
      if (mediaIds.length > 0) await prisma.media.deleteMany({ where: { id: { in: mediaIds } } });
      if (familyIds.length > 0) {
        await prisma.quotaRequest.deleteMany({ where: { familyId: { in: familyIds } } });
        await prisma.quota.deleteMany({ where: { familyId: { in: familyIds } } });
        await prisma.storageReservation.deleteMany({ where: { familyId: { in: familyIds } } });
        await prisma.storagePool.deleteMany({ where: { familyId: { in: familyIds } } });
        await prisma.capabilityOverride.deleteMany({ where: { familyId: { in: familyIds } } });
      }
      if (userIds.length > 0) {
        await prisma.idempotencyRecord.deleteMany({
          where: { actorScope: { in: userIds.map((id) => `user:${id}`) } },
        });
        await prisma.creationGrant.deleteMany({
          where: { OR: [{ issuedByUserId: { in: userIds } }, { issuedToUserId: { in: userIds } }] },
        });
        await prisma.membership.deleteMany({ where: { userId: { in: userIds } } });
      }
      if (familyIds.length > 0)
        await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
      if (userIds.length > 0) await prisma.user.deleteMany({ where: { id: { in: userIds } } });
      await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.106." } } });
    }

    async function familyTreeRevision(familyId: string = familyAId): Promise<number> {
      const family = await prisma.family.findUniqueOrThrow({
        where: { id: familyId },
        select: { treeRevision: true },
      });
      return family.treeRevision;
    }

    async function createMemberApi(
      cookie: string,
      body: Record<string, unknown>,
    ): Promise<{ member: MemberView; treeRevision: number }> {
      const requestBody =
        typeof body.birthYear === "number" && body.birthMonth === undefined
          ? { ...body, birthMonth: 1 }
          : body;
      const response = await createMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members`, {
          cookie,
          body: requestBody,
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(response.status).toBe(201);
      const envelope = await readEnvelope<MemberView & { treeRevision: number }>(response);
      if (!envelope.data) throw new Error("Missing created member");
      return { member: envelope.data, treeRevision: envelope.data.treeRevision };
    }

    async function createRelationshipApi(
      cookie: string,
      body: Record<string, unknown>,
    ): Promise<{
      status: number;
      envelope: Envelope<{
        relationship: RelationshipView;
        warnings: string[];
        treeRevision: number;
      }>;
    }> {
      const response = await createRelationshipRoute(
        buildRequest("POST", `/api/families/${familyAId}/relationships`, { cookie, body }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      return { status: response.status, envelope: await readEnvelope(response) };
    }

    beforeAll(async () => {
      process.env.NEXT_PUBLIC_APP_URL = BASE;
      process.env.BETTER_AUTH_SECRET = TEST_SECRET;
      delete process.env.SYSTEM_STORAGE_CAP_BYTES;
      resetServerEnvCacheForTests();
      resetAuthCacheForTests();
      prisma = getPrisma();
      storage = new InMemoryMediaObjectStorage();
      setMediaObjectStorageForTests(storage);
      await cleanupTestData();
      imageBytes = await makeImageBuffer();

      saUserId = await createCredentialUser(`${PREFIX}_sa`);
      ownerId = await createCredentialUser(`${PREFIX}_owner`);
      editorId = await createCredentialUser(`${PREFIX}_editor`);
      editor2Id = await createCredentialUser(`${PREFIX}_editor2`);
      viewerId = await createCredentialUser(`${PREFIX}_viewer`);
      outsiderId = await createCredentialUser(`${PREFIX}_outsider`);
      groupOwnerId = await createCredentialUser(`${PREFIX}_groupowner`);
      familyAId = await createFamilyDirect(`${PREFIX} Family A`, ownerId);
      familyBId = await createFamilyDirect(`${PREFIX} Family B`, outsiderId);
      await prisma.membership.create({
        data: { familyId: familyAId, userId: editorId, roles: ["family_editor"] },
      });
      await prisma.membership.create({
        data: { familyId: familyAId, userId: editor2Id, roles: ["family_editor"] },
      });
      await prisma.membership.create({
        data: { familyId: familyBId, userId: editor2Id, roles: ["family_viewer"] },
      });
      await prisma.membership.create({
        data: { familyId: familyAId, userId: viewerId, roles: ["family_viewer"] },
      });
      const group = await prisma.group.create({
        data: { familyId: familyAId, name: `${PREFIX} Group`, description: "test group" },
      });
      groupId = group.id;
      await prisma.membership.create({
        data: { familyId: familyAId, userId: groupOwnerId, roles: ["family_viewer"] },
      });
      await prisma.groupMembership.create({
        data: { groupId, userId: groupOwnerId, roles: ["group_owner"] },
      });

      saCookie = await signIn(`${PREFIX}_sa`);
      ownerCookie = await signIn(`${PREFIX}_owner`);
      editorCookie = await signIn(`${PREFIX}_editor`);
      editor2Cookie = await signIn(`${PREFIX}_editor2`);
      viewerCookie = await signIn(`${PREFIX}_viewer`);
      outsiderCookie = await signIn(`${PREFIX}_outsider`);
      groupOwnerCookie = await signIn(`${PREFIX}_groupowner`);
    }, 300_000);

    beforeEach(() => {
      storage.objects.clear();
    });

    afterAll(async () => {
      setLifeBookMemoryResolverForTests(null);
      await cleanupTestData();
      resetMediaObjectStorageProvider();
      resetAuthCacheForTests();
      resetServerEnvCacheForTests();
      await prisma.$disconnect();
    }, 300_000);

    it("manages Member profiles, helpers, custodian, images, soft delete/restore, and blind grants", async () => {
      // Only graph.manage (Editor/FO/SA) may create Members; viewer and group-only roles are denied.
      const viewerCreate = await createMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members`, {
          cookie: viewerCookie,
          body: { nickname: "ไม่มีสิทธิ์", birthYearUnknown: true },
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(viewerCreate.status).toBe(403);
      const groupOwnerCreate = await createMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members`, {
          cookie: groupOwnerCookie,
          body: { nickname: "ไม่มีสิทธิ์กลุ่ม", birthYearUnknown: true },
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(groupOwnerCreate.status).toBe(403);
      const outsiderRead = await listMembersRoute(
        buildRequest("GET", `/api/families/${familyAId}/members`, { cookie: outsiderCookie }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(outsiderRead.status).toBe(404);
      const missingBirth = await createMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members`, {
          cookie: editorCookie,
          body: { nickname: "ไม่ระบุปีเกิด" },
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(missingBirth.status).toBe(422);

      const created = await createMemberApi(editorCookie, {
        nickname: "สมชาย",
        alias: "ชายใหญ่",
        birthYear: 2500,
        birthMonth: 5,
        birthDay: 12,
        deathYear: 2580,
        lifeStatus: "deceased",
        occupation: "เกษตรกร",
        bio: "ชอบทำสวน",
      });
      const member = created.member;
      expect(member).toMatchObject({
        nickname: "สมชาย",
        alias: "ชายใหญ่",
        birthYear: 2500,
        birthYearUnknown: false,
        birthMonth: 5,
        birthDay: 12,
        deathYear: 2580,
        lifeStatus: "deceased",
        bio: "ชอบทำสวน",
        effectiveGeneration: 1,
        computedGeneration: 1,
        hasOverride: false,
        ownerLinked: false,
        profileRevision: 1,
        custodyRevision: 1,
      });
      expect(JSON.stringify(member)).not.toMatch(/email|ownerUserId|custodianUserId/);
      let treeRevision = created.treeRevision;

      // Duplicate nickname requires explicit confirmation, then both records remain.
      const duplicateBlocked = await createMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members`, {
          cookie: editorCookie,
          body: { nickname: "สมชาย", birthYear: 2501, birthMonth: 1 },
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(duplicateBlocked.status).toBe(409);
      expect((await readEnvelope(duplicateBlocked)).error?.code).toBe(
        "DUPLICATE_NICKNAME_CONFIRM_REQUIRED",
      );
      const duplicateConfirmed = await createMemberApi(editorCookie, {
        nickname: "สมชาย",
        birthYear: 2501,
        confirmDuplicateNickname: true,
      });
      treeRevision = duplicateConfirmed.treeRevision;

      // SA can create a Member without Family membership; no custodian until assigned.
      const saCreated = await withSuperAdmin(() =>
        createMemberApi(saCookie, {
          nickname: "สมาชิกโดยผู้ดูแลระบบ",
          birthYearUnknown: true,
        }),
      );
      treeRevision = saCreated.treeRevision;
      expect(saCreated.member.ownerLinked).toBe(false);

      // Family Owner role alone cannot edit profile fields.
      const ownerProfilePatch = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: ownerCookie,
          body: { nickname: "ห้ามแก้", expectedProfileRevision: 1 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(ownerProfilePatch.status).toBe(403);
      const viewerProfilePatch = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: viewerCookie,
          body: { nickname: "ห้ามแก้", expectedProfileRevision: 1 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(viewerProfilePatch.status).toBe(403);

      // Custodian (creator before an owner is linked) edits profile and switches to explicit unknown year.
      const patchedResponse = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: editorCookie,
          body: {
            nickname: "สมชายใหม่",
            bio: null,
            birthYearUnknown: true,
            expectedProfileRevision: 1,
          },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(patchedResponse.status).toBe(200);
      const patched = (await readEnvelope<MemberView>(patchedResponse)).data;
      expect(patched).toMatchObject({
        nickname: "สมชายใหม่",
        bio: null,
        birthYear: null,
        birthYearUnknown: true,
        profileRevision: 2,
      });
      const stalePatch = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: editorCookie,
          body: { nickname: "เก่า", expectedProfileRevision: 1 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(stalePatch.status).toBe(409);
      expect((await readEnvelope(stalePatch)).error?.code).toBe("REVISION_CONFLICT");
      const invalidBirthPatch = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: editorCookie,
          body: { birthYear: null, expectedProfileRevision: 2 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(invalidBirthPatch.status).toBe(422);

      // Helpers: custodian adds a Family member; helpers edit profile but helper list is scope-limited.
      const addHelperResponse = await addHelperRoute(
        buildRequest("POST", `/api/families/${familyAId}/members/${member.memberId}/helpers`, {
          cookie: editorCookie,
          body: { userId: viewerId, expectedCustodyRevision: 1 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(addHelperResponse.status).toBe(201);
      expect(
        (await readEnvelope<{ custodyRevision: number }>(addHelperResponse)).data?.custodyRevision,
      ).toBe(2);
      const helperAgain = await addHelperRoute(
        buildRequest("POST", `/api/families/${familyAId}/members/${member.memberId}/helpers`, {
          cookie: editorCookie,
          body: { userId: viewerId, expectedCustodyRevision: 2 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(helperAgain.status).toBe(201);
      const addOutsiderHelper = await addHelperRoute(
        buildRequest("POST", `/api/families/${familyAId}/members/${member.memberId}/helpers`, {
          cookie: editorCookie,
          body: { userId: outsiderId, expectedCustodyRevision: 2 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(addOutsiderHelper.status).toBe(422);
      const helperPatchResponse = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: viewerCookie,
          body: { occupation: "ชาวสวน", expectedProfileRevision: 2 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(helperPatchResponse.status).toBe(200);
      expect((await readEnvelope<MemberView>(helperPatchResponse)).data?.profileRevision).toBe(3);
      const foHelperList = await listHelpersRoute(
        buildRequest("GET", `/api/families/${familyAId}/members/${member.memberId}/helpers`, {
          cookie: ownerCookie,
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(foHelperList.status).toBe(403);
      const helperList = await listHelpersRoute(
        buildRequest("GET", `/api/families/${familyAId}/members/${member.memberId}/helpers`, {
          cookie: viewerCookie,
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(helperList.status).toBe(200);
      const helperListData = (
        await readEnvelope<{ helpers: Array<{ userId: string; status: string }> }>(helperList)
      ).data;
      expect(helperListData?.helpers).toEqual([
        expect.objectContaining({ userId: viewerId, status: "active" }),
      ]);
      const removeHelperResponse = await removeHelperRoute(
        buildRequest(
          "DELETE",
          `/api/families/${familyAId}/members/${member.memberId}/helpers/${viewerId}`,
          { cookie: editorCookie, body: { expectedCustodyRevision: 2 } },
        ),
        {
          params: Promise.resolve({
            familyId: familyAId,
            memberId: member.memberId,
            userId: viewerId,
          }),
        },
      );
      expect(removeHelperResponse.status).toBe(200);
      expect(
        (await readEnvelope<{ custodyRevision: number }>(removeHelperResponse)).data
          ?.custodyRevision,
      ).toBe(3);

      // Custodian reassignment is SA-only and only while no owner is linked.
      const ownerCustodianAttempt = await setCustodianRoute(
        buildRequest("PUT", `/api/families/${familyAId}/members/${member.memberId}/custodian`, {
          cookie: ownerCookie,
          body: { userId: viewerId, expectedCustodyRevision: 3 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(ownerCustodianAttempt.status).toBe(403);
      const saCustodianSet = await withSuperAdmin(() =>
        setCustodianRoute(
          buildRequest("PUT", `/api/families/${familyAId}/members/${member.memberId}/custodian`, {
            cookie: saCookie,
            body: { userId: viewerId, expectedCustodyRevision: 3 },
          }),
          { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
        ),
      );
      expect(saCustodianSet.status).toBe(200);
      expect(
        (await readEnvelope<{ custodianUserId: string; custodyRevision: number }>(saCustodianSet))
          .data,
      ).toMatchObject({
        custodianUserId: viewerId,
        custodyRevision: 4,
      });
      const oldCustodianPatch = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: editorCookie,
          body: { occupation: "ห้ามแก้", expectedProfileRevision: 3 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(oldCustodianPatch.status).toBe(403);

      // Profile image media flow: member-context upload -> complete -> attach -> hide placeholder -> clear.
      const initiateResponse = await initiateMemberMediaUploadRoute(
        buildRequest(
          "POST",
          `/api/families/${familyAId}/members/${member.memberId}/media-uploads`,
          {
            cookie: viewerCookie,
            body: {
              purpose: "profile_portrait",
              declaredByteSize: 100_000,
              declaredMimeType: "image/jpeg",
              consentAttestation: true,
              aiGenerated: false,
            },
          },
        ),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(initiateResponse.status).toBe(201);
      const initiated = (
        await readEnvelope<{ uploadId: string; uploadAuthorization: { url: string } }>(
          initiateResponse,
        )
      ).data;
      if (!initiated) throw new Error("Missing upload");
      const tempKey = storage.putAtUploadUrl(
        initiated.uploadAuthorization.url,
        imageBytes,
        "image/jpeg",
      );
      const completeResponse = await completeMediaUploadRoute(
        buildRequest(
          "POST",
          `/api/families/${familyAId}/media-uploads/${initiated.uploadId}/complete`,
          {
            cookie: viewerCookie,
            idempotencyKey: nextKey(),
          },
        ),
        { params: Promise.resolve({ familyId: familyAId, uploadId: initiated.uploadId }) },
      );
      expect(completeResponse.status).toBe(201);
      const mediaId = (await readEnvelope<{ mediaId: string }>(completeResponse)).data?.mediaId;
      if (!mediaId) throw new Error("Missing media");
      expect(storage.objects.has(tempKey)).toBe(false);

      const foSetImage = await setMemberImageRoute(
        buildRequest(
          "PUT",
          `/api/families/${familyAId}/members/${member.memberId}/images/portrait`,
          {
            cookie: ownerCookie,
            body: { mediaId, expectedProfileRevision: 3 },
          },
        ),
        {
          params: Promise.resolve({
            familyId: familyAId,
            memberId: member.memberId,
            imageKind: "portrait",
          }),
        },
      );
      expect(foSetImage.status).toBe(403);
      const setImageResponse = await setMemberImageRoute(
        buildRequest(
          "PUT",
          `/api/families/${familyAId}/members/${member.memberId}/images/portrait`,
          {
            cookie: viewerCookie,
            body: { mediaId, expectedProfileRevision: 3 },
          },
        ),
        {
          params: Promise.resolve({
            familyId: familyAId,
            memberId: member.memberId,
            imageKind: "portrait",
          }),
        },
      );
      expect(setImageResponse.status).toBe(200);
      expect(
        (await readEnvelope<{ profileRevision: number; mediaId: string }>(setImageResponse)).data,
      ).toMatchObject({
        profileRevision: 4,
        mediaId,
      });
      const reference = await prisma.mediaReference.findFirst({
        where: {
          mediaId,
          ownerType: MEMBER_IMAGE_REFERENCE_BY_KIND.portrait.ownerType,
          ownerId: member.memberId,
        },
      });
      expect(reference).not.toBeNull();
      const memberWithPortrait = await getMemberRoute(
        buildRequest("GET", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: viewerCookie,
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      const memberWithPortraitEnvelope = await readEnvelope<MemberView>(memberWithPortrait);
      expect(memberWithPortraitEnvelope.data?.portrait).toEqual({
        mediaId,
        placeholder: false,
        reason: null,
      });
      expect(memberWithPortraitEnvelope.data?.displayImage).toEqual({
        source: "portrait",
        mediaId,
      });

      await prisma.media.update({ where: { id: mediaId }, data: { visibility: "hidden" } });
      const hiddenMemberResponse = await getMemberRoute(
        buildRequest("GET", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: viewerCookie,
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect((await readEnvelope<MemberView>(hiddenMemberResponse)).data?.portrait).toEqual({
        mediaId: null,
        placeholder: true,
        reason: "hidden",
      });
      await prisma.media.update({ where: { id: mediaId }, data: { visibility: "visible" } });

      const clearImageResponse = await clearMemberImageRoute(
        buildRequest(
          "DELETE",
          `/api/families/${familyAId}/members/${member.memberId}/images/portrait`,
          {
            cookie: viewerCookie,
            body: { expectedProfileRevision: 4 },
          },
        ),
        {
          params: Promise.resolve({
            familyId: familyAId,
            memberId: member.memberId,
            imageKind: "portrait",
          }),
        },
      );
      expect(clearImageResponse.status).toBe(200);
      expect(
        (await readEnvelope<{ profileRevision: number }>(clearImageResponse)).data?.profileRevision,
      ).toBe(5);
      expect(await prisma.mediaReference.count({ where: { ownerId: member.memberId } })).toBe(0);

      // Member list/search filters, hides deleted rows, and never returns account info.
      const searchResponse = await listMembersRoute(
        buildRequest(
          "GET",
          `/api/families/${familyAId}/members?query=${encodeURIComponent("สมชาย")}`,
          {
            cookie: viewerCookie,
          },
        ),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(searchResponse.status).toBe(200);
      const searchEnvelope = await readEnvelope<{
        members: MemberView[];
        pageInfo: { hasMore: boolean };
      }>(searchResponse);
      expect(searchEnvelope.data?.members.length).toBeGreaterThanOrEqual(2);
      expect(JSON.stringify(searchEnvelope.data)).not.toContain("local.invalid");
      const generationFilter = await listMembersRoute(
        buildRequest("GET", `/api/families/${familyAId}/members?generation=1&lifeStatus=living`, {
          cookie: viewerCookie,
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(generationFilter.status).toBe(200);
      const invalidQuery = await listMembersRoute(
        buildRequest("GET", `/api/families/${familyAId}/members?unknown=1`, {
          cookie: viewerCookie,
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(invalidQuery.status).toBe(422);

      // Soft delete requires K2 key + confirm; restore is blind metadata-only and FO/SA/owner-only.
      const deleteWithoutKey = await deleteMemberRoute(
        buildRequest("DELETE", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: editorCookie,
          idempotencyKey: null,
          body: { confirm: true, expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(deleteWithoutKey.status).toBe(400);
      expect((await readEnvelope(deleteWithoutKey)).error?.code).toBe("IDEMPOTENCY_KEY_REQUIRED");
      const deleteResponse = await deleteMemberRoute(
        buildRequest("DELETE", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: editorCookie,
          body: { confirm: true, expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(deleteResponse.status).toBe(200);
      const deleted = (
        await readEnvelope<{ memberId: string; deletedAt: string; treeRevision: number }>(
          deleteResponse,
        )
      ).data;
      if (!deleted) throw new Error("Missing delete result");
      treeRevision = deleted.treeRevision;
      expect(
        await prisma.deletionLedger.count({
          where: { entityType: "member", entityId: member.memberId, kind: "soft_delete" },
        }),
      ).toBe(1);
      const afterDeleteGet = await getMemberRoute(
        buildRequest("GET", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: viewerCookie,
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(afterDeleteGet.status).toBe(404);
      const afterDeleteList = await listMembersRoute(
        buildRequest(
          "GET",
          `/api/families/${familyAId}/members?query=${encodeURIComponent("สมชายใหม่")}`,
          { cookie: editorCookie },
        ),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(
        (await readEnvelope<{ members: MemberView[] }>(afterDeleteList)).data?.members.map(
          (item) => item.memberId,
        ),
      ).not.toContain(member.memberId);

      // Graph-manager Editor cannot blind restore; denial is audited and response stays generic.
      const editorRestore = await restoreMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members/${member.memberId}/restore`, {
          cookie: editorCookie,
          body: { expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(editorRestore.status).toBe(403);
      expect(
        await prisma.auditEvent.count({
          where: {
            action: MEMBER_AUDIT_ACTIONS.blindRestoreDenied,
            targetId: member.memberId,
            outcome: "denied",
          },
        }),
      ).toBe(1);
      const restoreResponse = await restoreMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members/${member.memberId}/restore`, {
          cookie: ownerCookie,
          body: { expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(restoreResponse.status).toBe(200);
      const restored = (await readEnvelope<Record<string, unknown>>(restoreResponse)).data;
      expect(restored).toMatchObject({
        resourceType: "member",
        resourceId: member.memberId,
        deletedAt: deleted.deletedAt,
        originalOwner: null,
        refCount: 0,
        treeRevision: treeRevision + 1,
      });
      expect(JSON.stringify(restored)).not.toContain("สมชาย");

      // Restore duplicate replay returns the stored projection without a second audit event.
      // A replay uses the exact same key/request; run a fresh delete/restore pair to verify.
      treeRevision = await familyTreeRevision();
      const secondDelete = await deleteMemberRoute(
        buildRequest("DELETE", `/api/families/${familyAId}/members/${saCreated.member.memberId}`, {
          cookie: editorCookie,
          body: { confirm: true, expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: saCreated.member.memberId }) },
      );
      expect(secondDelete.status).toBe(200);
      treeRevision =
        (await readEnvelope<{ treeRevision: number }>(secondDelete)).data?.treeRevision ??
        treeRevision;
      const replayKey = nextKey();
      const restoreSecondBody = { expectedTreeRevision: treeRevision };
      const restoreSecond = await restoreMemberRoute(
        buildRequest(
          "POST",
          `/api/families/${familyAId}/members/${saCreated.member.memberId}/restore`,
          {
            cookie: ownerCookie,
            idempotencyKey: replayKey,
            body: restoreSecondBody,
          },
        ),
        { params: Promise.resolve({ familyId: familyAId, memberId: saCreated.member.memberId }) },
      );
      expect(restoreSecond.status).toBe(200);
      const restoreSecondReplay = await restoreMemberRoute(
        buildRequest(
          "POST",
          `/api/families/${familyAId}/members/${saCreated.member.memberId}/restore`,
          {
            cookie: ownerCookie,
            idempotencyKey: replayKey,
            body: restoreSecondBody,
          },
        ),
        { params: Promise.resolve({ familyId: familyAId, memberId: saCreated.member.memberId }) },
      );
      expect(restoreSecondReplay.status).toBe(200);
      expect(
        await prisma.auditEvent.count({
          where: { action: MEMBER_AUDIT_ACTIONS.blindRestore, targetId: saCreated.member.memberId },
        }),
      ).toBe(1);

      // Expired restore window is rejected (simulate a 31-day-old deletion).
      const expiredMember = await prisma.member.create({
        data: {
          familyId: familyAId,
          nickname: "ถังขยะเก่า",
          birthYearUnknown: true,
          createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000),
          deletedAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000),
        },
      });
      const currentTree = await familyTreeRevision();
      const expiredRestore = await restoreMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members/${expiredMember.id}/restore`, {
          cookie: ownerCookie,
          body: { expectedTreeRevision: currentTree },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: expiredMember.id }) },
      );
      expect(expiredRestore.status).toBe(409);
    }, 300_000);

    it("enforces relationship invariants, generation rules, sibling order, tree roots, and root guards", async () => {
      await refreshSessions(["owner", "editor", "viewer", "groupOwner", "sa"]);
      const dad = (await createMemberApi(editorCookie, { nickname: "พ่อใหญ่", birthYear: 2495 }))
        .member;
      const mom = (await createMemberApi(editorCookie, { nickname: "แม่ใหญ่", birthYear: 2497 }))
        .member;
      const childA = (await createMemberApi(editorCookie, { nickname: "ลูกคนโต", birthYear: 2520 }))
        .member;
      const childB = (await createMemberApi(editorCookie, { nickname: "ลูกคนเล็ก", birthYear: 2523 }))
        .member;
      const grandchild = (
        await createMemberApi(editorCookie, { nickname: "หลาน", birthYear: 2545 })
      ).member;
      const parent3 = (
        await createMemberApi(editorCookie, { nickname: "พ่อบุญธรรม", birthYear: 2490 })
      ).member;
      const childD = (await createMemberApi(editorCookie, { nickname: "ลูกสามพ่อ", birthYear: 2525 }))
        .member;
      const spouseNoParents = (
        await createMemberApi(editorCookie, { nickname: "คู่ครองไม่มีพ่อแม่", birthYear: 2521 })
      ).member;
      const spouseChain = (
        await createMemberApi(editorCookie, { nickname: "คู่ครองต่อ", birthYear: 2522 })
      ).member;
      const childOfSpouse = (
        await createMemberApi(editorCookie, { nickname: "ลูกของคู่ครอง", birthYear: 2546 })
      ).member;

      const createRelation = async (
        cookie: string,
        body: Record<string, unknown>,
        expectedStatus = 201,
      ) => {
        const result = await createRelationshipApi(cookie, body);
        expect(result.status).toBe(expectedStatus);
        return result.envelope;
      };

      // Family root requires FO role in the Family (not platform SA alone, not Editor).
      let treeRevision = await familyTreeRevision();
      const saRootAttempt = await withSuperAdmin(() =>
        setFamilyTreeRootRoute(
          buildRequest("PUT", `/api/families/${familyAId}/tree/root`, {
            cookie: saCookie,
            body: { memberIds: [dad.memberId, mom.memberId], expectedTreeRevision: treeRevision },
          }),
          { params: Promise.resolve({ familyId: familyAId }) },
        ),
      );
      expect(saRootAttempt.status).toBe(403);
      const editorRootAttempt = await setFamilyTreeRootRoute(
        buildRequest("PUT", `/api/families/${familyAId}/tree/root`, {
          cookie: editorCookie,
          body: { memberIds: [dad.memberId, mom.memberId], expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(editorRootAttempt.status).toBe(403);
      const familyRoot = await setFamilyTreeRootRoute(
        buildRequest("PUT", `/api/families/${familyAId}/tree/root`, {
          cookie: ownerCookie,
          body: { memberIds: [dad.memberId, mom.memberId], expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(familyRoot.status).toBe(200);
      treeRevision =
        (await readEnvelope<{ treeRevision: number }>(familyRoot)).data?.treeRevision ??
        treeRevision;
      expect(treeRevision).toBeGreaterThan(1);

      // Group root: Group Owner (group capability) sets root; Family Editor cannot.
      const editorGroupRoot = await setGroupTreeRootRoute(
        buildRequest("PUT", `/api/families/${familyAId}/groups/${groupId}/tree/root`, {
          cookie: editorCookie,
          body: { memberIds: [childA.memberId], expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, groupId }) },
      );
      expect(editorGroupRoot.status).toBe(403);
      const groupRoot = await setGroupTreeRootRoute(
        buildRequest("PUT", `/api/families/${familyAId}/groups/${groupId}/tree/root`, {
          cookie: groupOwnerCookie,
          body: { memberIds: [childA.memberId], expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, groupId }) },
      );
      expect(groupRoot.status).toBe(200);
      treeRevision =
        (await readEnvelope<{ treeRevision: number }>(groupRoot)).data?.treeRevision ??
        treeRevision;

      // Family root deletion is blocked with visible references; root card itself is not a member.
      const deleteRoot = await deleteMemberRoute(
        buildRequest("DELETE", `/api/families/${familyAId}/members/${dad.memberId}`, {
          cookie: editorCookie,
          body: { confirm: true, expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: dad.memberId }) },
      );
      expect(deleteRoot.status).toBe(409);
      const deleteRootEnvelope = await readEnvelope(deleteRoot);
      expect(deleteRootEnvelope.error?.code).toBe("MEMBER_IS_TREE_ROOT");
      const deleteRootRefs = deleteRootEnvelope.error?.details?.references as
        Array<{ scope: string; familyId?: string; groupId?: string }> | undefined;
      expect(
        deleteRootRefs?.some((ref) => ref.scope === "family" && ref.familyId === familyAId),
      ).toBe(true);
      const deleteGroupRoot = await deleteMemberRoute(
        buildRequest("DELETE", `/api/families/${familyAId}/members/${childA.memberId}`, {
          cookie: editorCookie,
          body: { confirm: true, expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: childA.memberId }) },
      );
      expect(deleteGroupRoot.status).toBe(409);
      expect((await readEnvelope(deleteGroupRoot)).error?.details?.references).toEqual([
        { scope: "group", groupId },
      ]);

      // Parent-child + partner creation; partner endpoints are canonicalized.
      const dadMom = await createRelation(editorCookie, {
        kind: "partner",
        fromMemberId: mom.memberId,
        toMemberId: dad.memberId,
        subtype: "married",
        startedYear: 2518,
        expectedTreeRevision: treeRevision,
      });
      treeRevision = dadMom.data?.treeRevision ?? treeRevision;
      const partnerEdge = dadMom.data?.relationship;
      if (!partnerEdge) throw new Error("Missing partner relationship");
      expect(partnerEdge.fromMemberId < partnerEdge.toMemberId).toBe(true);
      const parentEdges: Array<[string, string, string?]> = [
        [dad.memberId, childA.memberId],
        [mom.memberId, childA.memberId],
        [dad.memberId, childB.memberId],
        [mom.memberId, childB.memberId],
        [childA.memberId, grandchild.memberId],
      ];
      for (const [parentId, childId] of parentEdges) {
        const res = await createRelation(editorCookie, {
          kind: "parent_child",
          fromMemberId: parentId,
          toMemberId: childId,
          subtype: "biological",
          expectedTreeRevision: treeRevision,
        });
        treeRevision = res.data?.treeRevision ?? treeRevision;
      }

      // Duplicate, self-link, and cycle rejection.
      const duplicate = await createRelationshipApi(editorCookie, {
        kind: "parent_child",
        fromMemberId: dad.memberId,
        toMemberId: childA.memberId,
        subtype: "biological",
        expectedTreeRevision: treeRevision,
      });
      expect(duplicate.status).toBe(409);
      expect(duplicate.envelope.error?.code).toBe("STATE_CONFLICT");
      const selfLink = await createRelationshipApi(editorCookie, {
        kind: "parent_child",
        fromMemberId: dad.memberId,
        toMemberId: dad.memberId,
        subtype: "biological",
        expectedTreeRevision: treeRevision,
      });
      expect(selfLink.status).toBe(422);
      const cycle = await createRelationshipApi(editorCookie, {
        kind: "parent_child",
        fromMemberId: childA.memberId,
        toMemberId: dad.memberId,
        subtype: "biological",
        expectedTreeRevision: treeRevision,
      });
      expect(cycle.status).toBe(409);
      expect(cycle.envelope.error?.code).toBe("STATE_CONFLICT");

      // >2 biological parents and blood-relative partners require explicit confirm.
      const parent3First = await createRelationshipApi(editorCookie, {
        kind: "parent_child",
        fromMemberId: dad.memberId,
        toMemberId: childD.memberId,
        subtype: "biological",
        expectedTreeRevision: treeRevision,
      });
      expect(parent3First.status).toBe(201);
      treeRevision = parent3First.envelope.data?.treeRevision ?? treeRevision;
      for (const parentId of [mom.memberId, parent3.memberId]) {
        const warningAttempt = await createRelationshipApi(editorCookie, {
          kind: "parent_child",
          fromMemberId: parentId,
          toMemberId: childD.memberId,
          subtype: "biological",
          expectedTreeRevision: treeRevision,
        });
        if (parentId === parent3.memberId) {
          expect(warningAttempt.status).toBe(409);
          expect(warningAttempt.envelope.error?.code).toBe("CONFIRM_REQUIRED");
          expect(warningAttempt.envelope.error?.details?.warnings).toEqual([
            "MORE_THAN_TWO_BIOLOGICAL_PARENTS",
          ]);
          const confirmed = await createRelation(editorCookie, {
            kind: "parent_child",
            fromMemberId: parentId,
            toMemberId: childD.memberId,
            subtype: "biological",
            confirmWarnings: true,
            expectedTreeRevision: treeRevision,
          });
          treeRevision = confirmed.data?.treeRevision ?? treeRevision;
        } else {
          expect(warningAttempt.status).toBe(201);
          treeRevision = warningAttempt.envelope.data?.treeRevision ?? treeRevision;
        }
      }
      const bloodPartnerAttempt = await createRelationshipApi(editorCookie, {
        kind: "partner",
        fromMemberId: childA.memberId,
        toMemberId: childB.memberId,
        subtype: "partnered",
        expectedTreeRevision: treeRevision,
      });
      expect(bloodPartnerAttempt.status).toBe(409);
      expect(bloodPartnerAttempt.envelope.error?.code).toBe("CONFIRM_REQUIRED");
      const bloodPartnerConfirmed = await createRelation(editorCookie, {
        kind: "partner",
        fromMemberId: childA.memberId,
        toMemberId: childB.memberId,
        subtype: "partnered",
        confirmWarnings: true,
        expectedTreeRevision: treeRevision,
      });
      treeRevision = bloodPartnerConfirmed.data?.treeRevision ?? treeRevision;

      // Partner without parents shares generation, including transitively; child follows effective parent generation.
      const spousePartner1 = await createRelation(editorCookie, {
        kind: "partner",
        fromMemberId: spouseNoParents.memberId,
        toMemberId: childA.memberId,
        subtype: "married",
        expectedTreeRevision: treeRevision,
      });
      treeRevision = spousePartner1.data?.treeRevision ?? treeRevision;
      const spousePartner2 = await createRelation(editorCookie, {
        kind: "partner",
        fromMemberId: spouseNoParents.memberId,
        toMemberId: spouseChain.memberId,
        subtype: "partnered",
        expectedTreeRevision: treeRevision,
      });
      treeRevision = spousePartner2.data?.treeRevision ?? treeRevision;
      const childOfSpouseEdge = await createRelation(editorCookie, {
        kind: "parent_child",
        fromMemberId: spouseNoParents.memberId,
        toMemberId: childOfSpouse.memberId,
        subtype: "biological",
        expectedTreeRevision: treeRevision,
      });
      treeRevision = childOfSpouseEdge.data?.treeRevision ?? treeRevision;

      const getMemberView = async (memberId: string) => {
        const response = await getMemberRoute(
          buildRequest("GET", `/api/families/${familyAId}/members/${memberId}`, {
            cookie: viewerCookie,
          }),
          { params: Promise.resolve({ familyId: familyAId, memberId }) },
        );
        expect(response.status).toBe(200);
        return (await readEnvelope<MemberView>(response)).data;
      };
      expect(await getMemberView(dad.memberId)).toMatchObject({
        effectiveGeneration: 1,
        computedGeneration: 1,
      });
      expect(await getMemberView(childA.memberId)).toMatchObject({
        effectiveGeneration: 2,
        computedGeneration: 2,
      });
      expect(await getMemberView(grandchild.memberId)).toMatchObject({
        effectiveGeneration: 3,
        computedGeneration: 3,
      });
      expect(await getMemberView(spouseNoParents.memberId)).toMatchObject({
        effectiveGeneration: 2,
      });
      expect(await getMemberView(spouseChain.memberId)).toMatchObject({ effectiveGeneration: 2 });
      expect(await getMemberView(childOfSpouse.memberId)).toMatchObject({ effectiveGeneration: 3 });

      // Generation override: conflict requires confirm; descendants recompute; computed mode clears it.
      const overrideAttempt = await setGenerationRoute(
        buildRequest(
          "PATCH",
          `/api/families/${familyAId}/members/${spouseNoParents.memberId}/generation`,
          {
            cookie: editorCookie,
            body: { mode: "override", overrideValue: 5, expectedTreeRevision: treeRevision },
          },
        ),
        { params: Promise.resolve({ familyId: familyAId, memberId: spouseNoParents.memberId }) },
      );
      expect(overrideAttempt.status).toBe(409);
      const overrideAttemptEnvelope = await readEnvelope(overrideAttempt);
      expect(overrideAttemptEnvelope.error?.code).toBe("CONFIRM_REQUIRED");
      expect(overrideAttemptEnvelope.error?.details).toMatchObject({
        computedGeneration: 2,
        effectiveGeneration: 5,
      });
      const overrideResponse = await setGenerationRoute(
        buildRequest(
          "PATCH",
          `/api/families/${familyAId}/members/${spouseNoParents.memberId}/generation`,
          {
            cookie: editorCookie,
            body: {
              mode: "override",
              overrideValue: 5,
              expectedTreeRevision: treeRevision,
              confirmConflict: true,
            },
          },
        ),
        { params: Promise.resolve({ familyId: familyAId, memberId: spouseNoParents.memberId }) },
      );
      expect(overrideResponse.status).toBe(200);
      const overrideData = (
        await readEnvelope<{
          effectiveGeneration: number;
          computedGeneration: number;
          hasOverride: boolean;
          conflict: boolean;
          treeRevision: number;
        }>(overrideResponse)
      ).data;
      expect(overrideData).toMatchObject({
        effectiveGeneration: 5,
        computedGeneration: 2,
        hasOverride: true,
        conflict: true,
      });
      treeRevision = overrideData?.treeRevision ?? treeRevision;
      expect(await getMemberView(spouseNoParents.memberId)).toMatchObject({
        effectiveGeneration: 5,
        computedGeneration: 2,
        hasOverride: true,
        generationConflict: true,
      });
      expect(await getMemberView(childOfSpouse.memberId)).toMatchObject({ effectiveGeneration: 6 });
      const clearOverride = await setGenerationRoute(
        buildRequest(
          "PATCH",
          `/api/families/${familyAId}/members/${spouseNoParents.memberId}/generation`,
          {
            cookie: editorCookie,
            body: { mode: "computed", expectedTreeRevision: treeRevision },
          },
        ),
        { params: Promise.resolve({ familyId: familyAId, memberId: spouseNoParents.memberId }) },
      );
      expect(clearOverride.status).toBe(200);
      const clearData = (
        await readEnvelope<{
          effectiveGeneration: number;
          hasOverride: boolean;
          treeRevision: number;
        }>(clearOverride)
      ).data;
      expect(clearData).toMatchObject({ effectiveGeneration: 2, hasOverride: false });
      treeRevision = clearData?.treeRevision ?? treeRevision;
      expect(await getMemberView(childOfSpouse.memberId)).toMatchObject({ effectiveGeneration: 3 });
      const staleGeneration = await setGenerationRoute(
        buildRequest(
          "PATCH",
          `/api/families/${familyAId}/members/${spouseNoParents.memberId}/generation`,
          {
            cookie: editorCookie,
            body: { mode: "override", overrideValue: 1, expectedTreeRevision: treeRevision - 1 },
          },
        ),
        { params: Promise.resolve({ familyId: familyAId, memberId: spouseNoParents.memberId }) },
      );
      expect(staleGeneration.status).toBe(409);
      expect((await readEnvelope(staleGeneration)).error?.code).toBe("REVISION_CONFLICT");

      // Sibling order: exact permutation, deterministic append for a new sibling, mismatch conflict.
      const parentSetKey = buildParentSetKey([dad.memberId, mom.memberId]);
      const orderResponse = await setSiblingOrderRoute(
        buildRequest("PUT", `/api/families/${familyAId}/sibling-orders/${parentSetKey}`, {
          cookie: editorCookie,
          body: {
            orderedChildMemberIds: [childB.memberId, childA.memberId],
            expectedTreeRevision: treeRevision,
          },
        }),
        { params: Promise.resolve({ familyId: familyAId, parentSetKey }) },
      );
      expect(orderResponse.status).toBe(200);
      const orderData = (
        await readEnvelope<{
          orderedChildMemberIds: string[];
          revision: number;
          treeRevision: number;
        }>(orderResponse)
      ).data;
      expect(orderData?.orderedChildMemberIds).toEqual([childB.memberId, childA.memberId]);
      expect(orderData?.revision).toBeGreaterThanOrEqual(1);
      treeRevision = orderData?.treeRevision ?? treeRevision;
      const mismatchOrder = await setSiblingOrderRoute(
        buildRequest("PUT", `/api/families/${familyAId}/sibling-orders/${parentSetKey}`, {
          cookie: editorCookie,
          body: { orderedChildMemberIds: [childA.memberId], expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, parentSetKey }) },
      );
      expect(mismatchOrder.status).toBe(409);
      // New child joining the same parent set is appended at the tail.
      const childE = (
        await createMemberApi(editorCookie, { nickname: "ลูกคนสุดท้าย", birthYear: 2526 })
      ).member;
      treeRevision = await familyTreeRevision();
      for (const parentId of [dad.memberId, mom.memberId]) {
        const res = await createRelation(editorCookie, {
          kind: "parent_child",
          fromMemberId: parentId,
          toMemberId: childE.memberId,
          subtype: "biological",
          expectedTreeRevision: treeRevision,
        });
        treeRevision = res.data?.treeRevision ?? treeRevision;
      }
      const storedOrder = await prisma.siblingOrder.findUniqueOrThrow({
        where: { familyId_parentSetKey: { familyId: familyAId, parentSetKey } },
      });
      expect(storedOrder.orderedChildMemberIds).toEqual([
        childB.memberId,
        childA.memberId,
        childE.memberId,
      ]);

      await refreshSessions(["editor", "owner", "viewer"]);
      // PATCH relationship metadata; endpoint fields are rejected by strict schema.
      const dadMomId = dadMom.data?.relationship.relationshipId;
      if (!dadMomId) throw new Error("Missing partner relationship");
      const patchRelationship = await updateRelationshipRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/relationships/${dadMomId}`, {
          cookie: editorCookie,
          body: {
            subtype: "former",
            roleLabel: "อดีตคู่",
            endedYear: 2565,
            expectedTreeRevision: treeRevision,
          },
        }),
        { params: Promise.resolve({ familyId: familyAId, relationshipId: dadMomId }) },
      );
      expect(patchRelationship.status).toBe(200);
      const patchedRelationship = (
        await readEnvelope<{
          relationship: RelationshipView;
          treeRevision: number;
        }>(patchRelationship)
      ).data;
      expect(patchedRelationship?.relationship).toMatchObject({
        subtype: "former",
        roleLabel: "อดีตคู่",
        endedYear: 2565,
      });
      treeRevision = patchedRelationship?.treeRevision ?? treeRevision;
      const endpointPatch = await updateRelationshipRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/relationships/${dadMomId}`, {
          cookie: editorCookie,
          body: { fromMemberId: mom.memberId, expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, relationshipId: dadMomId }) },
      );
      expect(endpointPatch.status).toBe(422);

      // Relationship soft delete + blind restore permissions and duplicate invariant.
      const cadEdge = await prisma.relationship.findFirstOrThrow({
        where: {
          familyId: familyAId,
          kind: "parent_child",
          fromMemberId: dad.memberId,
          toMemberId: childA.memberId,
          deletedAt: null,
        },
      });
      const deleteEdge = await deleteRelationshipRoute(
        buildRequest("DELETE", `/api/families/${familyAId}/relationships/${cadEdge.id}`, {
          cookie: editorCookie,
          body: { expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, relationshipId: cadEdge.id }) },
      );
      expect(deleteEdge.status).toBe(200);
      treeRevision =
        (await readEnvelope<{ treeRevision: number }>(deleteEdge)).data?.treeRevision ??
        treeRevision;
      const editorRestoreEdge = await restoreRelationshipRoute(
        buildRequest("POST", `/api/families/${familyAId}/relationships/${cadEdge.id}/restore`, {
          cookie: editorCookie,
          body: { expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, relationshipId: cadEdge.id }) },
      );
      expect(editorRestoreEdge.status).toBe(403);
      // Recreate an active duplicate while the old edge is soft-deleted.
      const recreatedEdge = await createRelation(editorCookie, {
        kind: "parent_child",
        fromMemberId: dad.memberId,
        toMemberId: childA.memberId,
        subtype: "biological",
        expectedTreeRevision: treeRevision,
      });
      treeRevision = recreatedEdge.data?.treeRevision ?? treeRevision;
      const duplicateRestore = await restoreRelationshipRoute(
        buildRequest("POST", `/api/families/${familyAId}/relationships/${cadEdge.id}/restore`, {
          cookie: ownerCookie,
          body: { expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, relationshipId: cadEdge.id }) },
      );
      expect(duplicateRestore.status).toBe(409);
      // Delete recreated edge and restore old edge successfully as FO.
      const recreatedId = recreatedEdge.data?.relationship.relationshipId;
      if (!recreatedId) throw new Error("Missing recreated edge");
      const deleteRecreated = await deleteRelationshipRoute(
        buildRequest("DELETE", `/api/families/${familyAId}/relationships/${recreatedId}`, {
          cookie: editorCookie,
          body: { expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, relationshipId: recreatedId }) },
      );
      expect(deleteRecreated.status).toBe(200);
      treeRevision =
        (await readEnvelope<{ treeRevision: number }>(deleteRecreated)).data?.treeRevision ??
        treeRevision;
      const restoredEdge = await restoreRelationshipRoute(
        buildRequest("POST", `/api/families/${familyAId}/relationships/${cadEdge.id}/restore`, {
          cookie: ownerCookie,
          body: { expectedTreeRevision: treeRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, relationshipId: cadEdge.id }) },
      );
      expect(restoredEdge.status).toBe(200);
      const restoredEdgeData = (await readEnvelope<Record<string, unknown>>(restoredEdge)).data;
      expect(restoredEdgeData).toMatchObject({
        resourceType: "relationship",
        resourceId: cadEdge.id,
        originalOwner: null,
        refCount: 0,
      });
      expect(JSON.stringify(restoredEdgeData)).not.toMatch(/fromMemberId|toMemberId|subtype/);
    }, 900_000);

    it("reads Life Book with stable Event Date ordering, paging, and resolver dependency boundary", async () => {
      await refreshSessions(["editor", "viewer", "owner"]);
      const member = (
        await createMemberApi(editorCookie, { nickname: "เจ้าของหนังสือชีวิต", birthYear: 2510 })
      ).member;
      const defaultResponse = await readLifeBookRoute(
        buildRequest("GET", `/api/families/${familyAId}/members/${member.memberId}/life-book`, {
          cookie: viewerCookie,
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(defaultResponse.status).toBe(200);
      expect(defaultResponse.headers.get("cache-control")).toBe("no-store");
      const defaultData = (
        await readEnvelope<{
          member: MemberView;
          memories: unknown[];
          pageInfo: { nextCursor: string | null; hasMore: boolean };
        }>(defaultResponse)
      ).data;
      expect(defaultData?.member.memberId).toBe(member.memberId);
      expect(defaultData?.memories).toEqual([]);
      expect(defaultData?.pageInfo).toEqual({ nextCursor: null, hasMore: false });

      const resolver: LifeBookMemoryResolver = async () => [
        {
          memoryId: "11111111-1111-4111-8111-111111111111",
          title: "ปี 2560",
          eventDate: { precision: "year", eventYear: 2560, eventMonth: null, eventDay: null },
          coverMedia: null,
          archived: false,
          likeInfo: { count: 2, likedByViewer: true },
          createdAt: new Date("2026-01-01T00:00:00Z"),
        },
        {
          memoryId: "22222222-2222-4222-8222-222222222222",
          title: "ไม่ทราบวันที่",
          eventDate: { precision: "unknown", eventYear: null, eventMonth: null, eventDay: null },
          coverMedia: { mediaId: null, placeholder: true, reason: "hidden" },
          archived: true,
          likeInfo: null,
          createdAt: new Date("2026-03-01T00:00:00Z"),
        },
        {
          memoryId: "33333333-3333-4333-8333-333333333333",
          title: "วันที่ 20 พฤษภาคม 2562",
          eventDate: { precision: "day", eventYear: 2562, eventMonth: 5, eventDay: 20 },
          coverMedia: {
            mediaId: "44444444-4444-4444-8444-444444444444",
            placeholder: false,
            reason: null,
          },
          archived: false,
          likeInfo: { count: 0, likedByViewer: false },
          createdAt: new Date("2026-01-02T00:00:00Z"),
        },
      ];
      setLifeBookMemoryResolverForTests(resolver);
      try {
        const page1 = await readLifeBookRoute(
          buildRequest(
            "GET",
            `/api/families/${familyAId}/members/${member.memberId}/life-book?limit=2`,
            {
              cookie: viewerCookie,
            },
          ),
          { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
        );
        expect(page1.status).toBe(200);
        const page1Data = (
          await readEnvelope<{
            memories: Array<{ memoryId: string; title: string }>;
            pageInfo: { nextCursor: string | null; hasMore: boolean };
          }>(page1)
        ).data;
        expect(page1Data?.memories.map((item) => item.memoryId)).toEqual([
          "33333333-3333-4333-8333-333333333333",
          "11111111-1111-4111-8111-111111111111",
        ]);
        expect(page1Data?.pageInfo.hasMore).toBe(true);
        const cursor = page1Data?.pageInfo.nextCursor ?? "";
        const page2 = await readLifeBookRoute(
          buildRequest(
            "GET",
            `/api/families/${familyAId}/members/${member.memberId}/life-book?limit=2&cursor=${encodeURIComponent(cursor)}`,
            { cookie: viewerCookie },
          ),
          { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
        );
        expect(page2.status).toBe(200);
        const page2Data = (
          await readEnvelope<{
            memories: Array<{ memoryId: string }>;
            pageInfo: { nextCursor: string | null; hasMore: boolean };
          }>(page2)
        ).data;
        expect(page2Data?.memories.map((item) => item.memoryId)).toEqual([
          "22222222-2222-4222-8222-222222222222",
        ]);
        expect(page2Data?.pageInfo).toEqual({ nextCursor: null, hasMore: false });
        // Cursor is bound to actor + Family + Member scope; other actors cannot reuse it.
        const otherActorCursor = await readLifeBookRoute(
          buildRequest(
            "GET",
            `/api/families/${familyAId}/members/${member.memberId}/life-book?cursor=${encodeURIComponent(cursor)}`,
            { cookie: ownerCookie },
          ),
          { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
        );
        expect(otherActorCursor.status).toBe(400);
        expect((await readEnvelope(otherActorCursor)).error?.code).toBe("INVALID_CURSOR");
        const badCursor = await readLifeBookRoute(
          buildRequest(
            "GET",
            `/api/families/${familyAId}/members/${member.memberId}/life-book?cursor=bad`,
            {
              cookie: viewerCookie,
            },
          ),
          { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
        );
        expect(badCursor.status).toBe(400);
        const outsiderLifeBook = await readLifeBookRoute(
          buildRequest("GET", `/api/families/${familyAId}/members/${member.memberId}/life-book`, {
            cookie: outsiderCookie,
          }),
          { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
        );
        expect(outsiderLifeBook.status).toBe(404);
      } finally {
        setLifeBookMemoryResolverForTests(null);
      }
    }, 180_000);

    it("binds Member ownership through invitation redemption, suspends helpers until confirmed, and enforces capability deny boundaries", async () => {
      await refreshSessions(["owner", "editor", "editor2", "viewer", "sa"]);
      const targetUsername = `${PREFIX}_newowner`;
      const targetUserId = await createCredentialUser(targetUsername);
      const targetCookie = await signIn(targetUsername);

      const created = await createMemberApi(editorCookie, {
        nickname: "ผู้รับสิทธิ์โปรไฟล์",
        birthYear: 2530,
      });
      const member = created.member;
      let treeRevision = created.treeRevision;
      // Editor is custodian; add viewer as helper before owner binding.
      const addHelper = await addHelperRoute(
        buildRequest("POST", `/api/families/${familyAId}/members/${member.memberId}/helpers`, {
          cookie: editorCookie,
          body: { userId: viewerId, expectedCustodyRevision: 1 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(addHelper.status).toBe(201);

      // Invalid/foreign memberId on invitation is rejected, not stored.
      const foreignMember = await prisma.member.create({
        data: { familyId: familyBId, nickname: "ต่างครอบครัว", birthYearUnknown: true },
      });
      const invalidInvite = await issueFamilyInvitationRoute(
        buildRequest("POST", `/api/families/${familyAId}/invitations`, {
          cookie: ownerCookie,
          body: {
            username: targetUsername,
            roles: ["family_viewer"],
            memberId: foreignMember.id,
          },
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(invalidInvite.status).toBe(422);
      expect((await readEnvelope(invalidInvite)).error?.fieldErrors).toContainEqual({
        field: "memberId",
        code: "INVALID_MEMBER",
      });

      const issueResponse = await issueFamilyInvitationRoute(
        buildRequest("POST", `/api/families/${familyAId}/invitations`, {
          cookie: ownerCookie,
          body: {
            username: targetUsername,
            roles: ["family_viewer"],
            memberId: member.memberId,
          },
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(issueResponse.status).toBe(201);
      const issued = (
        await readEnvelope<{
          invitationId: string;
          linkToken: string;
          activationCode: string;
        }>(issueResponse)
      ).data;
      if (!issued) throw new Error("Missing issued invitation");
      const inspectResponse = await inspectInvitationRoute(
        buildRequest("POST", "/api/auth/invitations/inspect", {
          body: { token: issued.linkToken, activationCode: issued.activationCode },
        }),
      );
      expect(inspectResponse.status).toBe(200);
      expect(
        (await readEnvelope<{ memberNickname: string | null }>(inspectResponse)).data
          ?.memberNickname,
      ).toBe("ผู้รับสิทธิ์โปรไฟล์");
      const redeemResponse = await redeemInvitationRoute(
        buildRequest("POST", "/api/auth/invitations/redeem", {
          cookie: targetCookie,
          body: {
            token: issued.linkToken,
            activationCode: issued.activationCode,
            accept: true,
          },
        }),
      );
      expect(redeemResponse.status).toBe(200);

      const boundMember = await prisma.member.findUniqueOrThrow({ where: { id: member.memberId } });
      expect(boundMember.ownerUserId).toBe(targetUserId);
      expect(boundMember.custodianUserId).toBeNull();
      expect(boundMember.custodyRevision).toBe(3);
      const suspendedHelper = await prisma.profileHelper.findUniqueOrThrow({
        where: { memberId_userId: { memberId: member.memberId, userId: viewerId } },
      });
      expect(suspendedHelper.status).toBe("suspended");
      expect(suspendedHelper.confirmedAt).toBeNull();
      const bindAudits = await prisma.auditEvent.findMany({
        where: { action: MEMBER_AUDIT_ACTIONS.profileAccessChange, targetId: member.memberId },
      });
      expect(
        bindAudits.some(
          (row) =>
            typeof row.changeSummary === "object" &&
            row.changeSummary !== null &&
            (row.changeSummary as Record<string, unknown>).action === "owner_bind",
        ),
      ).toBe(true);

      // Membership removal deletes helper grants for that Family.
      const helperMember = await createMemberApi(editorCookie, {
        nickname: "ทดสอบลบผู้ช่วย",
        birthYearUnknown: true,
      });
      treeRevision = helperMember.treeRevision;
      await addHelperRoute(
        buildRequest(
          "POST",
          `/api/families/${familyAId}/members/${helperMember.member.memberId}/helpers`,
          {
            cookie: editorCookie,
            body: { userId: editor2Id, expectedCustodyRevision: 1 },
          },
        ),
        {
          params: Promise.resolve({ familyId: familyAId, memberId: helperMember.member.memberId }),
        },
      );
      // Graph.manage deny blocks graph mutations but not helper profile edits.
      await prisma.capabilityOverride.create({
        data: {
          familyId: familyAId,
          userId: editor2Id,
          capability: "graphManage",
          scope: "family",
          scopeKey: "family",
          effect: "deny",
          updatedByUserId: saUserId,
        },
      });
      const deniedCreate = await createMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members`, {
          cookie: editor2Cookie,
          body: { nickname: "ห้ามสร้างเพราะ deny", birthYearUnknown: true },
        }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(deniedCreate.status).toBe(403);
      const deniedRelationship = await createRelationshipApi(editor2Cookie, {
        kind: "partner",
        fromMemberId: member.memberId,
        toMemberId: helperMember.member.memberId,
        subtype: "partnered",
        expectedTreeRevision: await familyTreeRevision(),
      });
      expect(deniedRelationship.status).toBe(403);
      const helperEditDespiteDeny = await updateMemberRoute(
        buildRequest(
          "PATCH",
          `/api/families/${familyAId}/members/${helperMember.member.memberId}`,
          {
            cookie: editor2Cookie,
            body: { occupation: "ยังแก้โปรไฟล์ได้", expectedProfileRevision: 1 },
          },
        ),
        {
          params: Promise.resolve({ familyId: familyAId, memberId: helperMember.member.memberId }),
        },
      );
      expect(helperEditDespiteDeny.status).toBe(200);
      const selfRead = await listMembersRoute(
        buildRequest("GET", `/api/families/${familyAId}/members`, { cookie: editor2Cookie }),
        { params: Promise.resolve({ familyId: familyAId }) },
      );
      expect(selfRead.status).toBe(200);
      const familyARevision = await prisma.family.findUniqueOrThrow({
        where: { id: familyAId },
        select: { authorizationRevision: true },
      });
      const removeMembership = await removeMembershipRoute(
        buildRequest("DELETE", `/api/families/${familyAId}/memberships/${editor2Id}`, {
          cookie: ownerCookie,
          body: { expectedAuthorizationRevision: familyARevision.authorizationRevision },
        }),
        { params: Promise.resolve({ familyId: familyAId, userId: editor2Id }) },
      );
      expect(removeMembership.status).toBe(204);
      expect(
        await prisma.profileHelper.count({
          where: { userId: editor2Id, member: { familyId: familyAId } },
        }),
      ).toBe(0);

      // Owner + Family membership works with viewer self-edit exception; old custodian loses edit.
      const ownerSelfPatch = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: targetCookie,
          body: { catchphrase: "แก้เองได้", expectedProfileRevision: 1 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(ownerSelfPatch.status).toBe(200);
      expect((await readEnvelope<MemberView>(ownerSelfPatch)).data?.profileRevision).toBe(2);
      const oldCustodianPatch = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: editorCookie,
          body: { catchphrase: "ห้ามแก้", expectedProfileRevision: 2 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(oldCustodianPatch.status).toBe(403);
      const suspendedHelperPatch = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: viewerCookie,
          body: { catchphrase: "ยังไม่ได้ยืนยัน", expectedProfileRevision: 2 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(suspendedHelperPatch.status).toBe(403);

      // Owner confirms only selected helper(s); helper edits again; SA can confirm a new list.
      const confirmResponse = await confirmHelpersRoute(
        buildRequest(
          "POST",
          `/api/families/${familyAId}/members/${member.memberId}/helpers/confirm`,
          {
            cookie: targetCookie,
            body: { activeHelperUserIds: [viewerId], expectedCustodyRevision: 3 },
          },
        ),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(confirmResponse.status).toBe(200);
      const confirmed = (
        await readEnvelope<{ activeHelperUserIds: string[]; custodyRevision: number }>(
          confirmResponse,
        )
      ).data;
      expect(confirmed?.activeHelperUserIds).toEqual([viewerId]);
      expect(confirmed?.custodyRevision).toBe(4);
      const helperAfterConfirm = await updateMemberRoute(
        buildRequest("PATCH", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: viewerCookie,
          body: { catchphrase: "ยืนยันแล้วแก้ได้", expectedProfileRevision: 2 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(helperAfterConfirm.status).toBe(200);
      const badConfirm = await confirmHelpersRoute(
        buildRequest(
          "POST",
          `/api/families/${familyAId}/members/${member.memberId}/helpers/confirm`,
          {
            cookie: targetCookie,
            body: { activeHelperUserIds: [outsiderId], expectedCustodyRevision: 4 },
          },
        ),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(badConfirm.status).toBe(422);
      const saConfirm = await withSuperAdmin(() =>
        confirmHelpersRoute(
          buildRequest(
            "POST",
            `/api/families/${familyAId}/members/${member.memberId}/helpers/confirm`,
            {
              cookie: saCookie,
              body: { activeHelperUserIds: [], expectedCustodyRevision: 4 },
            },
          ),
          { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
        ),
      );
      expect(saConfirm.status).toBe(200);
      expect(
        (await readEnvelope<{ activeHelperUserIds: string[]; custodyRevision: number }>(saConfirm))
          .data,
      ).toMatchObject({
        activeHelperUserIds: [],
        custodyRevision: 5,
      });

      // Custodian reassignment is now blocked because owner is linked; owner (not SA) cannot use it.
      const custodianAfterOwner = await withSuperAdmin(() =>
        setCustodianRoute(
          buildRequest("PUT", `/api/families/${familyAId}/members/${member.memberId}/custodian`, {
            cookie: saCookie,
            body: { userId: viewerId, expectedCustodyRevision: 5 },
          }),
          { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
        ),
      );
      expect(custodianAfterOwner.status).toBe(409);
      const ownerCustodianAttempt = await setCustodianRoute(
        buildRequest("PUT", `/api/families/${familyAId}/members/${member.memberId}/custodian`, {
          cookie: targetCookie,
          body: { userId: viewerId, expectedCustodyRevision: 5 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(ownerCustodianAttempt.status).toBe(403);

      // Profile owner (viewer in Family) may blind-restore their own soft-deleted Member.
      const latestTree = await familyTreeRevision();
      const deleteMemberResponse = await deleteMemberRoute(
        buildRequest("DELETE", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: editorCookie,
          body: { confirm: true, expectedTreeRevision: latestTree },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(deleteMemberResponse.status).toBe(200);
      const afterOwnerDeleteTree =
        (await readEnvelope<{ treeRevision: number }>(deleteMemberResponse)).data?.treeRevision ??
        latestTree;
      const ownerRestore = await restoreMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members/${member.memberId}/restore`, {
          cookie: targetCookie,
          body: { expectedTreeRevision: afterOwnerDeleteTree },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(ownerRestore.status).toBe(200);
      const ownerRestored = (
        await readEnvelope<{ originalOwner: { userId: string } | null }>(ownerRestore)
      ).data;
      expect(ownerRestored?.originalOwner).toEqual({ userId: targetUserId });
      // Profile Helper cannot restore on behalf of the owner: viewer is suspended now.
      const deleteAgain = await deleteMemberRoute(
        buildRequest("DELETE", `/api/families/${familyAId}/members/${member.memberId}`, {
          cookie: editorCookie,
          body: { confirm: true, expectedTreeRevision: afterOwnerDeleteTree + 1 },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(deleteAgain.status).toBe(200);
      const treeAfterSecondDelete =
        (await readEnvelope<{ treeRevision: number }>(deleteAgain)).data?.treeRevision ??
        latestTree;
      const helperRestoreAttempt = await restoreMemberRoute(
        buildRequest("POST", `/api/families/${familyAId}/members/${member.memberId}/restore`, {
          cookie: viewerCookie,
          body: { expectedTreeRevision: treeAfterSecondDelete },
        }),
        { params: Promise.resolve({ familyId: familyAId, memberId: member.memberId }) },
      );
      expect(helperRestoreAttempt.status).toBe(403);
      treeRevision = treeAfterSecondDelete;
      expect(treeRevision).toBeGreaterThan(0);
    }, 300_000);
  },
);
