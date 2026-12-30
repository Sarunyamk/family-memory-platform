import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { MEDIA_AUDIT_ACTIONS } from "@/domain/constants/media";
import { POST as completeUploadRoute } from "@/app/api/families/[familyId]/media-uploads/[uploadId]/complete/route";
import { POST as duplicateChoiceRoute } from "@/app/api/families/[familyId]/media-uploads/[uploadId]/duplicate-choice/route";
import { POST as initiateMemberUploadRoute } from "@/app/api/families/[familyId]/members/[memberId]/media-uploads/route";
import { POST as initiateMemoryDraftUploadRoute } from "@/app/api/families/[familyId]/memories/[memoryId]/draft/media-uploads/route";
import { PUT as setMemberImageRoute } from "@/app/api/families/[familyId]/members/[memberId]/images/[imageKind]/route";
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

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const TEST_SECRET = "integration-test-secret-0123456789-abcdef";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `it11d${RUN_ID}`;
const TEST_PASSPHRASE = "MediaDuplicate2026!";

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.106.${((ipCounter - 1) % 200) + 1}`;
}
let keySeq = 0;
function nextKey(): string {
  keySeq += 1;
  return `idem-it11d-${RUN_ID}-${String(keySeq).padStart(20, "0")}`;
}

type Envelope<T = Record<string, unknown>> = {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string; fieldErrors?: Array<{ field: string; code: string }> };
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
  const width = 200;
  const height = 160;
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i += 1) {
    const offset = i * 3;
    raw[offset] = (i * 5 + seed * 13) % 256;
    raw[offset + 1] = (i * 11 + seed * 17) % 256;
    raw[offset + 2] = (i * 19 + seed * 23) % 256;
  }
  return sharp(raw, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 88 })
    .toBuffer();
}

type CompleteData =
  | {
      status: "ready";
      mediaId: string;
      type: "image";
      purpose: string;
      mimeType: string;
      width: number;
      height: number;
      bytes: number;
      variants: Array<{ kind: string; bytes: number }>;
    }
  | {
      status: "duplicate_choice_required";
      uploadId: string;
      purpose: string;
      duplicateCandidates: Array<{
        mediaId: string;
        purpose: string;
        width: number | null;
        height: number | null;
        sourceMetadata: { name: string | null; photoDate: string | null };
      }>;
    };

type ChoiceData =
  | {
      choice: "use_existing";
      status: "ready";
      mediaId: string;
      type: "image";
      purpose: string;
      mimeType: string;
      width: number | null;
      height: number | null;
    }
  | {
      choice: "upload_new";
      status: "ready";
      mediaId: string;
      type: "image";
      purpose: string;
      mimeType: string;
      width: number;
      height: number;
      bytes: number;
    };

describe.runIf(runDbTests)("media duplicate detection (integration)", () => {
  let prisma: PrismaClient;
  let storage: InMemoryMediaObjectStorage;
  let familyId = "";
  let ownerUserId = "";
  let viewerUserId = "";
  let ownerCookie = "";
  let viewerCookie = "";
  let memberId = "";
  let imageA: Buffer;
  let imageB: Buffer;
  let imageC: Buffer;
  let imageD: Buffer;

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
      where: { familyId: { in: familyIds } },
      select: { id: true },
    });
    const mediaIds = media.map((item) => item.id);
    const members = await prisma.member.findMany({
      where: { familyId: { in: familyIds } },
      select: { id: true },
    });
    const memberIds = members.map((member) => member.id);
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
      await prisma.memory.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.member.updateMany({
        where: { familyId: { in: familyIds } },
        data: { portraitMediaId: null, cardImageMediaId: null },
      });
      await prisma.mediaVariant.deleteMany({ where: { media: { familyId: { in: familyIds } } } });
      await prisma.mediaUpload.deleteMany({ where: { familyId: { in: familyIds } } });
    }
    if (mediaIds.length > 0) await prisma.media.deleteMany({ where: { id: { in: mediaIds } } });
    if (userIds.length > 0) {
      await prisma.idempotencyRecord.deleteMany({
        where: { actorScope: { in: userIds.map((id) => `user:${id}`) } },
      });
      await prisma.membership.deleteMany({ where: { userId: { in: userIds } } });
    }
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.106." } } });
    if (familyIds.length > 0) await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
    if (userIds.length > 0) await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }

  async function initiateAndPut(
    bytes: Buffer,
    name: string,
  ): Promise<{ uploadId: string; tempKey: string }> {
    const initiated = await initiateMemberUploadRoute(
      buildRequest("POST", `/api/families/${familyId}/members/${memberId}/media-uploads`, {
        cookie: ownerCookie,
        body: {
          purpose: "profile_portrait",
          declaredByteSize: bytes.byteLength,
          declaredMimeType: "image/jpeg",
          consentAttestation: true,
          aiGenerated: false,
          sourceMetadata: { name, photoDate: "2514" },
        },
      }),
      { params: Promise.resolve({ familyId, memberId }) },
    );
    expect(initiated.status).toBe(201);
    const envelope = await readEnvelope<{
      uploadId: string;
      uploadAuthorization: { url: string };
    }>(initiated);
    const uploadId = envelope.data?.uploadId;
    const url = envelope.data?.uploadAuthorization.url;
    if (!uploadId || !url) throw new Error("Missing upload authorization");
    const tempKey = storage.putAtUploadUrl(url, bytes, "image/jpeg");
    return { uploadId, tempKey };
  }

  async function initiateMemoryAndPut(
    memoryId: string,
    bytes: Buffer,
    name: string,
  ): Promise<{ uploadId: string; tempKey: string }> {
    const initiated = await initiateMemoryDraftUploadRoute(
      buildRequest("POST", `/api/families/${familyId}/memories/${memoryId}/draft/media-uploads`, {
        cookie: ownerCookie,
        body: {
          purpose: "memory_scene_image",
          declaredByteSize: bytes.byteLength,
          declaredMimeType: "image/jpeg",
          consentAttestation: true,
          aiGenerated: false,
          sourceMetadata: { name, photoDate: "2514" },
        },
      }),
      { params: Promise.resolve({ familyId, memoryId }) },
    );
    expect(initiated.status).toBe(201);
    const envelope = await readEnvelope<{
      uploadId: string;
      uploadAuthorization: { url: string };
    }>(initiated);
    const uploadId = envelope.data?.uploadId;
    const url = envelope.data?.uploadAuthorization.url;
    if (!uploadId || !url) throw new Error("Missing memory upload authorization");
    const tempKey = storage.putAtUploadUrl(url, bytes, "image/jpeg");
    return { uploadId, tempKey };
  }

  async function complete(
    uploadId: string,
    options: { key?: string; cookie?: string } = {},
  ): Promise<{ status: number; envelope: Envelope<CompleteData> }> {
    const response = await completeUploadRoute(
      buildRequest("POST", `/api/families/${familyId}/media-uploads/${uploadId}/complete`, {
        cookie: options.cookie ?? ownerCookie,
        ...(options.key ? { idempotencyKey: options.key } : {}),
      }),
      { params: Promise.resolve({ familyId, uploadId }) },
    );
    return { status: response.status, envelope: await readEnvelope<CompleteData>(response) };
  }

  async function choose(
    uploadId: string,
    body: unknown,
    options: { key?: string; cookie?: string } = {},
  ): Promise<{ status: number; envelope: Envelope<ChoiceData> }> {
    const response = await duplicateChoiceRoute(
      buildRequest("POST", `/api/families/${familyId}/media-uploads/${uploadId}/duplicate-choice`, {
        cookie: options.cookie ?? ownerCookie,
        body,
        ...(options.key ? { idempotencyKey: options.key } : {}),
      }),
      { params: Promise.resolve({ familyId, uploadId }) },
    );
    return { status: response.status, envelope: await readEnvelope<ChoiceData>(response) };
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
    imageA = await makeImageBuffer(1);
    imageB = await makeImageBuffer(2);
    imageC = await makeImageBuffer(3);
    imageD = await makeImageBuffer(4);

    ownerUserId = await createCredentialUser(`${PREFIX}_owner`);
    viewerUserId = await createCredentialUser(`${PREFIX}_viewer`);
    const family = await prisma.family.create({
      data: { name: `${PREFIX} Family`, timezone: "Asia/Bangkok" },
    });
    familyId = family.id;
    await prisma.membership.create({
      data: { familyId, userId: ownerUserId, roles: ["family_owner"] },
    });
    await prisma.membership.create({
      data: { familyId, userId: viewerUserId, roles: ["family_viewer"] },
    });
    const member = await prisma.member.create({
      data: {
        familyId,
        nickname: `${PREFIX} Member`,
        birthYear: 2480,
        birthYearUnknown: false,
        custodianUserId: ownerUserId,
      },
    });
    memberId = member.id;
    ownerCookie = await signIn(`${PREFIX}_owner`);
    viewerCookie = await signIn(`${PREFIX}_viewer`);
  }, 300_000);

  afterAll(async () => {
    await cleanupTestData();
    resetMediaObjectStorageProvider();
    resetAuthCacheForTests();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 300_000);

  it("detects exact duplicates, keeps temp for choice, excludes hidden files, and stores input hash", async () => {
    const first = await initiateAndPut(imageA, "ภาพต้นฉบับ");
    const firstComplete = await complete(first.uploadId);
    expect(firstComplete.status).toBe(201);
    if (firstComplete.envelope.data?.status !== "ready") throw new Error("Expected ready");
    const originalMediaId = firstComplete.envelope.data.mediaId;
    const original = await prisma.media.findUniqueOrThrow({ where: { id: originalMediaId } });
    expect(original.inputSha256).toMatch(/^[0-9a-f]{64}$/);

    const second = await initiateAndPut(imageA, "ภาพซ้ำ");
    const secondKey = nextKey();
    const secondComplete = await complete(second.uploadId, { key: secondKey });
    expect(secondComplete.status).toBe(200);
    expect(secondComplete.envelope.data).toMatchObject({
      status: "duplicate_choice_required",
      uploadId: second.uploadId,
      duplicateCandidates: [
        {
          mediaId: originalMediaId,
          purpose: "profile_portrait",
          sourceMetadata: { name: "ภาพต้นฉบับ", photoDate: "2514" },
        },
      ],
    });
    const waiting = await prisma.mediaUpload.findUniqueOrThrow({ where: { id: second.uploadId } });
    expect(waiting.status).toBe("uploading");
    expect(waiting.tempKey).toBe(second.tempKey);
    expect(storage.objects.has(second.tempKey)).toBe(true);
    expect(
      await prisma.media.count({ where: { familyId, inputSha256: original.inputSha256 } }),
    ).toBe(1);

    // Replay while candidate is visible returns the same candidate list.
    const replayVisible = await complete(second.uploadId, { key: secondKey });
    expect(replayVisible.status).toBe(200);
    expect(
      (
        replayVisible.envelope.data as Extract<
          CompleteData,
          { status: "duplicate_choice_required" }
        >
      ).duplicateCandidates[0]?.mediaId,
    ).toBe(originalMediaId);

    // While hidden, the candidate is neither offered nor replayed.
    await prisma.media.update({ where: { id: originalMediaId }, data: { visibility: "hidden" } });
    const replayHidden = await complete(second.uploadId, { key: secondKey });
    expect(replayHidden.status).toBe(404);
    const third = await initiateAndPut(imageA, "ภาพที่สาม");
    const thirdComplete = await complete(third.uploadId);
    expect(thirdComplete.status).toBe(201);
    if (thirdComplete.envelope.data?.status !== "ready") throw new Error("Expected ready");
    const newMediaId = thirdComplete.envelope.data.mediaId;
    expect(newMediaId).not.toBe(originalMediaId);
    const newMedia = await prisma.media.findUniqueOrThrow({ where: { id: newMediaId } });
    expect(newMedia.inputSha256).toBe(original.inputSha256);
    expect(
      (await prisma.media.findMany({ where: { familyId, visibility: "visible" } })).map(
        (item) => item.id,
      ),
    ).not.toContain(originalMediaId);

    // Viewer is not the uploader and cannot read or resolve the upload.
    const other = await initiateAndPut(imageB, "ภาพอื่น");
    const viewerComplete = await complete(other.uploadId, { cookie: viewerCookie });
    expect(viewerComplete.status).toBe(404);
  }, 120_000);

  it("resolves use_existing atomically, re-checks candidate rights, and replays safely", async () => {
    const originalUpload = await initiateAndPut(imageC, "ภาพเดิมสำหรับใช้ซ้ำ");
    const originalComplete = await complete(originalUpload.uploadId);
    if (originalComplete.envelope.data?.status !== "ready") throw new Error("Expected ready");
    const existingMediaId = originalComplete.envelope.data.mediaId;

    const duplicateUpload = await initiateAndPut(imageC, "ภาพซ้ำสำหรับใช้เดิม");
    const duplicateComplete = await complete(duplicateUpload.uploadId);
    expect(duplicateComplete.envelope.data?.status).toBe("duplicate_choice_required");

    // Hidden/other file and unknown ids are rejected generically.
    const otherUpload = await initiateAndPut(imageD, "ภาพอื่นสำหรับเทียบ");
    const otherComplete = await complete(otherUpload.uploadId);
    if (otherComplete.envelope.data?.status !== "ready") throw new Error("Expected ready");
    const wrongExisting = await choose(duplicateUpload.uploadId, {
      choice: "use_existing",
      existingMediaId: otherComplete.envelope.data.mediaId,
    });
    expect(wrongExisting.status).toBe(409);
    expect(wrongExisting.envelope.error?.code).toBe("STATE_CONFLICT");

    const missingKey = await duplicateChoiceRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/media-uploads/${duplicateUpload.uploadId}/duplicate-choice`,
        {
          cookie: ownerCookie,
          idempotencyKey: null,
          body: { choice: "use_existing", existingMediaId },
        },
      ),
      { params: Promise.resolve({ familyId, uploadId: duplicateUpload.uploadId }) },
    );
    expect(missingKey.status).toBe(400);
    expect((await readEnvelope(missingKey)).error?.code).toBe("IDEMPOTENCY_KEY_REQUIRED");

    const mediaCountBeforeChoice = await prisma.media.count({ where: { familyId } });
    const choiceKey = nextKey();
    const resolved = await choose(
      duplicateUpload.uploadId,
      { choice: "use_existing", existingMediaId },
      { key: choiceKey },
    );
    expect(resolved.status).toBe(200);
    expect(resolved.envelope.data).toMatchObject({
      choice: "use_existing",
      status: "ready",
      mediaId: existingMediaId,
    });
    expect(await prisma.media.count({ where: { familyId } })).toBe(mediaCountBeforeChoice);
    const cancelled = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: duplicateUpload.uploadId },
    });
    expect(cancelled.status).toBe("cancelled");
    expect(cancelled.tempKey).toBeNull();
    expect(storage.objects.has(duplicateUpload.tempKey)).toBe(false);
    expect(
      await prisma.auditEvent.count({
        where: {
          action: MEDIA_AUDIT_ACTIONS.uploadDuplicateUseExisting,
          targetId: duplicateUpload.uploadId,
        },
      }),
    ).toBe(1);

    const replay = await choose(
      duplicateUpload.uploadId,
      { choice: "use_existing", existingMediaId },
      { key: choiceKey },
    );
    expect(replay.status).toBe(200);
    expect(replay.envelope.data?.mediaId).toBe(existingMediaId);

    // Once candidate visibility is revoked, the stored choice replay is denied.
    await prisma.media.update({ where: { id: existingMediaId }, data: { visibility: "hidden" } });
    const replayHidden = await choose(
      duplicateUpload.uploadId,
      { choice: "use_existing", existingMediaId },
      { key: choiceKey },
    );
    expect(replayHidden.status).toBe(404);
    await prisma.media.update({ where: { id: existingMediaId }, data: { visibility: "visible" } });

    // A candidate hidden between notice and choice fails generically at execute time.
    const betweenUpload = await initiateAndPut(imageC, "ภาพซ้ำระหว่างซ่อน");
    const betweenComplete = await complete(betweenUpload.uploadId);
    expect(betweenComplete.envelope.data?.status).toBe("duplicate_choice_required");
    await prisma.media.update({ where: { id: existingMediaId }, data: { visibility: "hidden" } });
    const hiddenChoice = await choose(betweenUpload.uploadId, {
      choice: "use_existing",
      existingMediaId,
    });
    expect(hiddenChoice.status).toBe(409);
    expect(hiddenChoice.envelope.error?.message).not.toContain("hidden");
    await prisma.media.update({ where: { id: existingMediaId }, data: { visibility: "visible" } });

    // The existing Media can be attached to the Member profile with normal rights checks.
    const setImage = await setMemberImageRoute(
      buildRequest("PUT", `/api/families/${familyId}/members/${memberId}/images/portrait`, {
        cookie: ownerCookie,
        body: { mediaId: existingMediaId, expectedProfileRevision: 1 },
      }),
      { params: Promise.resolve({ familyId, memberId, imageKind: "portrait" }) },
    );
    expect(setImage.status).toBe(200);
    expect(
      await prisma.mediaReference.count({
        where: { mediaId: existingMediaId, ownerType: "member_portrait", ownerId: memberId },
      }),
    ).toBe(1);
  }, 180_000);

  it("resolves upload_new by completing the original temp into a new hashed Media", async () => {
    const duplicateUpload = await initiateAndPut(imageA, "ภาพซ้ำก่อนอัปใหม่");
    const duplicateComplete = await complete(duplicateUpload.uploadId);
    expect(duplicateComplete.envelope.data?.status).toBe("duplicate_choice_required");

    const resolved = await choose(duplicateUpload.uploadId, { choice: "upload_new" });
    expect(resolved.status).toBe(200);
    expect(resolved.envelope.data).toMatchObject({
      choice: "upload_new",
      status: "ready",
      type: "image",
      purpose: "profile_portrait",
    });
    const choiceData = resolved.envelope.data;
    if (!choiceData || choiceData.choice !== "upload_new") throw new Error("Expected upload_new");
    const uploadRow = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: duplicateUpload.uploadId },
    });
    expect(uploadRow.status).toBe("ready");
    expect(uploadRow.mediaId).toBe(choiceData.mediaId);
    expect(uploadRow.tempKey).toBeNull();
    expect(storage.objects.has(duplicateUpload.tempKey)).toBe(false);
    const created = await prisma.media.findUniqueOrThrow({ where: { id: choiceData.mediaId } });
    expect(created.inputSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(
      await prisma.auditEvent.count({
        where: {
          action: MEDIA_AUDIT_ACTIONS.uploadDuplicateUploadNew,
          targetId: duplicateUpload.uploadId,
        },
      }),
    ).toBe(1);
    const status = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: duplicateUpload.uploadId },
    });
    expect(status.errorCode).toBeNull();
  }, 120_000);

  it("detects memory draft duplicates from the family library and same memory only", async () => {
    const imageE = await makeImageBuffer(77);
    const imageF = await makeImageBuffer(78);
    const memoryA = await prisma.memory.create({
      data: { familyId, creatorUserId: ownerUserId, title: `${PREFIX} Memory A` },
    });
    const memoryB = await prisma.memory.create({
      data: { familyId, creatorUserId: ownerUserId, title: `${PREFIX} Memory B` },
    });

    const profileUpload = await initiateAndPut(imageE, "ภาพโปรไฟล์ต้นฉบับ");
    const profileComplete = await complete(profileUpload.uploadId);
    expect(profileComplete.status).toBe(201);
    if (profileComplete.envelope.data?.status !== "ready") throw new Error("Expected ready");
    const profileMediaId = profileComplete.envelope.data.mediaId;

    // Family profile library media is offered to a memory draft target.
    const libraryDuplicate = await initiateMemoryAndPut(memoryA.id, imageE, "ซ้ำกับโปรไฟล์");
    const libraryDuplicateComplete = await complete(libraryDuplicate.uploadId);
    expect(libraryDuplicateComplete.status).toBe(200);
    expect(libraryDuplicateComplete.envelope.data).toMatchObject({
      status: "duplicate_choice_required",
      purpose: "memory_scene_image",
    });
    const libraryCandidates =
      libraryDuplicateComplete.envelope.data?.status === "duplicate_choice_required"
        ? libraryDuplicateComplete.envelope.data.duplicateCandidates
        : [];
    expect(libraryCandidates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ mediaId: profileMediaId, purpose: "profile_portrait" }),
      ]),
    );
    const resolvedLibrary = await choose(libraryDuplicate.uploadId, {
      choice: "use_existing",
      existingMediaId: profileMediaId,
    });
    expect(resolvedLibrary.status).toBe(200);
    expect(resolvedLibrary.envelope.data).toMatchObject({
      choice: "use_existing",
      mediaId: profileMediaId,
    });

    // Same-memory draft media is offered; media from another memory is not.
    const firstMemoryUpload = await initiateMemoryAndPut(memoryA.id, imageF, "ภาพในหน่วยความจำ A");
    const firstMemoryComplete = await complete(firstMemoryUpload.uploadId);
    expect(firstMemoryComplete.status).toBe(201);
    if (firstMemoryComplete.envelope.data?.status !== "ready") throw new Error("Expected ready");
    const memoryMediaId = firstMemoryComplete.envelope.data.mediaId;

    const sameMemoryDuplicate = await initiateMemoryAndPut(memoryA.id, imageF, "ซ้ำในหน่วยความจำ A");
    const sameMemoryComplete = await complete(sameMemoryDuplicate.uploadId);
    expect(sameMemoryComplete.status).toBe(200);
    expect(sameMemoryComplete.envelope.data?.status).toBe("duplicate_choice_required");
    const sameMemoryCandidates =
      sameMemoryComplete.envelope.data?.status === "duplicate_choice_required"
        ? sameMemoryComplete.envelope.data.duplicateCandidates
        : [];
    expect(sameMemoryCandidates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ mediaId: memoryMediaId, purpose: "memory_scene_image" }),
      ]),
    );
    const resolvedSameMemory = await choose(sameMemoryDuplicate.uploadId, {
      choice: "use_existing",
      existingMediaId: memoryMediaId,
    });
    expect(resolvedSameMemory.status).toBe(200);
    expect(resolvedSameMemory.envelope.data).toMatchObject({
      choice: "use_existing",
      mediaId: memoryMediaId,
    });

    const otherMemoryUpload = await initiateMemoryAndPut(memoryB.id, imageF, "ภาพในหน่วยความจำ B");
    const otherMemoryComplete = await complete(otherMemoryUpload.uploadId);
    expect(otherMemoryComplete.status).toBe(201);
    expect(otherMemoryComplete.envelope.data?.status).toBe("ready");

    // Hidden same-memory media is not offered as a duplicate candidate.
    await prisma.media.update({ where: { id: memoryMediaId }, data: { visibility: "hidden" } });
    const hiddenCandidateUpload = await initiateMemoryAndPut(memoryA.id, imageF, "ซ่อนแล้ว");
    const hiddenCandidateComplete = await complete(hiddenCandidateUpload.uploadId);
    expect(hiddenCandidateComplete.status).toBe(201);
    expect(hiddenCandidateComplete.envelope.data?.status).toBe("ready");
  }, 180_000);
});
