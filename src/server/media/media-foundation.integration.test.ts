import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hashPassword } from "better-auth/crypto";
import ffmpegStatic from "ffmpeg-static";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { POST as accessRoute } from "@/app/api/families/[familyId]/media/[mediaId]/access/route";
import {
  DELETE as cancelUploadRoute,
  GET as getUploadRoute,
} from "@/app/api/families/[familyId]/media-uploads/[uploadId]/route";
import { POST as completeUploadRoute } from "@/app/api/families/[familyId]/media-uploads/[uploadId]/complete/route";
import { POST as retryUploadRoute } from "@/app/api/families/[familyId]/media-uploads/[uploadId]/retry/route";
import { MEDIA_AUDIT_ACTIONS } from "@/domain/constants/media";
import { initiateMediaUploadInputSchema } from "@/domain/schemas/media";
import { resetAuthCacheForTests } from "@/server/auth/config";
import { handleAuthRequest } from "@/server/auth/handler";
import { getPrisma } from "@/server/db/prisma";
import { applyTestCsrfHeaders } from "@/server/http/csrf-test-headers";
import { resetServerEnvCacheForTests } from "@/server/env";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { InMemoryMediaObjectStorage } from "@/server/media/in-memory-media-storage";
import {
  resetMediaObjectStorageProvider,
  setMediaObjectStorageForTests,
} from "@/server/media/media-object-storage-provider";
import { cleanupExpiredMediaUploads, initiateMediaUpload } from "@/server/media/media-uploads";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const TEST_SECRET = "integration-test-secret-0123456789-abcdef";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `it10${RUN_ID}`;
const TEST_PASSPHRASE = "MediaFoundation2026!";

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.104.${((ipCounter - 1) % 200) + 1}`;
}

let keySeq = 0;
function nextKey(): string {
  keySeq += 1;
  return `idem-it10-${RUN_ID}-${String(keySeq).padStart(20, "0")}`;
}

type Envelope<T = Record<string, unknown>> = {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    fieldErrors?: Array<{ field: string; code: string }>;
    retryAfterSeconds?: number;
  };
  requestId: string;
};

type RequestOptions = {
  cookie?: string;
  ip?: string;
  origin?: string | null;
  contentType?: string | null;
  body?: unknown;
  idempotencyKey?: string | null;
};

function buildRequest(
  method: "GET" | "POST" | "DELETE",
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
  let body: string | undefined;
  if (options.body !== undefined) {
    const contentType =
      options.contentType === undefined ? "application/json" : options.contentType;
    if (contentType !== null) headers.set("content-type", contentType);
    body = JSON.stringify(options.body);
  }
  return new Request(`${BASE}${path}`, { method, headers, body });
}

async function readEnvelope<T = Record<string, unknown>>(response: Response): Promise<Envelope<T>> {
  return (await response.json()) as Envelope<T>;
}

async function makeImageBuffer(): Promise<Buffer> {
  const width = 320;
  const height = 240;
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i += 1) {
    const offset = i * 3;
    raw[offset] = (i * 7) % 256;
    raw[offset + 1] = (i * 13) % 256;
    raw[offset + 2] = (i * 29) % 256;
  }
  return sharp(raw, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 88 })
    .toBuffer();
}

async function makeVideoBuffer(dir: string): Promise<Buffer> {
  if (!ffmpegStatic) throw new Error("ffmpeg-static binary missing");
  const output = join(dir, "short.mp4");
  const result = spawnSync(
    ffmpegStatic,
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      "testsrc=size=160x120:rate=10:duration=0.6",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=440:duration=0.6",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-shortest",
      "-movflags",
      "+faststart",
      output,
    ],
    { encoding: "utf8", timeout: 60_000, windowsHide: true },
  );
  if (result.status !== 0)
    throw new Error(`ffmpeg test fixture failed: ${result.stderr.slice(0, 300)}`);
  return readFile(output);
}

describe.runIf(runDbTests)("media foundation (integration)", () => {
  let prisma: PrismaClient;
  let storage: InMemoryMediaObjectStorage;
  let familyAId = "";
  let familyBId = "";
  let ownerUserId = "";
  let viewerUserId = "";
  let outsiderUserId = "";
  let ownerCookie = "";
  let viewerCookie = "";
  let outsiderCookie = "";
  let imageBytes: Buffer;
  let videoBytes: Buffer;
  let fixtureDir = "";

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
    const family = await prisma.family.create({
      data: { name, timezone: "Asia/Bangkok" },
    });
    await prisma.membership.create({
      data: { familyId: family.id, userId: ownerId, roles: ["family_owner"] },
    });
    return family.id;
  }

  async function cleanupTestData(): Promise<void> {
    const users = await prisma.user.findMany({
      where: { username: { startsWith: "it10" } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);
    const families = await prisma.family.findMany({
      where: { name: { startsWith: "it10" } },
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
    if (mediaIds.length > 0) {
      await prisma.media.deleteMany({ where: { id: { in: mediaIds } } });
    }
    if (userIds.length > 0) {
      await prisma.idempotencyRecord.deleteMany({
        where: { actorScope: { in: userIds.map((id) => `user:${id}`) } },
      });
      await prisma.creationGrant.deleteMany({
        where: {
          OR: [{ issuedByUserId: { in: userIds } }, { issuedToUserId: { in: userIds } }],
        },
      });
    }
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.104." } } });
    if (userIds.length > 0) {
      await prisma.membership.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.104." } } });
  }

  function parseInitiateInput(body: Record<string, unknown>) {
    return parseRequestInput(initiateMediaUploadInputSchema, body);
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

    imageBytes = await makeImageBuffer();
    fixtureDir = await mkdtemp(join(tmpdir(), "our-roots-it10-"));
    videoBytes = await makeVideoBuffer(fixtureDir);

    ownerUserId = await createCredentialUser(`${PREFIX}_owner`);
    viewerUserId = await createCredentialUser(`${PREFIX}_viewer`);
    outsiderUserId = await createCredentialUser(`${PREFIX}_outsider`);
    familyAId = await createFamilyDirect(`${PREFIX} Family A`, ownerUserId);
    familyBId = await createFamilyDirect(`${PREFIX} Family B`, outsiderUserId);
    await prisma.membership.create({
      data: { familyId: familyAId, userId: viewerUserId, roles: ["family_viewer"] },
    });
    ownerCookie = await signIn(`${PREFIX}_owner`);
    viewerCookie = await signIn(`${PREFIX}_viewer`);
    outsiderCookie = await signIn(`${PREFIX}_outsider`);
  }, 300_000);

  afterAll(async () => {
    await cleanupTestData();
    resetMediaObjectStorageProvider();
    resetAuthCacheForTests();
    resetServerEnvCacheForTests();
    if (fixtureDir) await rm(fixtureDir, { recursive: true, force: true });
    await prisma.$disconnect();
  }, 300_000);

  it("initiates, completes idempotently, and serves authorized access URLs with guards", async () => {
    const actor = await prisma.user.findUniqueOrThrow({ where: { id: ownerUserId } });
    const unmatchedTagId = randomUUID();
    const input = parseInitiateInput({
      contextType: "board",
      contextId: randomUUID(),
      purpose: "board_object_image",
      declaredByteSize: imageBytes.byteLength,
      declaredMimeType: "image/jpeg",
      consentAttestation: true,
      aiGenerated: false,
      sourceMetadata: {
        name: "ภาพทดสอบ",
        photoDate: "2026-12-20",
        tagMemberIds: [unmatchedTagId],
      },
    });
    const initiated = await initiateMediaUpload({
      db: prisma,
      storage,
      actor,
      familyId: familyAId,
      input,
      requestId: randomUUID(),
    });
    expect(initiated.status).toBe("uploading");
    expect(initiated.uploadAuthorization.method).toBe("PUT");
    expect(initiated.uploadAuthorization.url).toContain("media-test.invalid");
    expect(initiated.limits.maxInputBytes).toBe(20_000_000);
    const authorizationMs =
      new Date(initiated.uploadAuthorization.expiresAt).getTime() - Date.now();
    expect(authorizationMs).toBeGreaterThan(0);
    expect(authorizationMs).toBeLessThanOrEqual(300_000 + 5_000);
    const uploadBefore = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: initiated.uploadId },
    });
    expect(uploadBefore.tempKey).toBeTruthy();
    expect(await prisma.media.count({ where: { familyId: familyAId } })).toBe(0);

    const tempKey = storage.putAtUploadUrl(
      initiated.uploadAuthorization.url,
      imageBytes,
      "image/jpeg",
    );
    expect(storage.objects.has(tempKey)).toBe(true);

    const missingKey = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${initiated.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: null },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: initiated.uploadId }) },
    );
    expect(missingKey.status).toBe(400);
    expect((await readEnvelope(missingKey)).error?.code).toBe("IDEMPOTENCY_KEY_REQUIRED");
    expect(
      (await prisma.mediaUpload.findUniqueOrThrow({ where: { id: initiated.uploadId } })).status,
    ).toBe("uploading");

    const completeKey = nextKey();
    const completeResponse = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${initiated.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: completeKey },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: initiated.uploadId }) },
    );
    expect(completeResponse.status).toBe(201);
    expect(completeResponse.headers.get("cache-control")).toBe("no-store");
    const completeEnvelope = await readEnvelope<{
      mediaId: string;
      status: string;
      type: string;
      purpose: string;
      mimeType: string;
      width: number;
      height: number;
      bytes: number;
      variants: Array<{ kind: string; bytes: number }>;
    }>(completeResponse);
    if (!completeEnvelope.data) throw new Error("Missing complete data");
    const mediaId = completeEnvelope.data.mediaId;
    expect(completeEnvelope.data).toMatchObject({
      status: "ready",
      type: "image",
      purpose: "board_object_image",
      mimeType: "image/jpeg",
      width: 320,
      height: 240,
    });
    expect(completeEnvelope.data.bytes).toBeLessThanOrEqual(2_000_000);
    expect(completeEnvelope.data.variants.map((variant) => variant.kind)).toEqual([
      "primary",
      "thumbnail",
      "preview",
    ]);

    const uploadAfter = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: initiated.uploadId },
    });
    expect(uploadAfter.status).toBe("ready");
    expect(uploadAfter.mediaId).toBe(mediaId);
    expect(uploadAfter.tempKey).toBeNull();
    expect(storage.objects.has(tempKey)).toBe(false);
    expect([...storage.objects.keys()].filter((key) => key.includes(mediaId))).toHaveLength(3);
    const mediaRow = await prisma.media.findUniqueOrThrow({ where: { id: mediaId } });
    expect(mediaRow.sourceMetadata).toEqual({
      name: "ภาพทดสอบ",
      photoDate: "2026-12-20",
      tagMemberIds: [unmatchedTagId],
    });
    expect(await prisma.mediaVariant.count({ where: { mediaId } })).toBe(3);
    const completeAudit = await prisma.auditEvent.findMany({
      where: { action: MEDIA_AUDIT_ACTIONS.uploadComplete, targetId: mediaId },
    });
    expect(completeAudit).toHaveLength(1);
    expect(JSON.stringify(completeAudit[0]?.changeSummary)).not.toContain("media-test.invalid");
    expect(JSON.stringify(completeAudit[0]?.changeSummary)).not.toContain("X-Amz");

    const replayResponse = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${initiated.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: completeKey },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: initiated.uploadId }) },
    );
    expect(replayResponse.status).toBe(201);
    const replayEnvelope = await readEnvelope<{ mediaId: string; status: string }>(replayResponse);
    expect(replayEnvelope.data?.mediaId).toBe(mediaId);
    expect(replayEnvelope.data?.status).toBe("ready");
    expect(await prisma.media.count({ where: { familyId: familyAId } })).toBe(1);
    expect(await prisma.mediaVariant.count({ where: { mediaId } })).toBe(3);
    expect(
      await prisma.auditEvent.count({
        where: { action: MEDIA_AUDIT_ACTIONS.uploadComplete, targetId: mediaId },
      }),
    ).toBe(1);

    // Replaying a completed upload must re-check current visibility/consent.
    await prisma.media.update({ where: { id: mediaId }, data: { visibility: "hidden" } });
    const replayHidden = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${initiated.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: completeKey },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: initiated.uploadId }) },
    );
    expect(replayHidden.status).toBe(404);
    expect((await readEnvelope(replayHidden)).data).toBeUndefined();
    await prisma.media.update({ where: { id: mediaId }, data: { visibility: "visible" } });

    // K2 key cannot be replayed against a different upload target.
    const second = await initiateMediaUpload({
      db: prisma,
      storage,
      actor,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "board",
        contextId: randomUUID(),
        purpose: "board_object_image",
      }),
      requestId: randomUUID(),
    });
    const reusedKey = await completeUploadRoute(
      buildRequest("POST", `/api/families/${familyAId}/media-uploads/${second.uploadId}/complete`, {
        cookie: ownerCookie,
        idempotencyKey: completeKey,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: second.uploadId }) },
    );
    expect(reusedKey.status).toBe(409);
    expect((await readEnvelope(reusedKey)).error?.code).toBe("IDEMPOTENCY_KEY_REUSED");
    // Cancel leftover second upload so test state stays tidy.
    const cleanSecond = await cancelUploadRoute(
      buildRequest("DELETE", `/api/families/${familyAId}/media-uploads/${second.uploadId}`, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: second.uploadId }) },
    );
    expect(cleanSecond.status).toBe(204);

    const accessBody = { variant: "primary" };
    const ownerPrimary = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: ownerCookie,
        body: accessBody,
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(ownerPrimary.status).toBe(200);
    expect(ownerPrimary.headers.get("cache-control")).toBe("no-store");
    const ownerPrimaryEnvelope = await readEnvelope<{ url: string; expiresAt: string }>(
      ownerPrimary,
    );
    if (!ownerPrimaryEnvelope.data) throw new Error("Missing access data");
    const primaryUrl = new URL(ownerPrimaryEnvelope.data.url);
    expect(primaryUrl.searchParams.get("X-Amz-Expires")).toBe("60");
    expect(primaryUrl.searchParams.get("response-cache-control")).toBe("private, no-store");
    const ttlMs = new Date(ownerPrimaryEnvelope.data.expiresAt).getTime() - Date.now();
    expect(ttlMs).toBeGreaterThan(30_000);
    expect(ttlMs).toBeLessThanOrEqual(61_000);
    const primaryKey = storage.keyFromDownloadUrl(ownerPrimaryEnvelope.data.url);
    expect(primaryKey).toContain(`/${mediaId}/primary.jpg`);

    const viewerThumb = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: viewerCookie,
        body: { variant: "thumbnail" },
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(viewerThumb.status).toBe(200);
    const viewerThumbEnvelope = await readEnvelope<{ url: string }>(viewerThumb);
    expect(storage.keyFromDownloadUrl(viewerThumbEnvelope.data?.url ?? "")).toContain(
      `/${mediaId}/thumbnail.jpg`,
    );

    const viewerDownload = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: viewerCookie,
        body: { variant: "download" },
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(viewerDownload.status).toBe(200);
    const viewerDownloadEnvelope = await readEnvelope<{ url: string }>(viewerDownload);
    expect(storage.keyFromDownloadUrl(viewerDownloadEnvelope.data?.url ?? "")).toBe(primaryKey);

    const posterOnImage = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: viewerCookie,
        body: { variant: "poster" },
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(posterOnImage.status).toBe(422);
    expect((await readEnvelope(posterOnImage)).error?.fieldErrors).toContainEqual({
      field: "variant",
      code: "INVALID_VARIANT_FOR_MEDIA_TYPE",
    });

    const extraField = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: viewerCookie,
        body: { variant: "primary", actorId: ownerUserId },
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(extraField.status).toBe(422);
    expect((await readEnvelope(extraField)).error?.code).toBe("VALIDATION_FAILED");

    const wrongContentType = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: viewerCookie,
        body: { variant: "primary" },
        contentType: "text/plain",
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(wrongContentType.status).toBe(415);

    const outsiderAccess = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: outsiderCookie,
        body: { variant: "primary" },
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(outsiderAccess.status).toBe(404);
    const crossFamilyAccess = await accessRoute(
      buildRequest("POST", `/api/families/${familyBId}/media/${mediaId}/access`, {
        cookie: outsiderCookie,
        body: { variant: "primary" },
      }),
      { params: Promise.resolve({ familyId: familyBId, mediaId }) },
    );
    expect(crossFamilyAccess.status).toBe(404);
    expect(JSON.stringify(await readEnvelope(outsiderAccess))).not.toContain("media-test.invalid");

    await prisma.media.update({ where: { id: mediaId }, data: { visibility: "hidden" } });
    const hiddenAccess = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: ownerCookie,
        body: { variant: "primary" },
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(hiddenAccess.status).toBe(404);
    await prisma.media.update({ where: { id: mediaId }, data: { visibility: "visible" } });

    await prisma.media.update({ where: { id: mediaId }, data: { consentHold: true } });
    const consentAccess = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: ownerCookie,
        body: { variant: "primary" },
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(consentAccess.status).toBe(409);
    expect((await readEnvelope(consentAccess)).error?.code).toBe("CONSENT_HOLD");
    await prisma.media.update({ where: { id: mediaId }, data: { consentHold: false } });

    await prisma.media.update({ where: { id: mediaId }, data: { status: "processing" } });
    const processingAccess = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: ownerCookie,
        body: { variant: "primary" },
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(processingAccess.status).toBe(409);
    expect((await readEnvelope(processingAccess)).error?.code).toBe("SOURCE_NOT_READY");
    await prisma.media.update({ where: { id: mediaId }, data: { status: "ready" } });

    // Upload status is owner-scoped; other Family members get generic 404.
    const ownerStatus = await getUploadRoute(
      buildRequest("GET", `/api/families/${familyAId}/media-uploads/${initiated.uploadId}`, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: initiated.uploadId }) },
    );
    expect(ownerStatus.status).toBe(200);
    expect((await readEnvelope(ownerStatus)).data).toMatchObject({
      uploadId: initiated.uploadId,
      status: "ready",
      mediaId,
    });
    const viewerStatus = await getUploadRoute(
      buildRequest("GET", `/api/families/${familyAId}/media-uploads/${initiated.uploadId}`, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: initiated.uploadId }) },
    );
    expect(viewerStatus.status).toBe(404);
    const viewerCancel = await cancelUploadRoute(
      buildRequest("DELETE", `/api/families/${familyAId}/media-uploads/${initiated.uploadId}`, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: initiated.uploadId }) },
    );
    expect(viewerCancel.status).toBe(404);

    // Viewer can initiate their own upload but owner cannot inspect/cancel it.
    const viewerActor = await prisma.user.findUniqueOrThrow({ where: { id: viewerUserId } });
    const viewerUpload = await initiateMediaUpload({
      db: prisma,
      storage,
      actor: viewerActor,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "board",
        contextId: randomUUID(),
        purpose: "board_object_image",
      }),
      requestId: randomUUID(),
    });
    const ownerOnViewerUpload = await getUploadRoute(
      buildRequest("GET", `/api/families/${familyAId}/media-uploads/${viewerUpload.uploadId}`, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: viewerUpload.uploadId }) },
    );
    expect(ownerOnViewerUpload.status).toBe(404);
  }, 300_000);

  it("handles failure retention, cleanup, cancel/retry redaction, and video variants", async () => {
    const owner = await prisma.user.findUniqueOrThrow({ where: { id: ownerUserId } });
    const beforeMediaCount = await prisma.media.count({ where: { familyId: familyAId } });

    // Initiate validation limits fail before creating an upload row.
    await expect(
      initiateMediaUpload({
        db: prisma,
        storage,
        actor: owner,
        familyId: familyAId,
        input: parseInitiateInput({
          contextType: "board",
          contextId: randomUUID(),
          purpose: "board_object_image",
          declaredByteSize: 20_000_001,
        }),
        requestId: randomUUID(),
      }),
    ).rejects.toMatchObject({ status: 413, code: "INPUT_TOO_LARGE" });
    await expect(
      initiateMediaUpload({
        db: prisma,
        storage,
        actor: owner,
        familyId: familyAId,
        input: parseInitiateInput({
          contextType: "board",
          contextId: randomUUID(),
          purpose: "board_object_image",
          declaredMimeType: "image/svg+xml",
        }),
        requestId: randomUUID(),
      }),
    ).rejects.toMatchObject({ status: 415, code: "UNSUPPORTED_MEDIA_TYPE" });
    expect(await prisma.media.count({ where: { familyId: familyAId } })).toBe(beforeMediaCount);

    // Failed upload keeps temp input until the 24h cleanup hook, then retry re-uploads.
    const failedUpload = await initiateMediaUpload({
      db: prisma,
      storage,
      actor: owner,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "board",
        contextId: randomUUID(),
        purpose: "board_object_image",
      }),
      requestId: randomUUID(),
    });
    const failedTempKey = storage.putAtUploadUrl(
      failedUpload.uploadAuthorization.url,
      Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>"),
      "image/svg+xml",
    );
    const invalidComplete = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${failedUpload.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: failedUpload.uploadId }) },
    );
    expect(invalidComplete.status).toBe(415);
    expect((await readEnvelope(invalidComplete)).error?.code).toBe("UNSUPPORTED_MEDIA_TYPE");
    const failedRow = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: failedUpload.uploadId },
    });
    expect(failedRow.status).toBe("failed");
    expect(failedRow.errorCode).toBe("UNSUPPORTED_MEDIA_TYPE");
    expect(failedRow.failedAt).toBeTruthy();
    expect(storage.objects.has(failedTempKey)).toBe(true);
    expect(await prisma.media.count({ where: { familyId: familyAId } })).toBe(beforeMediaCount);

    const failedStatus = await getUploadRoute(
      buildRequest("GET", `/api/families/${familyAId}/media-uploads/${failedUpload.uploadId}`, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: failedUpload.uploadId }) },
    );
    expect(failedStatus.status).toBe(200);
    expect((await readEnvelope(failedStatus)).data).toMatchObject({
      status: "failed",
      errorCode: "UNSUPPORTED_MEDIA_TYPE",
    });

    await cleanupExpiredMediaUploads({
      db: prisma,
      storage,
      now: new Date(failedRow.expiresAt.getTime() - 1_000),
    });
    expect(storage.objects.has(failedTempKey)).toBe(true);
    expect(
      (await prisma.mediaUpload.findUniqueOrThrow({ where: { id: failedUpload.uploadId } }))
        .tempKey,
    ).toBe(failedTempKey);
    const cleanup = await cleanupExpiredMediaUploads({
      db: prisma,
      storage,
      now: new Date(failedRow.expiresAt.getTime() + 1_000),
    });
    expect(cleanup.expiredUploads).toBeGreaterThanOrEqual(1);
    expect(cleanup.deletedObjects).toBeGreaterThanOrEqual(1);
    expect(storage.objects.has(failedTempKey)).toBe(false);
    const cleanedRow = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: failedUpload.uploadId },
    });
    expect(cleanedRow.tempKey).toBeNull();
    expect(cleanedRow.tempBytes).toBeNull();

    // Cleanup must never touch a row currently in processing (race guard).
    const processingUpload = await initiateMediaUpload({
      db: prisma,
      storage,
      actor: owner,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "board",
        contextId: randomUUID(),
        purpose: "board_object_image",
      }),
      requestId: randomUUID(),
    });
    const processingTempKey = storage.putAtUploadUrl(
      processingUpload.uploadAuthorization.url,
      imageBytes,
      "image/jpeg",
    );
    await prisma.mediaUpload.update({
      where: { id: processingUpload.uploadId },
      data: {
        status: "processing",
        expiresAt: new Date(Date.now() - 1_000),
      },
    });
    await cleanupExpiredMediaUploads({ db: prisma, storage, now: new Date() });
    expect(storage.objects.has(processingTempKey)).toBe(true);
    expect(
      (await prisma.mediaUpload.findUniqueOrThrow({ where: { id: processingUpload.uploadId } }))
        .status,
    ).toBe("processing");
    const cancelProcessing = await cancelUploadRoute(
      buildRequest(
        "DELETE",
        `/api/families/${familyAId}/media-uploads/${processingUpload.uploadId}`,
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: processingUpload.uploadId }) },
    );
    expect(cancelProcessing.status).toBe(409);
    await prisma.mediaUpload.delete({ where: { id: processingUpload.uploadId } });

    const retryKey = nextKey();
    const retryResponse = await retryUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${failedUpload.uploadId}/retry`,
        { cookie: ownerCookie, idempotencyKey: retryKey },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: failedUpload.uploadId }) },
    );
    expect(retryResponse.status).toBe(202);
    const retryEnvelope = await readEnvelope<{
      uploadId: string;
      status: string;
      uploadAuthorization?: { url: string };
    }>(retryResponse);
    expect(retryEnvelope.data?.uploadId).toBe(failedUpload.uploadId);
    expect(retryEnvelope.data?.status).toBe("uploading");
    expect(retryEnvelope.data?.uploadAuthorization?.url).toContain("media-test.invalid");
    const retryReplay = await retryUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${failedUpload.uploadId}/retry`,
        { cookie: ownerCookie, idempotencyKey: retryKey },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: failedUpload.uploadId }) },
    );
    expect(retryReplay.status).toBe(202);
    const retryReplayEnvelope = await readEnvelope<{
      uploadId: string;
      status: string;
      uploadAuthorization?: unknown;
    }>(retryReplay);
    expect(retryReplayEnvelope.data?.uploadId).toBe(failedUpload.uploadId);
    expect(retryReplayEnvelope.data?.uploadAuthorization).toBeUndefined();
    expect(
      await prisma.auditEvent.count({
        where: { action: MEDIA_AUDIT_ACTIONS.uploadRetry, targetId: failedUpload.uploadId },
      }),
    ).toBe(1);

    const retryUrl = retryEnvelope.data?.uploadAuthorization?.url ?? "";
    storage.putAtUploadUrl(retryUrl, imageBytes, "image/jpeg");
    const retryComplete = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${failedUpload.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: failedUpload.uploadId }) },
    );
    expect(retryComplete.status).toBe(201);
    expect((await readEnvelope(retryComplete)).data).toMatchObject({ status: "ready" });
    const retryOnReady = await retryUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${failedUpload.uploadId}/retry`,
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: failedUpload.uploadId }) },
    );
    expect(retryOnReady.status).toBe(409);
    expect((await readEnvelope(retryOnReady)).error?.code).toBe("STATE_CONFLICT");

    // Cancel is idempotent with K1 replay and deletes temp input immediately.
    const cancelUpload = await initiateMediaUpload({
      db: prisma,
      storage,
      actor: owner,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "board",
        contextId: randomUUID(),
        purpose: "board_object_image",
      }),
      requestId: randomUUID(),
    });
    const cancelTempKey = storage.putAtUploadUrl(
      cancelUpload.uploadAuthorization.url,
      imageBytes,
      "image/jpeg",
    );
    const cancelKey = nextKey();
    const cancelResponse = await cancelUploadRoute(
      buildRequest("DELETE", `/api/families/${familyAId}/media-uploads/${cancelUpload.uploadId}`, {
        cookie: ownerCookie,
        idempotencyKey: cancelKey,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: cancelUpload.uploadId }) },
    );
    expect(cancelResponse.status).toBe(204);
    expect(storage.objects.has(cancelTempKey)).toBe(false);
    const cancelledRow = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: cancelUpload.uploadId },
    });
    expect(cancelledRow.status).toBe("cancelled");
    expect(cancelledRow.tempKey).toBeNull();
    expect(
      await prisma.auditEvent.count({
        where: { action: MEDIA_AUDIT_ACTIONS.uploadCancel, targetId: cancelUpload.uploadId },
      }),
    ).toBe(1);
    const cancelReplay = await cancelUploadRoute(
      buildRequest("DELETE", `/api/families/${familyAId}/media-uploads/${cancelUpload.uploadId}`, {
        cookie: ownerCookie,
        idempotencyKey: cancelKey,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: cancelUpload.uploadId }) },
    );
    expect(cancelReplay.status).toBe(204);
    expect(
      await prisma.auditEvent.count({
        where: { action: MEDIA_AUDIT_ACTIONS.uploadCancel, targetId: cancelUpload.uploadId },
      }),
    ).toBe(1);
    const retryCancelled = await retryUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${cancelUpload.uploadId}/retry`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: cancelUpload.uploadId }) },
    );
    expect(retryCancelled.status).toBe(202);
    const retryCancelledEnvelope = await readEnvelope<{
      uploadAuthorization?: { url: string };
    }>(retryCancelled);
    storage.putAtUploadUrl(
      retryCancelledEnvelope.data?.uploadAuthorization?.url ?? "",
      imageBytes,
      "image/jpeg",
    );
    const finalComplete = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${cancelUpload.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: cancelUpload.uploadId }) },
    );
    expect(finalComplete.status).toBe(201);
    const cancelReady = await cancelUploadRoute(
      buildRequest("DELETE", `/api/families/${familyAId}/media-uploads/${cancelUpload.uploadId}`, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: cancelUpload.uploadId }) },
    );
    expect(cancelReady.status).toBe(409);
    expect((await readEnvelope(cancelReady)).error?.code).toBe("STATE_CONFLICT");

    // Video admission on Capsule content (Memories/Capsule only) with poster/thumbnail variants.
    const videoInitiated = await initiateMediaUpload({
      db: prisma,
      storage,
      actor: owner,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "capsule",
        contextId: randomUUID(),
        purpose: "capsule_content",
        consentAttestation: true,
      }),
      requestId: randomUUID(),
    });
    expect(videoInitiated.limits.maxInputBytes).toBe(100_000_000);
    const videoTempKey = storage.putAtUploadUrl(
      videoInitiated.uploadAuthorization.url,
      videoBytes,
      "video/mp4",
    );
    const videoComplete = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${videoInitiated.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: videoInitiated.uploadId }) },
    );
    expect(videoComplete.status).toBe(201);
    const videoEnvelope = await readEnvelope<{
      mediaId: string;
      type: string;
      durationSeconds: number;
      mimeType: string;
      variants: Array<{ kind: string }>;
    }>(videoComplete);
    if (!videoEnvelope.data) throw new Error("Missing video complete data");
    expect(videoEnvelope.data).toMatchObject({
      type: "video",
      durationSeconds: 1,
      mimeType: "video/mp4",
    });
    expect(videoEnvelope.data.variants.map((variant) => variant.kind)).toEqual([
      "primary",
      "poster",
      "thumbnail",
    ]);
    expect(storage.objects.has(videoTempKey)).toBe(false);
    const videoMedia = await prisma.media.findUniqueOrThrow({
      where: { id: videoEnvelope.data.mediaId },
    });
    expect(videoMedia.durationSeconds).toBe(1);
    expect(videoMedia.width).toBe(160);
    expect(videoMedia.height).toBe(120);
    const posterAccess = await accessRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media/${videoEnvelope.data.mediaId}/access`,
        { cookie: viewerCookie, body: { variant: "poster" } },
      ),
      { params: Promise.resolve({ familyId: familyAId, mediaId: videoEnvelope.data.mediaId }) },
    );
    expect(posterAccess.status).toBe(200);
    const posterEnvelope = await readEnvelope<{ url: string }>(posterAccess);
    expect(storage.keyFromDownloadUrl(posterEnvelope.data?.url ?? "")).toContain(
      `/${videoEnvelope.data.mediaId}/poster.jpg`,
    );
    const previewOnVideo = await accessRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media/${videoEnvelope.data.mediaId}/access`,
        { cookie: viewerCookie, body: { variant: "preview" } },
      ),
      { params: Promise.resolve({ familyId: familyAId, mediaId: videoEnvelope.data.mediaId }) },
    );
    expect(previewOnVideo.status).toBe(422);
    const downloadVideo = await accessRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media/${videoEnvelope.data.mediaId}/access`,
        { cookie: viewerCookie, body: { variant: "download" } },
      ),
      { params: Promise.resolve({ familyId: familyAId, mediaId: videoEnvelope.data.mediaId }) },
    );
    expect(downloadVideo.status).toBe(200);
    const downloadVideoEnvelope = await readEnvelope<{ url: string }>(downloadVideo);
    expect(storage.keyFromDownloadUrl(downloadVideoEnvelope.data?.url ?? "")).toContain(
      `/${videoEnvelope.data.mediaId}/primary.mp4`,
    );
  }, 300_000);
});
