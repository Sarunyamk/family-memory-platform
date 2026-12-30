import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { GET as listMediaRoute } from "@/app/api/families/[familyId]/media/route";
import {
  GET as getMediaRoute,
  PATCH as patchMediaRoute,
} from "@/app/api/families/[familyId]/media/[mediaId]/route";
import { POST as hideMediaRoute } from "@/app/api/families/[familyId]/media/[mediaId]/hide/route";
import { POST as unhideMediaRoute } from "@/app/api/families/[familyId]/media/[mediaId]/unhide/route";
import { POST as accessRoute } from "@/app/api/families/[familyId]/media/[mediaId]/access/route";
import { POST as completeUploadRoute } from "@/app/api/families/[familyId]/media-uploads/[uploadId]/complete/route";
import { POST as initiateMemberUploadRoute } from "@/app/api/families/[familyId]/members/[memberId]/media-uploads/route";
import { GET as getMemberRoute } from "@/app/api/families/[familyId]/members/[memberId]/route";
import {
  DELETE as clearMemberImageRoute,
  PUT as setMemberImageRoute,
} from "@/app/api/families/[familyId]/members/[memberId]/images/[imageKind]/route";
import { MEDIA_AUDIT_ACTIONS, MEDIA_LIBRARY_POLICY } from "@/domain/constants/media";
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
  assertMediaManagerReplayAccess,
  getFamilyMediaDetail,
  listFamilyMedia,
} from "@/server/media/media-library";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const TEST_SECRET = "integration-test-secret-0123456789-abcdef";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `it11${RUN_ID}`;
const TEST_PASSPHRASE = "MediaLibrary2026!";

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.105.${((ipCounter - 1) % 200) + 1}`;
}

let keySeq = 0;
function nextKey(): string {
  keySeq += 1;
  return `idem-it11-${RUN_ID}-${String(keySeq).padStart(20, "0")}`;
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
  ip?: string;
  origin?: string | null;
  body?: unknown;
  idempotencyKey?: string | null;
};

function buildRequest(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  options: RequestOptions = {},
): Request {
  const headers = new Headers();
  if (options.origin !== null && method !== "GET") headers.set("origin", options.origin ?? BASE);
  if (options.cookie) headers.set("cookie", options.cookie);
  headers.set("x-forwarded-for", options.ip ?? nextIp());
  applyTestCsrfHeaders(headers, method);
  if (method !== "GET" && options.idempotencyKey !== null) {
    headers.set("idempotency-key", options.idempotencyKey ?? nextKey());
  }
  const body = options.body === undefined ? undefined : JSON.stringify(options.body);
  if (body !== undefined) headers.set("content-type", "application/json");
  return new Request(`${BASE}${path}`, { method, headers, body });
}

async function readEnvelope<T = Record<string, unknown>>(response: Response): Promise<Envelope<T>> {
  return (await response.json()) as Envelope<T>;
}

async function makeImageBuffer(seed: number): Promise<Buffer> {
  const width = 320;
  const height = 240;
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i += 1) {
    const offset = i * 3;
    raw[offset] = (i * 7 + seed * 11) % 256;
    raw[offset + 1] = (i * 13 + seed * 17) % 256;
    raw[offset + 2] = (i * 29 + seed * 23) % 256;
  }
  return sharp(raw, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 88 })
    .toBuffer();
}

type MediaItem = {
  mediaId: string;
  revision: number;
  visibility: "visible" | "hidden";
  consentHold: boolean;
  sourceMetadata: { name: string | null; photoDate: string | null; tagMemberIds: string[] };
  canEditMetadata: boolean;
  canManageVisibility: boolean;
  uploadedByMe: boolean;
  impact: { visibleReferenceCount: number };
};

describe.runIf(runDbTests)("media library (integration)", () => {
  let prisma: PrismaClient;
  let storage: InMemoryMediaObjectStorage;
  let familyId = "";
  let otherFamilyId = "";
  let ownerUserId = "";
  let viewerUserId = "";
  let outsiderUserId = "";
  let ownerCookie = "";
  let viewerCookie = "";
  let outsiderCookie = "";
  let memberAId = "";
  let memberBId = "";
  let imageOne: Buffer;
  let imageTwo: Buffer;
  let imageThree: Buffer;
  let imageFour: Buffer;
  let imageFive: Buffer;

  async function createCredentialUser(username: string): Promise<string> {
    const userId = randomUUID();
    const password = await hashPassword(TEST_PASSPHRASE);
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
      data: { userId, accountId: userId, providerId: "credential", password },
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

  async function createFamilyDirect(name: string, ownerId: string): Promise<string> {
    const family = await prisma.family.create({ data: { name, timezone: "Asia/Bangkok" } });
    await prisma.membership.create({
      data: { familyId: family.id, userId: ownerId, roles: ["family_owner"] },
    });
    return family.id;
  }

  async function cleanupTestData(): Promise<void> {
    const users = await prisma.user.findMany({
      where: { username: { startsWith: PREFIX } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);
    const families = await prisma.family.findMany({
      where: { name: { startsWith: PREFIX } },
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
    const members = await prisma.member.findMany({
      where: { familyId: { in: familyIds } },
      select: { id: true },
    });
    const memberIds = members.map((member) => member.id);
    // Audit events are append-only (DB trigger blocks deletes); their UUID
    // family/actor references become historical and contain no fixture text.

    if (mediaIds.length > 0 || memberIds.length > 0) {
      await prisma.mediaReference.deleteMany({
        where: {
          OR: [
            ...(mediaIds.length > 0 ? [{ mediaId: { in: mediaIds } }] : []),
            ...(memberIds.length > 0 ? [{ ownerId: { in: memberIds } }] : []),
          ],
        },
      });
    }
    if (familyIds.length > 0) {
      await prisma.member.updateMany({
        where: { familyId: { in: familyIds } },
        data: { portraitMediaId: null, cardImageMediaId: null },
      });
    }
    if (mediaIds.length > 0) {
      await prisma.mediaVariant.deleteMany({ where: { mediaId: { in: mediaIds } } });
      await prisma.mediaUpload.deleteMany({
        where: {
          OR: [
            { mediaId: { in: mediaIds } },
            ...(familyIds.length > 0 ? [{ familyId: { in: familyIds } }] : []),
          ],
        },
      });
      await prisma.media.deleteMany({ where: { id: { in: mediaIds } } });
    }
    if (userIds.length > 0) {
      await prisma.idempotencyRecord.deleteMany({
        where: { actorScope: { in: userIds.map((id) => `user:${id}`) } },
      });
      await prisma.membership.deleteMany({ where: { userId: { in: userIds } } });
    }
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.105." } } });
    if (familyIds.length > 0) {
      await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
    }
    if (userIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
  }

  async function uploadMemberProfileImage(params: {
    memberId: string;
    purpose: "profile_portrait" | "profile_card_image";
    bytes: Buffer;
    name: string;
    photoDate: string;
  }): Promise<string> {
    const initiated = await initiateMemberUploadRoute(
      buildRequest("POST", `/api/families/${familyId}/members/${params.memberId}/media-uploads`, {
        cookie: ownerCookie,
        body: {
          purpose: params.purpose,
          declaredByteSize: params.bytes.byteLength,
          declaredMimeType: "image/jpeg",
          consentAttestation: true,
          aiGenerated: false,
          sourceMetadata: { name: params.name, photoDate: params.photoDate },
        },
      }),
      { params: Promise.resolve({ familyId, memberId: params.memberId }) },
    );
    expect(initiated.status).toBe(201);
    const initEnvelope = await readEnvelope<{
      uploadId: string;
      uploadAuthorization: { url: string };
    }>(initiated);
    const uploadId = initEnvelope.data?.uploadId;
    const url = initEnvelope.data?.uploadAuthorization.url;
    if (!uploadId || !url) throw new Error("Missing member upload authorization");
    storage.putAtUploadUrl(url, params.bytes, "image/jpeg");
    const completed = await completeUploadRoute(
      buildRequest("POST", `/api/families/${familyId}/media-uploads/${uploadId}/complete`, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId, uploadId }) },
    );
    expect(completed.status).toBe(201);
    const mediaId = (await readEnvelope<{ mediaId: string }>(completed)).data?.mediaId;
    if (!mediaId) throw new Error("Missing completed media id");
    return mediaId;
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = BASE;
    process.env.BETTER_AUTH_SECRET = TEST_SECRET;
    resetServerEnvCacheForTests();
    resetAuthCacheForTests();
    prisma = getPrisma();
    storage = new InMemoryMediaObjectStorage();
    setMediaObjectStorageForTests(storage);
    await cleanupTestData();

    imageOne = await makeImageBuffer(1);
    imageTwo = await makeImageBuffer(2);
    imageThree = await makeImageBuffer(3);
    imageFour = await makeImageBuffer(4);
    imageFive = await makeImageBuffer(5);

    ownerUserId = await createCredentialUser(`${PREFIX}_owner`);
    viewerUserId = await createCredentialUser(`${PREFIX}_viewer`);
    outsiderUserId = await createCredentialUser(`${PREFIX}_outsider`);
    familyId = await createFamilyDirect(`${PREFIX} Family A`, ownerUserId);
    otherFamilyId = await createFamilyDirect(`${PREFIX} Family B`, outsiderUserId);
    await prisma.membership.create({
      data: { familyId, userId: viewerUserId, roles: ["family_viewer"] },
    });
    const memberA = await prisma.member.create({
      data: {
        familyId,
        nickname: `${PREFIX} Member A`,
        birthYear: 2480,
        birthYearUnknown: false,
        custodianUserId: ownerUserId,
      },
    });
    const memberB = await prisma.member.create({
      data: {
        familyId,
        nickname: `${PREFIX} Member B`,
        birthYear: 2510,
        birthYearUnknown: false,
        custodianUserId: ownerUserId,
      },
    });
    memberAId = memberA.id;
    memberBId = memberB.id;

    ownerCookie = await signIn(`${PREFIX}_owner`);
    viewerCookie = await signIn(`${PREFIX}_viewer`);
    outsiderCookie = await signIn(`${PREFIX}_outsider`);
  }, 300_000);

  afterAll(async () => {
    await cleanupTestData();
    resetMediaObjectStorageProvider();
    resetAuthCacheForTests();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 300_000);

  it("lists, searches, paginates, and guards visible library reads", async () => {
    const mediaOne = await uploadMemberProfileImage({
      memberId: memberAId,
      purpose: "profile_portrait",
      bytes: imageOne,
      name: "ภาพครอบครัวใหญ่",
      photoDate: "2510",
    });
    const mediaTwo = await uploadMemberProfileImage({
      memberId: memberBId,
      purpose: "profile_card_image",
      bytes: imageTwo,
      name: "ภาพทะเล",
      photoDate: "2515",
    });

    const list = await listMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media`, { cookie: viewerCookie }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(list.status).toBe(200);
    expect(list.headers.get("cache-control")).toBe("no-store");
    const listEnvelope = await readEnvelope<{
      items: MediaItem[];
      pageInfo: { nextCursor: string | null; hasMore: boolean };
    }>(list);
    expect(listEnvelope.data?.items.map((item) => item.mediaId)).toEqual([mediaTwo, mediaOne]);
    expect(listEnvelope.data?.items[0]).toMatchObject({
      uploadedByMe: false,
      canEditMetadata: false,
      canManageVisibility: false,
      visibility: "visible",
      sourceMetadata: { name: "ภาพทะเล", photoDate: "2515", tagMemberIds: [] },
    });
    expect(MEDIA_LIBRARY_POLICY.familyVisibleContextTypes).toContain("member");

    const search = await listMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media?query=${encodeURIComponent("ทะเล")}`, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(
      (await readEnvelope<{ items: MediaItem[] }>(search)).data?.items.map((item) => item.mediaId),
    ).toEqual([mediaTwo]);

    const pageOne = await listMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media?limit=1`, { cookie: viewerCookie }),
      { params: Promise.resolve({ familyId }) },
    );
    const pageOneEnvelope = await readEnvelope<{
      items: MediaItem[];
      pageInfo: { nextCursor: string | null; hasMore: boolean };
    }>(pageOne);
    expect(pageOneEnvelope.data?.items.map((item) => item.mediaId)).toEqual([mediaTwo]);
    expect(pageOneEnvelope.data?.pageInfo.hasMore).toBe(true);
    const cursor = pageOneEnvelope.data?.pageInfo.nextCursor;
    if (!cursor) throw new Error("Expected page cursor");
    const pageTwo = await listMediaRoute(
      buildRequest(
        "GET",
        `/api/families/${familyId}/media?limit=1&cursor=${encodeURIComponent(cursor)}`,
        { cookie: viewerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    const pageTwoEnvelope = await readEnvelope<{
      items: MediaItem[];
      pageInfo: { hasMore: boolean; nextCursor: string | null };
    }>(pageTwo);
    expect(pageTwoEnvelope.data?.items.map((item) => item.mediaId)).toEqual([mediaOne]);
    expect(pageTwoEnvelope.data?.pageInfo).toEqual({ hasMore: false, nextCursor: null });

    const hiddenAsViewer = await listMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media?status=hidden`, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect((await readEnvelope<{ items: MediaItem[] }>(hiddenAsViewer)).data?.items).toEqual([]);

    const outsiderList = await listMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media`, { cookie: outsiderCookie }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(outsiderList.status).toBe(404);

    const detail = await getMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media/${mediaTwo}`, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId, mediaId: mediaTwo }) },
    );
    expect(detail.status).toBe(200);
    expect((await readEnvelope<MediaItem>(detail)).data).toMatchObject({
      mediaId: mediaTwo,
      canEditMetadata: false,
      canManageVisibility: false,
      impact: { visibleReferenceCount: 0 },
    });
    const outsiderDetail = await getMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media/${mediaTwo}`, {
        cookie: outsiderCookie,
      }),
      { params: Promise.resolve({ familyId, mediaId: mediaTwo }) },
    );
    expect(outsiderDetail.status).toBe(404);

    // A file cannot be reused across Families even if the caller knows its id.
    const crossFamilyUpload = await initiateMemberUploadRoute(
      buildRequest("POST", `/api/families/${otherFamilyId}/members/${memberAId}/media-uploads`, {
        cookie: outsiderCookie,
        body: {
          purpose: "profile_portrait",
          declaredByteSize: 100,
          declaredMimeType: "image/jpeg",
        },
      }),
      { params: Promise.resolve({ familyId: otherFamilyId, memberId: memberAId }) },
    );
    expect(crossFamilyUpload.status).toBe(404);
  }, 120_000);

  it("edits optional source metadata with uploader/FO rules, validation, audit, and conflict latest", async () => {
    const mediaId = await uploadMemberProfileImage({
      memberId: memberAId,
      purpose: "profile_portrait",
      bytes: imageThree,
      name: "ภาพเดิม",
      photoDate: "2509",
    });
    const viewerPatch = await patchMediaRoute(
      buildRequest("PATCH", `/api/families/${familyId}/media/${mediaId}`, {
        cookie: viewerCookie,
        body: { name: "viewer cannot edit", expectedMediaRevision: 1 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(viewerPatch.status).toBe(403);

    const invalidTags = await patchMediaRoute(
      buildRequest("PATCH", `/api/families/${familyId}/media/${mediaId}`, {
        cookie: ownerCookie,
        body: { tagMemberIds: [randomUUID()], expectedMediaRevision: 1 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(invalidTags.status).toBe(422);
    expect((await readEnvelope(invalidTags)).error?.fieldErrors).toContainEqual({
      field: "tagMemberIds",
      code: "INVALID_MEMBER",
    });

    const updated = await patchMediaRoute(
      buildRequest("PATCH", `/api/families/${familyId}/media/${mediaId}`, {
        cookie: ownerCookie,
        body: {
          name: "ภาพคุณปู่",
          photoDate: "2511",
          tagMemberIds: [memberBId],
          expectedMediaRevision: 1,
        },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(updated.status).toBe(200);
    const updatedEnvelope = await readEnvelope<MediaItem>(updated);
    expect(updatedEnvelope.data).toMatchObject({
      mediaId,
      revision: 2,
      sourceMetadata: { name: "ภาพคุณปู่", photoDate: "2511", tagMemberIds: [memberBId] },
      canEditMetadata: true,
      canManageVisibility: true,
    });
    const audit = await prisma.auditEvent.findFirst({
      where: { action: MEDIA_AUDIT_ACTIONS.sourceMetadataUpdate, targetId: mediaId },
    });
    expect(audit?.changeSummary).toMatchObject({
      fields: ["name", "photoDate", "tagMemberIds"],
      revisionBefore: 1,
      revisionAfter: 2,
    });

    const stale = await patchMediaRoute(
      buildRequest("PATCH", `/api/families/${familyId}/media/${mediaId}`, {
        cookie: ownerCookie,
        body: { name: "ค่าที่ค้างอยู่", expectedMediaRevision: 1 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(stale.status).toBe(409);
    const staleEnvelope = await readEnvelope(stale);
    expect(staleEnvelope.error?.code).toBe("REVISION_CONFLICT");
    expect(staleEnvelope.error?.details?.latest).toMatchObject({
      mediaId,
      revision: 2,
      sourceMetadata: { name: "ภาพคุณปู่", photoDate: "2511", tagMemberIds: [memberBId] },
    });

    // Clearing optional metadata is allowed; Event Date/source audience fields cannot be sent.
    const cleared = await patchMediaRoute(
      buildRequest("PATCH", `/api/families/${familyId}/media/${mediaId}`, {
        cookie: ownerCookie,
        body: { name: null, photoDate: null, tagMemberIds: null, expectedMediaRevision: 2 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(cleared.status).toBe(200);
    expect((await readEnvelope<MediaItem>(cleared)).data).toMatchObject({
      revision: 3,
      sourceMetadata: { name: null, photoDate: null, tagMemberIds: [] },
    });

    const unknownField = await patchMediaRoute(
      buildRequest("PATCH", `/api/families/${familyId}/media/${mediaId}`, {
        cookie: ownerCookie,
        body: { visibility: "hidden", expectedMediaRevision: 3 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(unknownField.status).toBe(422);
  }, 120_000);

  it("hides/unhides with impact confirmation, placeholders, access revocation, idempotent replay, and consent hold", async () => {
    const mediaId = await uploadMemberProfileImage({
      memberId: memberAId,
      purpose: "profile_portrait",
      bytes: imageFour,
      name: "ภาพสำหรับซ่อน",
      photoDate: "2512",
    });

    // Attach the media to two profile refs (member A portrait, member B cardImage).
    const setPortrait = await setMemberImageRoute(
      buildRequest("PUT", `/api/families/${familyId}/members/${memberAId}/images/portrait`, {
        cookie: ownerCookie,
        body: { mediaId, expectedProfileRevision: 1 },
      }),
      { params: Promise.resolve({ familyId, memberId: memberAId, imageKind: "portrait" }) },
    );
    expect(setPortrait.status).toBe(200);
    const setCard = await setMemberImageRoute(
      buildRequest("PUT", `/api/families/${familyId}/members/${memberBId}/images/cardImage`, {
        cookie: ownerCookie,
        body: { mediaId, expectedProfileRevision: 1 },
      }),
      { params: Promise.resolve({ familyId, memberId: memberBId, imageKind: "cardImage" }) },
    );
    expect(setCard.status).toBe(200);

    const detail = await getMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media/${mediaId}`, { cookie: ownerCookie }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect((await readEnvelope<MediaItem>(detail)).data?.impact.visibleReferenceCount).toBe(2);

    const accessBefore = await accessRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/access`, {
        cookie: viewerCookie,
        body: { variant: "thumbnail" },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(accessBefore.status).toBe(200);

    const viewerHide = await hideMediaRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/hide`, {
        cookie: viewerCookie,
        body: { confirmImpact: true, expectedMediaRevision: 1 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(viewerHide.status).toBe(403);

    const missingKey = await hideMediaRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/hide`, {
        cookie: ownerCookie,
        idempotencyKey: null,
        body: { confirmImpact: true, expectedMediaRevision: 1 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(missingKey.status).toBe(400);
    expect((await readEnvelope(missingKey)).error?.code).toBe("IDEMPOTENCY_KEY_REQUIRED");

    const hideKey = nextKey();
    const hideBody = { confirmImpact: true, expectedMediaRevision: 1 };
    const hidden = await hideMediaRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/hide`, {
        cookie: ownerCookie,
        idempotencyKey: hideKey,
        body: hideBody,
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(hidden.status).toBe(200);
    expect((await readEnvelope<MediaItem>(hidden)).data).toMatchObject({
      visibility: "hidden",
      revision: 2,
      impact: { visibleReferenceCount: 2 },
    });

    // Replaying the same K2 key returns the stored result without a second bump.
    const replayed = await hideMediaRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/hide`, {
        cookie: ownerCookie,
        idempotencyKey: hideKey,
        body: hideBody,
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(replayed.status).toBe(200);
    expect((await readEnvelope<MediaItem>(replayed)).data?.revision).toBe(2);
    expect(
      await prisma.auditEvent.count({
        where: { action: MEDIA_AUDIT_ACTIONS.sourceHide, targetId: mediaId },
      }),
    ).toBe(1);

    const accessHidden = await accessRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/access`, {
        cookie: viewerCookie,
        body: { variant: "thumbnail" },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(accessHidden.status).toBe(404);

    const hiddenDetailViewer = await getMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media/${mediaId}`, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(hiddenDetailViewer.status).toBe(404);
    const hiddenMember = await getMemberRoute(
      buildRequest("GET", `/api/families/${familyId}/members/${memberAId}`, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId, memberId: memberAId }) },
    );
    expect(
      (
        await readEnvelope<{
          portrait: { mediaId: string | null; placeholder: boolean; reason: string | null };
        }>(hiddenMember)
      ).data?.portrait,
    ).toEqual({ mediaId: null, placeholder: true, reason: "hidden" });

    const hiddenListOwner = await listMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media?status=hidden`, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(
      (await readEnvelope<{ items: MediaItem[] }>(hiddenListOwner)).data?.items.map(
        (item) => item.mediaId,
      ),
    ).toContain(mediaId);
    const hiddenListViewer = await listMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media?status=hidden`, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect((await readEnvelope<{ items: MediaItem[] }>(hiddenListViewer)).data?.items).toEqual([]);

    const viewerUnhide = await unhideMediaRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/unhide`, {
        cookie: viewerCookie,
        body: { confirmImpact: true, expectedMediaRevision: 2 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(viewerUnhide.status).toBe(404);

    const unhidden = await unhideMediaRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/unhide`, {
        cookie: ownerCookie,
        body: { confirmImpact: true, expectedMediaRevision: 2 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(unhidden.status).toBe(200);
    expect((await readEnvelope<MediaItem>(unhidden)).data).toMatchObject({
      visibility: "visible",
      revision: 3,
    });
    const accessRestored = await accessRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/access`, {
        cookie: viewerCookie,
        body: { variant: "thumbnail" },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(accessRestored.status).toBe(200);

    // Consent hold blocks access, metadata edits, and unhide; hide still adds protection.
    await prisma.media.update({ where: { id: mediaId }, data: { consentHold: true } });
    const visibleListOnHold = await listMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media`, { cookie: viewerCookie }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(
      (await readEnvelope<{ items: MediaItem[] }>(visibleListOnHold)).data?.items.map(
        (item) => item.mediaId,
      ),
    ).not.toContain(mediaId);
    const accessOnHold = await accessRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/access`, {
        cookie: viewerCookie,
        body: { variant: "thumbnail" },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(accessOnHold.status).toBe(409);
    expect((await readEnvelope(accessOnHold)).error?.code).toBe("CONSENT_HOLD");
    const editOnHold = await patchMediaRoute(
      buildRequest("PATCH", `/api/families/${familyId}/media/${mediaId}`, {
        cookie: ownerCookie,
        body: { name: "cannot edit on hold", expectedMediaRevision: 3 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(editOnHold.status).toBe(409);
    expect((await readEnvelope(editOnHold)).error?.code).toBe("CONSENT_HOLD");
    const hideWhileOnHold = await hideMediaRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/hide`, {
        cookie: ownerCookie,
        body: { confirmImpact: true, expectedMediaRevision: 3 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(hideWhileOnHold.status).toBe(200);
    const blockedUnhide = await unhideMediaRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/unhide`, {
        cookie: ownerCookie,
        body: { confirmImpact: true, expectedMediaRevision: 4 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(blockedUnhide.status).toBe(409);
    expect((await readEnvelope(blockedUnhide)).error?.code).toBe("CONSENT_HOLD");

    await prisma.media.update({ where: { id: mediaId }, data: { consentHold: false } });
    const unhideAfterHold = await unhideMediaRoute(
      buildRequest("POST", `/api/families/${familyId}/media/${mediaId}/unhide`, {
        cookie: ownerCookie,
        body: { confirmImpact: true, expectedMediaRevision: 4 },
      }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect(unhideAfterHold.status).toBe(200);
    expect((await readEnvelope<MediaItem>(unhideAfterHold)).data?.revision).toBe(5);

    // Removing the target references keeps the Media row for library/cleanup.
    const clearPortrait = await clearMemberImageRoute(
      buildRequest("DELETE", `/api/families/${familyId}/members/${memberAId}/images/portrait`, {
        cookie: ownerCookie,
        body: { expectedProfileRevision: 2 },
      }),
      { params: Promise.resolve({ familyId, memberId: memberAId, imageKind: "portrait" }) },
    );
    expect(clearPortrait.status).toBe(200);
    expect(await prisma.media.count({ where: { id: mediaId } })).toBe(1);
    const clearedDetail = await getMediaRoute(
      buildRequest("GET", `/api/families/${familyId}/media/${mediaId}`, { cookie: ownerCookie }),
      { params: Promise.resolve({ familyId, mediaId }) },
    );
    expect((await readEnvelope<MediaItem>(clearedDetail)).data?.impact.visibleReferenceCount).toBe(
      1,
    );
  }, 180_000);

  it("re-checks current manager rights for replay access and keeps hidden media out of direct reads", async () => {
    const mediaId = await uploadMemberProfileImage({
      memberId: memberAId,
      purpose: "profile_portrait",
      bytes: imageFive,
      name: "ภาพสำหรับตรวจ replay",
      photoDate: "2513",
    });
    await prisma.media.update({ where: { id: mediaId }, data: { visibility: "hidden" } });
    await expect(
      getFamilyMediaDetail({
        db: prisma,
        actor: await prisma.user.findUniqueOrThrow({ where: { id: ownerUserId } }),
        familyId,
        mediaId,
      }),
    ).resolves.toMatchObject({ visibility: "hidden", canEditMetadata: true });
    await expect(
      getFamilyMediaDetail({
        db: prisma,
        actor: await prisma.user.findUniqueOrThrow({ where: { id: viewerUserId } }),
        familyId,
        mediaId,
      }),
    ).rejects.toMatchObject({ status: 404 });

    // Viewer is not a manager, so a stored mutation response must not replay.
    await expect(
      assertMediaManagerReplayAccess({
        db: prisma,
        actor: await prisma.user.findUniqueOrThrow({ where: { id: viewerUserId } }),
        familyId,
        mediaId,
        mode: "hide",
      }),
    ).rejects.toMatchObject({ status: 404 });
    await prisma.media.update({
      where: { id: mediaId },
      data: { consentHold: true },
    });
    await expect(
      assertMediaManagerReplayAccess({
        db: prisma,
        actor: await prisma.user.findUniqueOrThrow({ where: { id: ownerUserId } }),
        familyId,
        mediaId,
        mode: "unhide",
      }),
    ).rejects.toMatchObject({ status: 409 });
    const owner = await prisma.user.findUniqueOrThrow({ where: { id: ownerUserId } });
    await expect(
      listFamilyMedia({ db: prisma, actor: owner, familyId, query: { status: "hidden" } }),
    ).resolves.toMatchObject({ items: expect.any(Array) });
  }, 120_000);
});
