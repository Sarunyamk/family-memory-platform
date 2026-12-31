import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { GET as adminStorageRoute } from "@/app/api/admin/storage/route";
import {
  POST as createQuotaRequestRoute,
  GET as listQuotaRequestsRoute,
} from "@/app/api/families/[familyId]/quota-requests/route";
import { POST as cancelQuotaRequestRoute } from "@/app/api/families/[familyId]/quota-requests/[requestId]/cancel/route";
import { POST as approveQuotaRequestRoute } from "@/app/api/families/[familyId]/quota-requests/[requestId]/approve/route";
import { POST as rejectQuotaRequestRoute } from "@/app/api/families/[familyId]/quota-requests/[requestId]/reject/route";
import { GET as getQuotasRoute } from "@/app/api/families/[familyId]/quotas/route";
import { PUT as adjustQuotaRoute } from "@/app/api/families/[familyId]/quotas/[userId]/[feature]/route";
import { PATCH as storageCapRoute } from "@/app/api/families/[familyId]/storage-cap/route";
import { DELETE as cancelUploadRoute } from "@/app/api/families/[familyId]/media-uploads/[uploadId]/route";
import { POST as completeUploadRoute } from "@/app/api/families/[familyId]/media-uploads/[uploadId]/complete/route";
import { POST as retryUploadRoute } from "@/app/api/families/[familyId]/media-uploads/[uploadId]/retry/route";
import { POST as accessRoute } from "@/app/api/families/[familyId]/media/[mediaId]/access/route";
import { MEDIA_AUDIT_ACTIONS } from "@/domain/constants/media";
import { QUOTA_AUDIT_ACTIONS, QUOTA_MEDIA_CAPS } from "@/domain/constants/quotas";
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
import { assertQuotaAllowsNewItem, type QuotaRequestView } from "@/server/quotas/quotas";
import { setQuotaUsageResolverForTests, type QuotaUsageCounts } from "@/server/quotas/quota-usage";
import { reconcileFamilyStoragePool } from "@/server/quotas/storage-accounting";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const TEST_SECRET = "integration-test-secret-0123456789-abcdef";
const TEST_PASSPHRASE = "QuotaTestPass2026!";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `it12${RUN_ID}`;

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.105.${((ipCounter - 1) % 200) + 1}`;
}

let keySeq = 0;
function nextKey(): string {
  keySeq += 1;
  return `idem-it12-${RUN_ID}-${String(keySeq).padStart(20, "0")}`;
}

type Envelope<T = Record<string, unknown>> = {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    fieldErrors?: Array<{ field: string; code: string }>;
  };
  requestId: string;
};

type RequestOptions = {
  cookie?: string;
  origin?: string | null;
  idempotencyKey?: string | null;
  body?: unknown;
};

function buildRequest(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  options: RequestOptions = {},
): Request {
  const headers = new Headers();
  if (options.origin !== null && method !== "GET") headers.set("origin", options.origin ?? BASE);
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
  const width = 320;
  const height = 240;
  const raw = Buffer.alloc(width * height * 3);
  let seed = 987654321;
  for (let i = 0; i < width * height; i += 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const offset = i * 3;
    raw[offset] = (seed >>> 24) & 0xff;
    raw[offset + 1] = (seed >>> 16) & 0xff;
    raw[offset + 2] = (seed >>> 8) & 0xff;
  }
  return sharp(raw, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 88 })
    .toBuffer();
}

describe.runIf(runDbTests)("quotas and storage accounting (integration)", () => {
  let prisma: PrismaClient;
  let storage: InMemoryMediaObjectStorage;
  let saUserId = "";
  let ownerUserId = "";
  let editorUserId = "";
  let viewerUserId = "";
  let outsiderUserId = "";
  let familyAId = "";
  let familyBId = "";
  let saCookie = "";
  let ownerCookie = "";
  let editorCookie = "";
  let viewerCookie = "";
  let outsiderCookie = "";
  let imageBytes: Buffer;
  const usageOverrides = new Map<string, Partial<QuotaUsageCounts>>();

  function usageKey(familyId: string, userId: string): string {
    return `${familyId}:${userId}`;
  }

  function setUsage(familyId: string, userId: string, partial: Partial<QuotaUsageCounts>): void {
    usageOverrides.set(usageKey(familyId, userId), partial);
  }

  async function createCredentialUser(username: string, passwordHash: string): Promise<string> {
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

  async function createFamilyDirect(name: string, ownerId: string): Promise<string> {
    const family = await prisma.family.create({ data: { name, timezone: "Asia/Bangkok" } });
    await prisma.membership.create({
      data: { familyId: family.id, userId: ownerId, roles: ["family_owner"] },
    });
    return family.id;
  }

  async function cleanupTestData(): Promise<void> {
    const users = await prisma.user.findMany({
      where: { username: { startsWith: "it12" } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);
    const families = await prisma.family.findMany({
      where: { name: { startsWith: "it12" } },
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
    if (familyIds.length > 0) await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
    if (userIds.length > 0) await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.105." } } });
  }

  function parseInitiateInput(body: Record<string, unknown>) {
    return parseRequestInput(initiateMediaUploadInputSchema, body);
  }

  async function currentPoolRevision(): Promise<number> {
    const pool = await prisma.storagePool.findUnique({ where: { familyId: familyAId } });
    return pool?.revision ?? 1;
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
    setQuotaUsageResolverForTests(async ({ familyId, userId }) => {
      return {
        boards: 0,
        memories: 0,
        capsules: 0,
        ...(usageOverrides.get(usageKey(familyId, userId)) ?? {}),
      };
    });
    await cleanupTestData();
    imageBytes = await makeImageBuffer();

    const passwordHash = await hashPassword(TEST_PASSPHRASE);
    saUserId = await createCredentialUser(`${PREFIX}_sa`, passwordHash);
    await prisma.user.update({
      where: { id: saUserId },
      data: { platformRole: "platform_super_admin" },
    });
    ownerUserId = await createCredentialUser(`${PREFIX}_owner`, passwordHash);
    editorUserId = await createCredentialUser(`${PREFIX}_editor`, passwordHash);
    viewerUserId = await createCredentialUser(`${PREFIX}_viewer`, passwordHash);
    outsiderUserId = await createCredentialUser(`${PREFIX}_outsider`, passwordHash);
    familyAId = await createFamilyDirect(`${PREFIX} Family A`, ownerUserId);
    familyBId = await createFamilyDirect(`${PREFIX} Family B`, outsiderUserId);
    await prisma.membership.create({
      data: { familyId: familyAId, userId: editorUserId, roles: ["family_editor"] },
    });
    await prisma.membership.create({
      data: { familyId: familyAId, userId: viewerUserId, roles: ["family_viewer"] },
    });
    saCookie = await signIn(`${PREFIX}_sa`);
    ownerCookie = await signIn(`${PREFIX}_owner`);
    editorCookie = await signIn(`${PREFIX}_editor`);
    viewerCookie = await signIn(`${PREFIX}_viewer`);
    outsiderCookie = await signIn(`${PREFIX}_outsider`);
  }, 300_000);

  beforeEach(() => {
    usageOverrides.clear();
    storage.objects.clear();
  });

  afterAll(async () => {
    await cleanupTestData();
    setQuotaUsageResolverForTests(null);
    resetMediaObjectStorageProvider();
    resetAuthCacheForTests();
    resetServerEnvCacheForTests();
    delete process.env.SYSTEM_STORAGE_CAP_BYTES;
    await prisma.$disconnect();
  }, 300_000);

  it("covers quota views, requests, decisions, direct adjustments, and capability deny", async () => {
    const ownQuotas = await getQuotasRoute(
      buildRequest("GET", `/api/families/${familyAId}/quotas`, { cookie: viewerCookie }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(ownQuotas.status).toBe(200);
    expect(ownQuotas.headers.get("cache-control")).toBe("no-store");
    const ownEnvelope = await readEnvelope<{
      userId: string;
      quotas: Array<{
        feature: string;
        used: number;
        ceiling: number;
        remaining: number;
        revision: number;
      }>;
      mediaCaps: typeof QUOTA_MEDIA_CAPS;
      storage: {
        usedBytes: number;
        reservedBytes: number;
        pendingCleanupBytes: number;
        ceilingBytes: number | null;
        remainingBytes: number | null;
        revision: number;
      };
    }>(ownQuotas);
    expect(ownEnvelope.data?.userId).toBe(viewerUserId);
    expect(ownEnvelope.data?.quotas).toEqual([
      { feature: "boards", used: 0, ceiling: 5, remaining: 5, revision: 1 },
      { feature: "memories", used: 0, ceiling: 5, remaining: 5, revision: 1 },
      { feature: "capsules", used: 0, ceiling: 5, remaining: 5, revision: 1 },
    ]);
    expect(ownEnvelope.data?.mediaCaps).toEqual(QUOTA_MEDIA_CAPS);
    expect(ownEnvelope.data?.storage).toEqual({
      usedBytes: 0,
      reservedBytes: 0,
      pendingCleanupBytes: 0,
      ceilingBytes: 500_000_000,
      remainingBytes: 500_000_000,
      revision: 1,
    });

    setUsage(familyAId, ownerUserId, { boards: 8 });
    const ownerQuotas = await getQuotasRoute(
      buildRequest("GET", `/api/families/${familyAId}/quotas`, { cookie: ownerCookie }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    const ownerQuotasEnvelope = await readEnvelope<{
      quotas: Array<{ feature: string; used: number; ceiling: number; remaining: number }>;
    }>(ownerQuotas);
    expect(
      ownerQuotasEnvelope.data?.quotas.find((item) => item.feature === "boards"),
    ).toMatchObject({ used: 8, ceiling: 5, remaining: 0 });

    const viewerOnOwner = await getQuotasRoute(
      buildRequest("GET", `/api/families/${familyAId}/quotas?userId=${ownerUserId}`, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(viewerOnOwner.status).toBe(403);
    const outsiderQuotas = await getQuotasRoute(
      buildRequest("GET", `/api/families/${familyAId}/quotas`, { cookie: outsiderCookie }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(outsiderQuotas.status).toBe(404);
    const crossFamilyQuotas = await getQuotasRoute(
      buildRequest("GET", `/api/families/${familyBId}/quotas`, { cookie: ownerCookie }),
      { params: Promise.resolve({ familyId: familyBId }) },
    );
    expect(crossFamilyQuotas.status).toBe(404);
    const unknownQuery = await getQuotasRoute(
      buildRequest("GET", `/api/families/${familyAId}/quotas?unknown=1`, { cookie: ownerCookie }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(unknownQuery.status).toBe(422);

    const ownerCreateKey = nextKey();
    const ownerRequestBody = {
      feature: "boards",
      requestedCeiling: 8,
      reason: "need more boards",
    };
    const ownerRequestResponse = await createQuotaRequestRoute(
      buildRequest("POST", `/api/families/${familyAId}/quota-requests`, {
        cookie: ownerCookie,
        idempotencyKey: ownerCreateKey,
        body: ownerRequestBody,
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(ownerRequestResponse.status).toBe(201);
    const ownerRequestEnvelope = await readEnvelope<QuotaRequestView>(ownerRequestResponse);
    if (!ownerRequestEnvelope.data) throw new Error("Missing quota request");
    const ownerRequestId = ownerRequestEnvelope.data.requestId;
    expect(ownerRequestEnvelope.data).toMatchObject({
      userId: ownerUserId,
      feature: "boards",
      requestedCeiling: 8,
      status: "pending",
      grantedCeiling: null,
      revision: 1,
    });
    expect(
      await prisma.auditEvent.count({
        where: { action: QUOTA_AUDIT_ACTIONS.request, targetId: ownerRequestId },
      }),
    ).toBe(1);

    const ownerRequestReplay = await createQuotaRequestRoute(
      buildRequest("POST", `/api/families/${familyAId}/quota-requests`, {
        cookie: ownerCookie,
        idempotencyKey: ownerCreateKey,
        body: ownerRequestBody,
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(ownerRequestReplay.status).toBe(201);
    expect((await readEnvelope<QuotaRequestView>(ownerRequestReplay)).data?.requestId).toBe(
      ownerRequestId,
    );
    expect(
      await prisma.auditEvent.count({
        where: { action: QUOTA_AUDIT_ACTIONS.request, targetId: ownerRequestId },
      }),
    ).toBe(1);

    const duplicatePending = await createQuotaRequestRoute(
      buildRequest("POST", `/api/families/${familyAId}/quota-requests`, {
        cookie: ownerCookie,
        body: { feature: "boards", requestedCeiling: 9 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(duplicatePending.status).toBe(409);
    expect((await readEnvelope(duplicatePending)).error?.code).toBe("QUOTA_REQUEST_PENDING");

    const notHigher = await createQuotaRequestRoute(
      buildRequest("POST", `/api/families/${familyAId}/quota-requests`, {
        cookie: viewerCookie,
        body: { feature: "boards", requestedCeiling: 5 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(notHigher.status).toBe(422);
    expect((await readEnvelope(notHigher)).error?.fieldErrors).toContainEqual({
      field: "requestedCeiling",
      code: "MUST_EXCEED_CURRENT_CEILING",
    });

    const reusedKey = await createQuotaRequestRoute(
      buildRequest("POST", `/api/families/${familyAId}/quota-requests`, {
        cookie: ownerCookie,
        idempotencyKey: ownerCreateKey,
        body: { feature: "boards", requestedCeiling: 9 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(reusedKey.status).toBe(409);
    expect((await readEnvelope(reusedKey)).error?.code).toBe("IDEMPOTENCY_KEY_REUSED");

    const viewerRequestResponse = await createQuotaRequestRoute(
      buildRequest("POST", `/api/families/${familyAId}/quota-requests`, {
        cookie: viewerCookie,
        body: { feature: "capsules", requestedCeiling: 10 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(viewerRequestResponse.status).toBe(201);
    const viewerRequest = (await readEnvelope<QuotaRequestView>(viewerRequestResponse)).data;
    if (!viewerRequest) throw new Error("Missing viewer request");

    const viewerList = await listQuotaRequestsRoute(
      buildRequest("GET", `/api/families/${familyAId}/quota-requests`, { cookie: viewerCookie }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(viewerList.status).toBe(200);
    const viewerListEnvelope = await readEnvelope<{ requests: QuotaRequestView[] }>(viewerList);
    expect(viewerListEnvelope.data?.requests.map((item) => item.requestId)).toEqual([
      viewerRequest.requestId,
    ]);
    const viewerListOther = await listQuotaRequestsRoute(
      buildRequest("GET", `/api/families/${familyAId}/quota-requests?userId=${ownerUserId}`, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(viewerListOther.status).toBe(403);

    const ownerPage1 = await listQuotaRequestsRoute(
      buildRequest("GET", `/api/families/${familyAId}/quota-requests?limit=1`, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(ownerPage1.status).toBe(200);
    const ownerPage1Envelope = await readEnvelope<{
      requests: QuotaRequestView[];
      pageInfo: { nextCursor: string | null; hasMore: boolean };
    }>(ownerPage1);
    expect(ownerPage1Envelope.data?.requests).toHaveLength(1);
    expect(ownerPage1Envelope.data?.pageInfo.hasMore).toBe(true);
    const cursor = ownerPage1Envelope.data?.pageInfo.nextCursor;
    expect(cursor).toBeTruthy();
    const ownerPage2 = await listQuotaRequestsRoute(
      buildRequest(
        "GET",
        `/api/families/${familyAId}/quota-requests?limit=10&cursor=${encodeURIComponent(cursor ?? "")}`,
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    const ownerPage2Envelope = await readEnvelope<{ requests: QuotaRequestView[] }>(ownerPage2);
    const allRequestIds = [
      ...(ownerPage1Envelope.data?.requests ?? []),
      ...(ownerPage2Envelope.data?.requests ?? []),
    ].map((item) => item.requestId);
    expect(new Set(allRequestIds).size).toBe(allRequestIds.length);
    expect(allRequestIds).toEqual(
      expect.arrayContaining([ownerRequestId, viewerRequest.requestId]),
    );
    const filteredList = await listQuotaRequestsRoute(
      buildRequest(
        "GET",
        `/api/families/${familyAId}/quota-requests?feature=boards&status=pending&userId=${ownerUserId}`,
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(filteredList.status).toBe(200);
    const filteredEnvelope = await readEnvelope<{ requests: QuotaRequestView[] }>(filteredList);
    expect(filteredEnvelope.data?.requests.map((item) => item.requestId)).toEqual([ownerRequestId]);

    const wrongRequesterCancel = await cancelQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${viewerRequest.requestId}/cancel`,
        { cookie: ownerCookie, body: {} },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: viewerRequest.requestId }) },
    );
    expect(wrongRequesterCancel.status).toBe(404);

    const cancelKey = nextKey();
    const cancelResponse = await cancelQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${viewerRequest.requestId}/cancel`,
        { cookie: viewerCookie, idempotencyKey: cancelKey, body: { expectedRequestRevision: 1 } },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: viewerRequest.requestId }) },
    );
    expect(cancelResponse.status).toBe(200);
    const cancelledRequest = (await readEnvelope<QuotaRequestView>(cancelResponse)).data;
    expect(cancelledRequest).toMatchObject({ status: "cancelled", revision: 2 });
    expect(cancelledRequest?.closedAt).toBeTruthy();
    const cancelReplay = await cancelQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${viewerRequest.requestId}/cancel`,
        { cookie: viewerCookie, idempotencyKey: cancelKey, body: { expectedRequestRevision: 1 } },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: viewerRequest.requestId }) },
    );
    expect(cancelReplay.status).toBe(200);
    const cancelAgain = await cancelQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${viewerRequest.requestId}/cancel`,
        { cookie: viewerCookie, body: {} },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: viewerRequest.requestId }) },
    );
    expect(cancelAgain.status).toBe(409);
    expect((await readEnvelope(cancelAgain)).error?.code).toBe("STATE_CONFLICT");

    const viewerRequest2Response = await createQuotaRequestRoute(
      buildRequest("POST", `/api/families/${familyAId}/quota-requests`, {
        cookie: viewerCookie,
        body: { feature: "capsules", requestedCeiling: 10 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(viewerRequest2Response.status).toBe(201);
    const viewerRequest2 = (await readEnvelope<QuotaRequestView>(viewerRequest2Response)).data;
    if (!viewerRequest2) throw new Error("Missing second viewer request");

    const viewerApproveSelf = await approveQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${viewerRequest2.requestId}/approve`,
        { cookie: viewerCookie, body: { grantedCeiling: 8, expectedRequestRevision: 1 } },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: viewerRequest2.requestId }) },
    );
    expect(viewerApproveSelf.status).toBe(403);
    const editorApprove = await approveQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${viewerRequest2.requestId}/approve`,
        { cookie: editorCookie, body: { grantedCeiling: 8, expectedRequestRevision: 1 } },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: viewerRequest2.requestId }) },
    );
    expect(editorApprove.status).toBe(403);

    const approveKey = nextKey();
    const approveResponse = await approveQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${viewerRequest2.requestId}/approve`,
        {
          cookie: ownerCookie,
          idempotencyKey: approveKey,
          body: { grantedCeiling: 8, expectedRequestRevision: 1 },
        },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: viewerRequest2.requestId }) },
    );
    expect(approveResponse.status).toBe(200);
    const approveEnvelope = await readEnvelope<{
      request: QuotaRequestView;
      quota: { userId: string; feature: string; ceiling: number; revision: number };
    }>(approveResponse);
    expect(approveEnvelope.data?.request).toMatchObject({
      status: "approved",
      grantedCeiling: 8,
      decidedByUserId: ownerUserId,
      revision: 2,
    });
    expect(approveEnvelope.data?.quota).toMatchObject({
      userId: viewerUserId,
      feature: "capsules",
      ceiling: 8,
      revision: 2,
    });
    const approveReplay = await approveQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${viewerRequest2.requestId}/approve`,
        {
          cookie: ownerCookie,
          idempotencyKey: approveKey,
          body: { grantedCeiling: 8, expectedRequestRevision: 1 },
        },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: viewerRequest2.requestId }) },
    );
    expect(approveReplay.status).toBe(200);
    expect(
      await prisma.auditEvent.count({
        where: { action: QUOTA_AUDIT_ACTIONS.decision, targetId: viewerRequest2.requestId },
      }),
    ).toBe(1);
    const approveAgain = await approveQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${viewerRequest2.requestId}/approve`,
        { cookie: ownerCookie, body: { grantedCeiling: 9, expectedRequestRevision: 2 } },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: viewerRequest2.requestId }) },
    );
    expect(approveAgain.status).toBe(409);
    const cancelApproved = await cancelQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${viewerRequest2.requestId}/cancel`,
        { cookie: viewerCookie, body: {} },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: viewerRequest2.requestId }) },
    );
    expect(cancelApproved.status).toBe(409);

    const viewerQuotasAfterApprove = await getQuotasRoute(
      buildRequest("GET", `/api/families/${familyAId}/quotas`, { cookie: viewerCookie }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    const viewerQuotasAfterApproveEnvelope = await readEnvelope<{
      quotas: Array<{ feature: string; ceiling: number; revision: number }>;
    }>(viewerQuotasAfterApprove);
    expect(
      viewerQuotasAfterApproveEnvelope.data?.quotas.find((item) => item.feature === "capsules"),
    ).toMatchObject({ ceiling: 8, revision: 2 });

    const ownerAdjustOwnViewer = await adjustQuotaRoute(
      buildRequest("PUT", `/api/families/${familyAId}/quotas/${ownerUserId}/boards`, {
        cookie: viewerCookie,
        body: { ceiling: 10, expectedRevision: 1 },
      }),
      { params: Promise.resolve({ familyId: familyAId, userId: ownerUserId, feature: "boards" }) },
    );
    expect(ownerAdjustOwnViewer.status).toBe(403);

    const adjustKey1 = nextKey();
    const adjustBelowRequest = await adjustQuotaRoute(
      buildRequest("PUT", `/api/families/${familyAId}/quotas/${ownerUserId}/boards`, {
        cookie: ownerCookie,
        idempotencyKey: adjustKey1,
        body: { ceiling: 7, expectedRevision: 1 },
      }),
      { params: Promise.resolve({ familyId: familyAId, userId: ownerUserId, feature: "boards" }) },
    );
    expect(adjustBelowRequest.status).toBe(200);
    const adjustBelowEnvelope = await readEnvelope<{
      quota: { ceiling: number; revision: number };
      closedRequest: QuotaRequestView | null;
    }>(adjustBelowRequest);
    expect(adjustBelowEnvelope.data?.quota).toMatchObject({ ceiling: 7, revision: 2 });
    expect(adjustBelowEnvelope.data?.closedRequest).toBeNull();

    const adjustToRequest = await adjustQuotaRoute(
      buildRequest("PUT", `/api/families/${familyAId}/quotas/${ownerUserId}/boards`, {
        cookie: ownerCookie,
        body: { ceiling: 9, expectedRevision: 2 },
      }),
      { params: Promise.resolve({ familyId: familyAId, userId: ownerUserId, feature: "boards" }) },
    );
    expect(adjustToRequest.status).toBe(200);
    const adjustToRequestEnvelope = await readEnvelope<{
      quota: { ceiling: number; revision: number };
      closedRequest: QuotaRequestView | null;
    }>(adjustToRequest);
    expect(adjustToRequestEnvelope.data?.quota).toMatchObject({ ceiling: 9, revision: 3 });
    expect(adjustToRequestEnvelope.data?.closedRequest).toMatchObject({
      requestId: ownerRequestId,
      status: "received",
      grantedCeiling: 9,
      revision: 2,
    });
    const staleAdjust = await adjustQuotaRoute(
      buildRequest("PUT", `/api/families/${familyAId}/quotas/${ownerUserId}/boards`, {
        cookie: ownerCookie,
        body: { ceiling: 10, expectedRevision: 2 },
      }),
      { params: Promise.resolve({ familyId: familyAId, userId: ownerUserId, feature: "boards" }) },
    );
    expect(staleAdjust.status).toBe(409);
    expect((await readEnvelope(staleAdjust)).error?.code).toBe("REVISION_CONFLICT");
    const approveReceived = await approveQuotaRequestRoute(
      buildRequest("POST", `/api/families/${familyAId}/quota-requests/${ownerRequestId}/approve`, {
        cookie: ownerCookie,
        body: { grantedCeiling: 11, expectedRequestRevision: 2 },
      }),
      { params: Promise.resolve({ familyId: familyAId, requestId: ownerRequestId }) },
    );
    expect(approveReceived.status).toBe(409);
    const ownerQuotasAfterAdjust = await getQuotasRoute(
      buildRequest("GET", `/api/families/${familyAId}/quotas`, { cookie: ownerCookie }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    const ownerQuotasAfterAdjustEnvelope = await readEnvelope<{
      quotas: Array<{ feature: string; used: number; ceiling: number; remaining: number }>;
    }>(ownerQuotasAfterAdjust);
    expect(
      ownerQuotasAfterAdjustEnvelope.data?.quotas.find((item) => item.feature === "boards"),
    ).toMatchObject({ used: 8, ceiling: 9, remaining: 1 });

    const rejectRequestResponse = await createQuotaRequestRoute(
      buildRequest("POST", `/api/families/${familyAId}/quota-requests`, {
        cookie: ownerCookie,
        body: { feature: "memories", requestedCeiling: 6 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(rejectRequestResponse.status).toBe(201);
    const rejectRequest = (await readEnvelope<QuotaRequestView>(rejectRequestResponse)).data;
    if (!rejectRequest) throw new Error("Missing reject request");
    const rejectResponse = await rejectQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${rejectRequest.requestId}/reject`,
        {
          cookie: ownerCookie,
          body: { expectedRequestRevision: 1, reason: "not enough capacity" },
        },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: rejectRequest.requestId }) },
    );
    expect(rejectResponse.status).toBe(200);
    expect((await readEnvelope<QuotaRequestView>(rejectResponse)).data).toMatchObject({
      status: "rejected",
      grantedCeiling: null,
      revision: 2,
    });
    const approveRejected = await approveQuotaRequestRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/quota-requests/${rejectRequest.requestId}/approve`,
        { cookie: ownerCookie, body: { grantedCeiling: 7, expectedRequestRevision: 2 } },
      ),
      { params: Promise.resolve({ familyId: familyAId, requestId: rejectRequest.requestId }) },
    );
    expect(approveRejected.status).toBe(409);

    // SA explicit deny of quota.manage on the Family Owner blocks adjustments.
    await prisma.capabilityOverride.create({
      data: {
        familyId: familyAId,
        userId: ownerUserId,
        capability: "quotaManage",
        scope: "family",
        scopeKey: "family",
        effect: "deny",
        updatedByUserId: saUserId,
      },
    });
    const deniedAdjust = await adjustQuotaRoute(
      buildRequest("PUT", `/api/families/${familyAId}/quotas/${viewerUserId}/memories`, {
        cookie: ownerCookie,
        body: { ceiling: 10, expectedRevision: 1 },
      }),
      {
        params: Promise.resolve({ familyId: familyAId, userId: viewerUserId, feature: "memories" }),
      },
    );
    expect(deniedAdjust.status).toBe(403);
    const saAdjust = await adjustQuotaRoute(
      buildRequest("PUT", `/api/families/${familyAId}/quotas/${viewerUserId}/memories`, {
        cookie: saCookie,
        body: { ceiling: 6, expectedRevision: 1 },
      }),
      {
        params: Promise.resolve({ familyId: familyAId, userId: viewerUserId, feature: "memories" }),
      },
    );
    expect(saAdjust.status).toBe(200);
    const saView = await getQuotasRoute(
      buildRequest("GET", `/api/families/${familyAId}/quotas?userId=${ownerUserId}`, {
        cookie: saCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(saView.status).toBe(200);
    await prisma.capabilityOverride.deleteMany({
      where: { familyId: familyAId, userId: ownerUserId, capability: "quotaManage" },
    });
    const allowedAgain = await adjustQuotaRoute(
      buildRequest("PUT", `/api/families/${familyAId}/quotas/${viewerUserId}/memories`, {
        cookie: ownerCookie,
        body: { ceiling: 7, expectedRevision: 2 },
      }),
      {
        params: Promise.resolve({ familyId: familyAId, userId: viewerUserId, feature: "memories" }),
      },
    );
    expect(allowedAgain.status).toBe(200);

    setUsage(familyAId, viewerUserId, { boards: 5 });
    await expect(
      prisma.$transaction(async (tx) => {
        await assertQuotaAllowsNewItem({
          tx,
          familyId: familyAId,
          userId: viewerUserId,
          feature: "boards",
        });
      }),
    ).rejects.toMatchObject({ status: 409, code: "QUOTA_COUNT_FULL" });
    setUsage(familyAId, viewerUserId, { boards: 4 });
    await expect(
      prisma.$transaction(async (tx) => {
        await assertQuotaAllowsNewItem({
          tx,
          familyId: familyAId,
          userId: viewerUserId,
          feature: "boards",
        });
      }),
    ).resolves.toBeUndefined();
  }, 300_000);

  it("reserves, commits, fails, cleans up, and caps media storage durably", async () => {
    const initialAdminStorage = await adminStorageRoute(
      buildRequest("GET", "/api/admin/storage", { cookie: saCookie }),
    );
    expect(initialAdminStorage.status).toBe(200);
    const initialStorageEnvelope = await readEnvelope<{
      system: {
        capBytes: number | null;
        totalTrackedBytes: number;
        remainingBytes: number | null;
      };
      families: unknown[];
    }>(initialAdminStorage);
    expect(initialStorageEnvelope.data?.system.capBytes).toBeNull();
    expect(initialStorageEnvelope.data?.system.remainingBytes).toBeNull();
    expect(initialStorageEnvelope.data?.system.totalTrackedBytes).toBeGreaterThanOrEqual(0);
    expect(Array.isArray(initialStorageEnvelope.data?.families)).toBe(true);
    const adminStorageOwner = await adminStorageRoute(
      buildRequest("GET", "/api/admin/storage", { cookie: ownerCookie }),
    );
    expect(adminStorageOwner.status).toBe(403);

    const capOwnerAttempt = await storageCapRoute(
      buildRequest("PATCH", `/api/families/${familyAId}/storage-cap`, {
        cookie: ownerCookie,
        body: { storageCapBytes: 2_000_000, expectedRevision: 1 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(capOwnerAttempt.status).toBe(403);
    // Other integration files may be creating their own Family pools in
    // parallel, so derive a system cap above current global tracked bytes for
    // the SA-only cap validation, then unset it for Family-isolated upload tests.
    const overviewForCap = await adminStorageRoute(
      buildRequest("GET", "/api/admin/storage", { cookie: saCookie }),
    );
    const overviewForCapEnvelope = await readEnvelope<{
      system: { totalTrackedBytes: number };
    }>(overviewForCap);
    const dynamicSystemCap =
      (overviewForCapEnvelope.data?.system.totalTrackedBytes ?? 0) + 10_000_000;
    process.env.SYSTEM_STORAGE_CAP_BYTES = String(dynamicSystemCap);
    resetServerEnvCacheForTests();
    const capTooHigh = await storageCapRoute(
      buildRequest("PATCH", `/api/families/${familyAId}/storage-cap`, {
        cookie: saCookie,
        body: { storageCapBytes: dynamicSystemCap + 1, expectedRevision: 1 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(capTooHigh.status).toBe(409);
    expect((await readEnvelope(capTooHigh)).error?.code).toBe("STORAGE_CAP_EXCEEDED");
    const capKey = nextKey();
    const capSet = await storageCapRoute(
      buildRequest("PATCH", `/api/families/${familyAId}/storage-cap`, {
        cookie: saCookie,
        idempotencyKey: capKey,
        body: { storageCapBytes: 2_000_000, expectedRevision: 1 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(capSet.status).toBe(200);
    const capSetEnvelope = await readEnvelope<{
      familyId: string;
      storageCapBytes: number;
      revision: number;
      systemCapBytes: number;
    }>(capSet);
    expect(capSetEnvelope.data).toMatchObject({
      familyId: familyAId,
      storageCapBytes: 2_000_000,
      revision: 2,
      systemCapBytes: dynamicSystemCap,
    });
    const capReplay = await storageCapRoute(
      buildRequest("PATCH", `/api/families/${familyAId}/storage-cap`, {
        cookie: saCookie,
        idempotencyKey: capKey,
        body: { storageCapBytes: 2_000_000, expectedRevision: 1 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(capReplay.status).toBe(200);
    expect((await readEnvelope<{ revision: number }>(capReplay)).data?.revision).toBe(2);
    const capStale = await storageCapRoute(
      buildRequest("PATCH", `/api/families/${familyAId}/storage-cap`, {
        cookie: saCookie,
        body: { storageCapBytes: 1_500_000, expectedRevision: 1 },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(capStale.status).toBe(409);
    expect((await readEnvelope(capStale)).error?.code).toBe("REVISION_CONFLICT");
    delete process.env.SYSTEM_STORAGE_CAP_BYTES;
    resetServerEnvCacheForTests();

    const ownerActor = await prisma.user.findUniqueOrThrow({ where: { id: ownerUserId } });
    const firstUpload = await initiateMediaUpload({
      db: prisma,
      storage,
      actor: ownerActor,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "board",
        contextId: randomUUID(),
        purpose: "board_object_image",
        declaredByteSize: 1_500_000,
        declaredMimeType: "image/jpeg",
      }),
      requestId: randomUUID(),
    });
    const poolAfterReserve = await prisma.storagePool.findUniqueOrThrow({
      where: { familyId: familyAId },
    });
    expect(poolAfterReserve.reservedBytes).toBe(1_500_000n);
    expect(poolAfterReserve.usedBytes).toBe(0n);
    const reservation = await prisma.storageReservation.findUniqueOrThrow({
      where: { kind_refId: { kind: "media_upload", refId: firstUpload.uploadId } },
    });
    expect(reservation).toMatchObject({ state: "active", bytes: 1_500_000n });

    await expect(
      initiateMediaUpload({
        db: prisma,
        storage,
        actor: ownerActor,
        familyId: familyAId,
        input: parseInitiateInput({
          contextType: "board",
          contextId: randomUUID(),
          purpose: "board_object_image",
          declaredByteSize: 1_000_000,
        }),
        requestId: randomUUID(),
      }),
    ).rejects.toMatchObject({ status: 409, code: "STORAGE_FULL" });
    expect(await prisma.mediaUpload.count({ where: { familyId: familyAId } })).toBe(1);

    const firstTempKey = storage.putAtUploadUrl(
      firstUpload.uploadAuthorization.url,
      imageBytes,
      "image/jpeg",
    );
    const completeFirst = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${firstUpload.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: firstUpload.uploadId }) },
    );
    expect(completeFirst.status).toBe(201);
    const firstCompleteEnvelope = await readEnvelope<{
      mediaId: string;
      bytes: number;
      variants: Array<{ bytes: number }>;
    }>(completeFirst);
    if (!firstCompleteEnvelope.data) throw new Error("Missing complete data");
    const mediaId = firstCompleteEnvelope.data.mediaId;
    expect(storage.objects.has(firstTempKey)).toBe(false);
    expect(
      await prisma.auditEvent.count({
        where: { action: MEDIA_AUDIT_ACTIONS.uploadComplete, targetId: mediaId },
      }),
    ).toBe(1);
    const variantAggregate = await prisma.mediaVariant.aggregate({
      where: { mediaId },
      _sum: { bytes: true },
    });
    const usedAfterFirst = BigInt(variantAggregate._sum.bytes ?? 0);
    const poolAfterComplete = await prisma.storagePool.findUniqueOrThrow({
      where: { familyId: familyAId },
    });
    expect(poolAfterComplete.reservedBytes).toBe(0n);
    expect(poolAfterComplete.pendingCleanupBytes).toBe(0n);
    expect(poolAfterComplete.usedBytes).toBe(usedAfterFirst);
    expect(
      (
        await prisma.storageReservation.findUniqueOrThrow({
          where: { kind_refId: { kind: "media_upload", refId: firstUpload.uploadId } },
        })
      ).state,
    ).toBe("released");

    await prisma.storagePool.update({
      where: { familyId: familyAId },
      data: { usedBytes: 999n, reservedBytes: 777n, pendingCleanupBytes: 55n },
    });
    const reconciled = await reconcileFamilyStoragePool({ db: prisma, familyId: familyAId });
    expect(reconciled).toMatchObject({
      usedBytes: Number(usedAfterFirst),
      reservedBytes: 0,
      pendingCleanupBytes: 0,
    });

    // Failed upload keeps actual temp bytes as pending cleanup until deleted.
    const failedUpload = await initiateMediaUpload({
      db: prisma,
      storage,
      actor: ownerActor,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "board",
        contextId: randomUUID(),
        purpose: "board_object_image",
        declaredByteSize: 100_000,
      }),
      requestId: randomUUID(),
    });
    const invalidBytes = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    const failedTempKey = storage.putAtUploadUrl(
      failedUpload.uploadAuthorization.url,
      invalidBytes,
      "image/svg+xml",
    );
    const failedComplete = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${failedUpload.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: failedUpload.uploadId }) },
    );
    expect(failedComplete.status).toBe(415);
    const failedRow = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: failedUpload.uploadId },
    });
    expect(failedRow).toMatchObject({
      status: "failed",
      errorCode: "UNSUPPORTED_MEDIA_TYPE",
      tempBytes: invalidBytes.byteLength,
    });
    expect(failedRow.tempKey).toBe(failedTempKey);
    const poolAfterFailure = await prisma.storagePool.findUniqueOrThrow({
      where: { familyId: familyAId },
    });
    expect(poolAfterFailure.usedBytes).toBe(usedAfterFirst);
    expect(poolAfterFailure.reservedBytes).toBe(0n);
    expect(poolAfterFailure.pendingCleanupBytes).toBe(BigInt(invalidBytes.byteLength));
    expect(
      (
        await prisma.storageReservation.findUniqueOrThrow({
          where: { kind_refId: { kind: "media_upload", refId: failedUpload.uploadId } },
        })
      ).state,
    ).toBe("pending_cleanup");

    await cleanupExpiredMediaUploads({
      db: prisma,
      storage,
      now: new Date(failedRow.expiresAt.getTime() - 1_000),
    });
    expect(storage.objects.has(failedTempKey)).toBe(true);
    expect(
      (await prisma.storagePool.findUniqueOrThrow({ where: { familyId: familyAId } }))
        .pendingCleanupBytes,
    ).toBe(BigInt(invalidBytes.byteLength));
    const cleanupResult = await cleanupExpiredMediaUploads({
      db: prisma,
      storage,
      now: new Date(failedRow.expiresAt.getTime() + 1_000),
    });
    expect(cleanupResult.deletedObjects).toBeGreaterThanOrEqual(1);
    expect(storage.objects.has(failedTempKey)).toBe(false);
    expect(
      (await prisma.mediaUpload.findUniqueOrThrow({ where: { id: failedUpload.uploadId } }))
        .tempKey,
    ).toBeNull();
    const poolAfterCleanup = await prisma.storagePool.findUniqueOrThrow({
      where: { familyId: familyAId },
    });
    expect(poolAfterCleanup.pendingCleanupBytes).toBe(0n);
    expect(poolAfterCleanup.reservedBytes).toBe(0n);
    expect(poolAfterCleanup.usedBytes).toBe(usedAfterFirst);

    // Cancel deletes temp immediately and releases its reservation.
    const cancelUpload = await initiateMediaUpload({
      db: prisma,
      storage,
      actor: ownerActor,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "board",
        contextId: randomUUID(),
        purpose: "board_object_image",
        declaredByteSize: 100_000,
      }),
      requestId: randomUUID(),
    });
    const cancelTempKey = storage.putAtUploadUrl(
      cancelUpload.uploadAuthorization.url,
      imageBytes,
      "image/jpeg",
    );
    const cancelResponse = await cancelUploadRoute(
      buildRequest("DELETE", `/api/families/${familyAId}/media-uploads/${cancelUpload.uploadId}`, {
        cookie: ownerCookie,
        idempotencyKey: nextKey(),
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: cancelUpload.uploadId }) },
    );
    expect(cancelResponse.status).toBe(204);
    expect(storage.objects.has(cancelTempKey)).toBe(false);
    const poolAfterCancel = await prisma.storagePool.findUniqueOrThrow({
      where: { familyId: familyAId },
    });
    expect(poolAfterCancel.reservedBytes).toBe(0n);
    expect(poolAfterCancel.pendingCleanupBytes).toBe(0n);
    expect(poolAfterCancel.usedBytes).toBe(usedAfterFirst);
    const cancelReady = await cancelUploadRoute(
      buildRequest("DELETE", `/api/families/${familyAId}/media-uploads/${firstUpload.uploadId}`, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId: familyAId, uploadId: firstUpload.uploadId }) },
    );
    expect(cancelReady.status).toBe(409);

    // Retry at full storage releases old pending bytes and returns STORAGE_FULL.
    const retryFailed = await initiateMediaUpload({
      db: prisma,
      storage,
      actor: ownerActor,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "board",
        contextId: randomUUID(),
        purpose: "board_object_image",
        declaredByteSize: 100_000,
      }),
      requestId: randomUUID(),
    });
    storage.putAtUploadUrl(
      retryFailed.uploadAuthorization.url,
      Buffer.from("<invalid-media>"),
      "image/jpeg",
    );
    const retryFailComplete = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${retryFailed.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: retryFailed.uploadId }) },
    );
    expect(retryFailComplete.status).toBe(415);
    const capAtUsed = await storageCapRoute(
      buildRequest("PATCH", `/api/families/${familyAId}/storage-cap`, {
        cookie: saCookie,
        body: {
          storageCapBytes: Number(usedAfterFirst),
          expectedRevision: await currentPoolRevision(),
        },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(capAtUsed.status).toBe(200);
    const retryBlocked = await retryUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${retryFailed.uploadId}/retry`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: retryFailed.uploadId }) },
    );
    expect(retryBlocked.status).toBe(409);
    expect((await readEnvelope(retryBlocked)).error?.code).toBe("STORAGE_FULL");
    const poolAfterBlockedRetry = await prisma.storagePool.findUniqueOrThrow({
      where: { familyId: familyAId },
    });
    expect(poolAfterBlockedRetry.reservedBytes).toBe(0n);
    expect(poolAfterBlockedRetry.pendingCleanupBytes).toBe(0n);
    expect(poolAfterBlockedRetry.usedBytes).toBe(usedAfterFirst);
    expect(
      (await prisma.mediaUpload.findUniqueOrThrow({ where: { id: retryFailed.uploadId } })).tempKey,
    ).toBeNull();

    const restoredCap = await storageCapRoute(
      buildRequest("PATCH", `/api/families/${familyAId}/storage-cap`, {
        cookie: saCookie,
        body: {
          storageCapBytes: 2_000_000,
          expectedRevision: await currentPoolRevision(),
        },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(restoredCap.status).toBe(200);

    const retryKey = nextKey();
    const retryResponse = await retryUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${retryFailed.uploadId}/retry`,
        { cookie: ownerCookie, idempotencyKey: retryKey },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: retryFailed.uploadId }) },
    );
    expect(retryResponse.status).toBe(202);
    const retryEnvelope = await readEnvelope<{
      uploadAuthorization?: { url: string };
    }>(retryResponse);
    storage.putAtUploadUrl(
      retryEnvelope.data?.uploadAuthorization?.url ?? "",
      imageBytes,
      "image/jpeg",
    );
    const retryComplete = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${retryFailed.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: retryFailed.uploadId }) },
    );
    expect(retryComplete.status).toBe(201);
    const retryCompleteEnvelope = await readEnvelope<{ mediaId: string }>(retryComplete);
    if (!retryCompleteEnvelope.data) throw new Error("Missing retry complete");
    const usedAfterRetry = (
      await prisma.storagePool.findUniqueOrThrow({ where: { familyId: familyAId } })
    ).usedBytes;
    expect(usedAfterRetry).toBeGreaterThan(usedAfterFirst);

    // Peak reservation at complete can fail STORAGE_FULL while old media stays readable.
    const tightCap = usedAfterRetry + 20_000n;
    const setTightCap = await storageCapRoute(
      buildRequest("PATCH", `/api/families/${familyAId}/storage-cap`, {
        cookie: saCookie,
        body: {
          storageCapBytes: Number(tightCap),
          expectedRevision: await currentPoolRevision(),
        },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(setTightCap.status).toBe(200);
    const existingAccess = await accessRoute(
      buildRequest("POST", `/api/families/${familyAId}/media/${mediaId}/access`, {
        cookie: viewerCookie,
        body: { variant: "thumbnail" },
      }),
      { params: Promise.resolve({ familyId: familyAId, mediaId }) },
    );
    expect(existingAccess.status).toBe(200);

    const peakFail = await initiateMediaUpload({
      db: prisma,
      storage,
      actor: ownerActor,
      familyId: familyAId,
      input: parseInitiateInput({
        contextType: "board",
        contextId: randomUUID(),
        purpose: "board_object_image",
        declaredByteSize: 10_000,
      }),
      requestId: randomUUID(),
    });
    storage.putAtUploadUrl(peakFail.uploadAuthorization.url, imageBytes, "image/jpeg");
    const peakComplete = await completeUploadRoute(
      buildRequest(
        "POST",
        `/api/families/${familyAId}/media-uploads/${peakFail.uploadId}/complete`,
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId: familyAId, uploadId: peakFail.uploadId }) },
    );
    expect(peakComplete.status).toBe(409);
    expect((await readEnvelope(peakComplete)).error?.code).toBe("STORAGE_FULL");
    const poolAfterPeak = await prisma.storagePool.findUniqueOrThrow({
      where: { familyId: familyAId },
    });
    expect(poolAfterPeak.usedBytes).toBe(usedAfterRetry);
    expect(poolAfterPeak.reservedBytes).toBe(0n);
    expect(poolAfterPeak.pendingCleanupBytes).toBe(BigInt(imageBytes.byteLength));
    const peakRow = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: peakFail.uploadId },
    });
    expect(peakRow.status).toBe("failed");
    expect(peakRow.errorCode).toBe("STORAGE_FULL");
    const peakCleanup = await cleanupExpiredMediaUploads({
      db: prisma,
      storage,
      now: new Date(peakRow.expiresAt.getTime() + 1_000),
    });
    expect(peakCleanup.deletedObjects).toBeGreaterThanOrEqual(1);
    expect(
      (await prisma.storagePool.findUniqueOrThrow({ where: { familyId: familyAId } }))
        .pendingCleanupBytes,
    ).toBe(0n);

    const restoreCapAgain = await storageCapRoute(
      buildRequest("PATCH", `/api/families/${familyAId}/storage-cap`, {
        cookie: saCookie,
        body: {
          storageCapBytes: 2_000_000,
          expectedRevision: await currentPoolRevision(),
        },
      }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(restoreCapAgain.status).toBe(200);

    // A tiny system-wide cap blocks new uploads even when the Family cap has room.
    process.env.SYSTEM_STORAGE_CAP_BYTES = "1";
    resetServerEnvCacheForTests();
    await expect(
      initiateMediaUpload({
        db: prisma,
        storage,
        actor: ownerActor,
        familyId: familyAId,
        input: parseInitiateInput({
          contextType: "board",
          contextId: randomUUID(),
          purpose: "board_object_image",
          declaredByteSize: 50_000,
        }),
        requestId: randomUUID(),
      }),
    ).rejects.toMatchObject({ status: 409, code: "STORAGE_FULL" });
    delete process.env.SYSTEM_STORAGE_CAP_BYTES;
    resetServerEnvCacheForTests();

    const finalAdminStorage = await adminStorageRoute(
      buildRequest("GET", "/api/admin/storage", { cookie: saCookie }),
    );
    const finalAdminEnvelope = await readEnvelope<{
      system: {
        capBytes: number | null;
        totalTrackedBytes: number;
        remainingBytes: number | null;
      };
      families: Array<{ familyId: string; usedBytes: number; ceilingBytes: number }>;
    }>(finalAdminStorage);
    expect(finalAdminEnvelope.data?.system.capBytes).toBeNull();
    expect(finalAdminEnvelope.data?.system.remainingBytes).toBeNull();
    expect(finalAdminEnvelope.data?.system.totalTrackedBytes).toBeGreaterThanOrEqual(
      Number(usedAfterRetry),
    );
    expect(
      finalAdminEnvelope.data?.families.find((item) => item.familyId === familyAId),
    ).toMatchObject({ usedBytes: Number(usedAfterRetry), ceilingBytes: 2_000_000 });
  }, 300_000);
});
