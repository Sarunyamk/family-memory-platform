import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { GET as adminStorageRoute } from "@/app/api/admin/storage/route";
import { GET as getQuotasRoute } from "@/app/api/families/[familyId]/quotas/route";
import { PATCH as storageCapRoute } from "@/app/api/families/[familyId]/storage-cap/route";
import {
  GET as listStorageRequestsRoute,
  POST as createStorageRequestRoute,
} from "@/app/api/families/[familyId]/storage-requests/route";
import { POST as cancelStorageRequestRoute } from "@/app/api/families/[familyId]/storage-requests/[requestId]/cancel/route";
import { POST as approveStorageRequestRoute } from "@/app/api/families/[familyId]/storage-requests/[requestId]/approve/route";
import { POST as rejectStorageRequestRoute } from "@/app/api/families/[familyId]/storage-requests/[requestId]/reject/route";
import { QUOTA_AUDIT_ACTIONS } from "@/domain/constants/quotas";
import { resetAuthCacheForTests } from "@/server/auth/config";
import { handleAuthRequest } from "@/server/auth/handler";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import { applyTestCsrfHeaders } from "@/server/http/csrf-test-headers";
import type { AdminStorageOverview } from "@/server/quotas/storage-administration";
import type {
  ApproveStorageRequestResult,
  StorageRequestListData,
  StorageRequestView,
} from "@/server/quotas/storage-requests";
import { setQuotaUsageResolverForTests } from "@/server/quotas/quota-usage";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const TEST_SECRET = "integration-test-secret-0123456789-abcdef";
const TEST_PASSPHRASE = "StorageReqTest2026!";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `itstores_${RUN_ID}`;
const DEFAULT_CAP = 500_000_000;

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.106.${((ipCounter - 1) % 200) + 1}`;
}

let keySeq = 0;
function nextKey(): string {
  keySeq += 1;
  return `idem-stores-${RUN_ID}-${String(keySeq).padStart(20, "0")}`;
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

describe.runIf(runDbTests)("storage requests and default caps (integration)", () => {
  let prisma: PrismaClient;
  let saUserId = "";
  let ownerUserId = "";
  let memberUserId = "";
  let outsiderUserId = "";
  let familyAId = "";
  let familyBId = "";
  let saCookie = "";
  let ownerCookie = "";
  let memberCookie = "";
  let outsiderCookie = "";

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
      where: { username: { startsWith: PREFIX } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);
    const families = await prisma.family.findMany({
      where: { name: { startsWith: PREFIX } },
      select: { id: true },
    });
    const familyIds = families.map((family) => family.id);
    if (familyIds.length > 0) {
      await prisma.storageRequest.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.quotaRequest.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.quota.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.storageReservation.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.storagePool.deleteMany({ where: { familyId: { in: familyIds } } });
    }
    if (userIds.length > 0) {
      await prisma.storageRequest.deleteMany({ where: { requesterUserId: { in: userIds } } });
      await prisma.idempotencyRecord.deleteMany({
        where: { actorScope: { in: userIds.map((id) => `user:${id}`) } },
      });
      await prisma.membership.deleteMany({ where: { userId: { in: userIds } } });
    }
    if (familyIds.length > 0) await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
    if (userIds.length > 0) await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.106." } } });
  }

  function createRequest(
    cookie: string,
    familyId: string,
    body: unknown,
    idempotencyKey?: string,
  ): Promise<Response> {
    return createStorageRequestRoute(
      buildRequest("POST", `/api/families/${familyId}/storage-requests`, {
        cookie,
        idempotencyKey,
        body,
      }),
      { params: Promise.resolve({ familyId }) },
    );
  }

  function approveRequest(
    cookie: string,
    familyId: string,
    requestId: string,
    body: unknown,
    idempotencyKey?: string,
  ): Promise<Response> {
    return approveStorageRequestRoute(
      buildRequest("POST", `/api/families/${familyId}/storage-requests/${requestId}/approve`, {
        cookie,
        idempotencyKey,
        body,
      }),
      { params: Promise.resolve({ familyId, requestId }) },
    );
  }

  function rejectRequest(
    cookie: string,
    familyId: string,
    requestId: string,
    body: unknown,
    idempotencyKey?: string,
  ): Promise<Response> {
    return rejectStorageRequestRoute(
      buildRequest("POST", `/api/families/${familyId}/storage-requests/${requestId}/reject`, {
        cookie,
        idempotencyKey,
        body,
      }),
      { params: Promise.resolve({ familyId, requestId }) },
    );
  }

  function cancelRequest(
    cookie: string,
    familyId: string,
    requestId: string,
    body: unknown,
    idempotencyKey?: string,
  ): Promise<Response> {
    return cancelStorageRequestRoute(
      buildRequest("POST", `/api/families/${familyId}/storage-requests/${requestId}/cancel`, {
        cookie,
        idempotencyKey,
        body,
      }),
      { params: Promise.resolve({ familyId, requestId }) },
    );
  }

  function listRequests(cookie: string, familyId: string, query = ""): Promise<Response> {
    return listStorageRequestsRoute(
      buildRequest("GET", `/api/families/${familyId}/storage-requests${query}`, { cookie }),
      { params: Promise.resolve({ familyId }) },
    );
  }

  function patchStorageCap(
    cookie: string,
    familyId: string,
    body: unknown,
    idempotencyKey?: string,
  ): Promise<Response> {
    return storageCapRoute(
      buildRequest("PATCH", `/api/families/${familyId}/storage-cap`, {
        cookie,
        idempotencyKey,
        body,
      }),
      { params: Promise.resolve({ familyId }) },
    );
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = BASE;
    process.env.BETTER_AUTH_SECRET = TEST_SECRET;
    delete process.env.SYSTEM_STORAGE_CAP_BYTES;
    resetServerEnvCacheForTests();
    resetAuthCacheForTests();
    prisma = getPrisma();
    setQuotaUsageResolverForTests(async () => ({ boards: 0, memories: 0, capsules: 0 }));
    await cleanupTestData();

    const passwordHash = await hashPassword(TEST_PASSPHRASE);
    saUserId = await createCredentialUser(`${PREFIX}_sa`, passwordHash);
    await prisma.user.update({
      where: { id: saUserId },
      data: { platformRole: "platform_super_admin" },
    });
    ownerUserId = await createCredentialUser(`${PREFIX}_owner`, passwordHash);
    memberUserId = await createCredentialUser(`${PREFIX}_member`, passwordHash);
    outsiderUserId = await createCredentialUser(`${PREFIX}_outsider`, passwordHash);
    familyAId = await createFamilyDirect(`${PREFIX} Family A`, ownerUserId);
    familyBId = await createFamilyDirect(`${PREFIX} Family B`, outsiderUserId);
    await prisma.membership.create({
      data: { familyId: familyAId, userId: memberUserId, roles: ["family_editor"] },
    });
    saCookie = await signIn(`${PREFIX}_sa`);
    ownerCookie = await signIn(`${PREFIX}_owner`);
    memberCookie = await signIn(`${PREFIX}_member`);
    outsiderCookie = await signIn(`${PREFIX}_outsider`);
  }, 300_000);

  afterAll(async () => {
    await cleanupTestData();
    setQuotaUsageResolverForTests(null);
    resetAuthCacheForTests();
    resetServerEnvCacheForTests();
    delete process.env.SYSTEM_STORAGE_CAP_BYTES;
    await prisma.$disconnect();
  }, 300_000);

  it("covers defaults, storage request lifecycle, direct cap closure, audit, and authorization", async () => {
    // Default Family cap is visible without creating a pool row.
    const initialQuotas = await getQuotasRoute(
      buildRequest("GET", `/api/families/${familyAId}/quotas`, { cookie: ownerCookie }),
      { params: Promise.resolve({ familyId: familyAId }) },
    );
    expect(initialQuotas.status).toBe(200);
    const initialQuotasEnvelope = await readEnvelope<{
      storage: {
        usedBytes: number;
        reservedBytes: number;
        pendingCleanupBytes: number;
        ceilingBytes: number;
        remainingBytes: number;
        revision: number;
      };
    }>(initialQuotas);
    expect(initialQuotasEnvelope.data?.storage).toEqual({
      usedBytes: 0,
      reservedBytes: 0,
      pendingCleanupBytes: 0,
      ceilingBytes: DEFAULT_CAP,
      remainingBytes: DEFAULT_CAP,
      revision: 1,
    });
    expect(await prisma.storagePool.findUnique({ where: { familyId: familyAId } })).toBeNull();

    const initialAdmin = await adminStorageRoute(
      buildRequest("GET", "/api/admin/storage", { cookie: saCookie }),
    );
    expect(initialAdmin.status).toBe(200);
    const initialAdminEnvelope = await readEnvelope<AdminStorageOverview>(initialAdmin);
    expect(initialAdminEnvelope.data?.system.capBytes).toBeNull();
    expect(initialAdminEnvelope.data?.system.remainingBytes).toBeNull();
    const adminFamilyA = initialAdminEnvelope.data?.families.find(
      (family) => family.familyId === familyAId,
    );
    const adminFamilyB = initialAdminEnvelope.data?.families.find(
      (family) => family.familyId === familyBId,
    );
    expect(adminFamilyA).toMatchObject({
      familyName: `${PREFIX} Family A`,
      usedBytes: 0,
      ceilingBytes: DEFAULT_CAP,
      remainingBytes: DEFAULT_CAP,
    });
    expect(adminFamilyB).toMatchObject({
      familyName: `${PREFIX} Family B`,
      ceilingBytes: DEFAULT_CAP,
    });
    expect(
      await adminStorageRoute(
        buildRequest("GET", "/api/admin/storage", { cookie: ownerCookie }),
      ).then((response) => response.status),
    ).toBe(403);

    // Requester validation: must exceed current default cap.
    const equalCap = await createRequest(ownerCookie, familyBId, {
      requestedBytes: DEFAULT_CAP,
    });
    expect(equalCap.status).toBe(404);
    const outsiderEqualCap = await createRequest(outsiderCookie, familyBId, {
      requestedBytes: DEFAULT_CAP,
    });
    expect(outsiderEqualCap.status).toBe(422);
    expect((await readEnvelope(outsiderEqualCap)).error?.fieldErrors?.[0]).toEqual({
      field: "requestedBytes",
      code: "MUST_EXCEED_CURRENT_CEILING",
    });

    const createKey = nextKey();
    const created = await createRequest(
      ownerCookie,
      familyAId,
      { requestedBytes: 800_000_000, reason: "  ต้องการพื้นที่สำหรับวิดีโอครอบครัว " },
      createKey,
    );
    expect(created.status).toBe(201);
    const createdEnvelope = await readEnvelope<StorageRequestView>(created);
    const request1 = createdEnvelope.data;
    if (!request1) throw new Error("Missing storage request");
    expect(request1).toMatchObject({
      familyId: familyAId,
      requesterUserId: ownerUserId,
      requestedBytes: 800_000_000,
      reason: "ต้องการพื้นที่สำหรับวิดีโอครอบครัว",
      status: "pending",
      grantedBytes: null,
      decidedByUserId: null,
      decisionReason: null,
      closedAt: null,
      revision: 1,
    });
    expect(
      await prisma.auditEvent.count({
        where: { action: QUOTA_AUDIT_ACTIONS.storageRequest, targetId: request1.requestId },
      }),
    ).toBe(1);
    const createAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: QUOTA_AUDIT_ACTIONS.storageRequest, targetId: request1.requestId },
    });
    expect(createAudit.changeSummary).toMatchObject({
      requestedBytes: 800_000_000,
      currentCeilingBytes: DEFAULT_CAP,
      status: "pending",
      requestRevision: 1,
    });

    const createReplay = await createRequest(
      ownerCookie,
      familyAId,
      { requestedBytes: 800_000_000, reason: "  ต้องการพื้นที่สำหรับวิดีโอครอบครัว " },
      createKey,
    );
    expect(createReplay.status).toBe(201);
    expect((await readEnvelope<StorageRequestView>(createReplay)).data?.requestId).toBe(
      request1.requestId,
    );
    expect(
      await prisma.auditEvent.count({
        where: { action: QUOTA_AUDIT_ACTIONS.storageRequest, targetId: request1.requestId },
      }),
    ).toBe(1);

    const duplicatePending = await createRequest(ownerCookie, familyAId, {
      requestedBytes: 900_000_000,
    });
    expect(duplicatePending.status).toBe(409);
    expect((await readEnvelope(duplicatePending)).error?.code).toBe("QUOTA_REQUEST_PENDING");
    const memberCreate = await createRequest(memberCookie, familyAId, {
      requestedBytes: 900_000_000,
    });
    expect(memberCreate.status).toBe(403);
    const outsiderCreate = await createRequest(outsiderCookie, familyAId, {
      requestedBytes: 900_000_000,
    });
    expect(outsiderCreate.status).toBe(404);

    const ownerList = await listRequests(ownerCookie, familyAId);
    expect(ownerList.status).toBe(200);
    const ownerListEnvelope = await readEnvelope<StorageRequestListData>(ownerList);
    expect(ownerListEnvelope.data?.requests.map((item) => item.requestId)).toEqual([
      request1.requestId,
    ]);
    expect((await listRequests(memberCookie, familyAId)).status).toBe(403);
    expect((await listRequests(outsiderCookie, familyAId)).status).toBe(404);
    expect((await listRequests(saCookie, familyAId)).status).toBe(200);

    // Cancel permission, revision conflict, success, replay, and terminal conflict.
    expect((await cancelRequest(memberCookie, familyAId, request1.requestId, {})).status).toBe(403);
    const cancelConflict = await cancelRequest(ownerCookie, familyAId, request1.requestId, {
      expectedRequestRevision: 99,
    });
    expect(cancelConflict.status).toBe(409);
    expect((await readEnvelope(cancelConflict)).error?.code).toBe("REVISION_CONFLICT");
    const cancelKey = nextKey();
    const cancelled = await cancelRequest(
      ownerCookie,
      familyAId,
      request1.requestId,
      { expectedRequestRevision: 1 },
      cancelKey,
    );
    expect(cancelled.status).toBe(200);
    const cancelledRequest = (await readEnvelope<StorageRequestView>(cancelled)).data;
    expect(cancelledRequest).toMatchObject({
      status: "cancelled",
      requestedBytes: 800_000_000,
      grantedBytes: null,
      revision: 2,
    });
    expect(cancelledRequest?.closedAt).toBeTruthy();
    const cancelReplay = await cancelRequest(
      ownerCookie,
      familyAId,
      request1.requestId,
      { expectedRequestRevision: 1 },
      cancelKey,
    );
    expect(cancelReplay.status).toBe(200);
    expect((await readEnvelope<StorageRequestView>(cancelReplay)).data?.revision).toBe(2);
    expect(
      await prisma.auditEvent.count({
        where: {
          action: QUOTA_AUDIT_ACTIONS.storageRequestCancel,
          targetId: request1.requestId,
        },
      }),
    ).toBe(1);
    const cancelAgain = await cancelRequest(ownerCookie, familyAId, request1.requestId, {});
    expect(cancelAgain.status).toBe(409);
    expect((await readEnvelope(cancelAgain)).error?.code).toBe("STATE_CONFLICT");

    // Create a fresh pending request and approve with SA-selected lower ceiling.
    const request2Response = await createRequest(ownerCookie, familyAId, {
      requestedBytes: 1_200_000_000,
      reason: "request two",
    });
    expect(request2Response.status).toBe(201);
    const request2 = (await readEnvelope<StorageRequestView>(request2Response)).data;
    if (!request2) throw new Error("Missing second storage request");
    expect(request2.revision).toBe(1);

    for (const [cookie, expectedStatus] of [
      [ownerCookie, 403],
      [memberCookie, 403],
      [outsiderCookie, 403],
    ] as const) {
      const attempt = await approveRequest(cookie, familyAId, request2.requestId, {
        grantedBytes: 900_000_000,
        expectedRequestRevision: 1,
      });
      expect(attempt.status).toBe(expectedStatus);
    }
    const approveStale = await approveRequest(saCookie, familyAId, request2.requestId, {
      grantedBytes: 900_000_000,
      expectedRequestRevision: 99,
    });
    expect(approveStale.status).toBe(409);
    expect((await readEnvelope(approveStale)).error?.code).toBe("REVISION_CONFLICT");
    const approveTooLow = await approveRequest(saCookie, familyAId, request2.requestId, {
      grantedBytes: DEFAULT_CAP,
      expectedRequestRevision: 1,
    });
    expect(approveTooLow.status).toBe(422);
    expect((await readEnvelope(approveTooLow)).error?.fieldErrors?.[0]).toEqual({
      field: "grantedBytes",
      code: "MUST_EXCEED_CURRENT_CEILING",
    });

    const overviewBeforeCap = await adminStorageRoute(
      buildRequest("GET", "/api/admin/storage", { cookie: saCookie }),
    );
    const overviewBeforeCapEnvelope = await readEnvelope<AdminStorageOverview>(overviewBeforeCap);
    const totalTracked = overviewBeforeCapEnvelope.data?.system.totalTrackedBytes ?? 0;
    const systemCap = totalTracked + 1_000_000_000;
    process.env.SYSTEM_STORAGE_CAP_BYTES = String(systemCap);
    resetServerEnvCacheForTests();
    const approveAboveSystem = await approveRequest(saCookie, familyAId, request2.requestId, {
      grantedBytes: systemCap + 1,
      expectedRequestRevision: 1,
    });
    expect(approveAboveSystem.status).toBe(409);
    expect((await readEnvelope(approveAboveSystem)).error?.code).toBe("STORAGE_CAP_EXCEEDED");
    delete process.env.SYSTEM_STORAGE_CAP_BYTES;
    resetServerEnvCacheForTests();
    expect(
      (await prisma.storageRequest.findUniqueOrThrow({ where: { id: request2.requestId } })).status,
    ).toBe("pending");

    const approveKey = nextKey();
    const approved = await approveRequest(
      saCookie,
      familyAId,
      request2.requestId,
      { grantedBytes: 900_000_000, expectedRequestRevision: 1 },
      approveKey,
    );
    expect(approved.status).toBe(200);
    const approvedEnvelope = await readEnvelope<ApproveStorageRequestResult>(approved);
    expect(approvedEnvelope.data?.request).toMatchObject({
      requestId: request2.requestId,
      status: "approved",
      requestedBytes: 1_200_000_000,
      grantedBytes: 900_000_000,
      decidedByUserId: saUserId,
      decisionReason: null,
      revision: 2,
    });
    expect(approvedEnvelope.data?.request.closedAt).toBeTruthy();
    expect(approvedEnvelope.data?.request.decidedAt).toBeTruthy();
    expect(approvedEnvelope.data?.storage).toMatchObject({
      usedBytes: 0,
      ceilingBytes: 900_000_000,
      remainingBytes: 900_000_000,
      revision: 2,
    });
    expect(
      await prisma.storagePool.findUniqueOrThrow({ where: { familyId: familyAId } }),
    ).toMatchObject({ ceilingBytes: 900_000_000n, revision: 2 });
    const decisionAuditRows = await prisma.auditEvent.findMany({
      where: { action: QUOTA_AUDIT_ACTIONS.storageDecision, targetId: request2.requestId },
    });
    expect(decisionAuditRows).toHaveLength(1);
    expect(decisionAuditRows[0]?.changeSummary).toMatchObject({
      requesterUserId: ownerUserId,
      requestedBytes: 1_200_000_000,
      grantedBytes: 900_000_000,
      previousStatus: "pending",
      newStatus: "approved",
      previousCeilingBytes: DEFAULT_CAP,
      newCeilingBytes: 900_000_000,
      poolRevisionBefore: 1,
      poolRevisionAfter: 2,
      requestRevisionBefore: 1,
      requestRevisionAfter: 2,
    });
    const approveReplay = await approveRequest(
      saCookie,
      familyAId,
      request2.requestId,
      { grantedBytes: 900_000_000, expectedRequestRevision: 1 },
      approveKey,
    );
    expect(approveReplay.status).toBe(200);
    expect(
      await prisma.auditEvent.count({
        where: { action: QUOTA_AUDIT_ACTIONS.storageDecision, targetId: request2.requestId },
      }),
    ).toBe(1);
    const approveAgain = await approveRequest(saCookie, familyAId, request2.requestId, {
      grantedBytes: 950_000_000,
      expectedRequestRevision: 2,
    });
    expect(approveAgain.status).toBe(409);
    expect((await readEnvelope(approveAgain)).error?.code).toBe("STATE_CONFLICT");
    expect((await cancelRequest(ownerCookie, familyAId, request2.requestId, {})).status).toBe(409);

    // Reject flow.
    const request3Response = await createRequest(ownerCookie, familyAId, {
      requestedBytes: 2_000_000_000,
    });
    expect(request3Response.status).toBe(201);
    const request3 = (await readEnvelope<StorageRequestView>(request3Response)).data;
    if (!request3) throw new Error("Missing third storage request");
    const rejectStale = await rejectRequest(saCookie, familyAId, request3.requestId, {
      expectedRequestRevision: 99,
      reason: "stale",
    });
    expect(rejectStale.status).toBe(409);
    const rejected = await rejectRequest(saCookie, familyAId, request3.requestId, {
      expectedRequestRevision: 1,
      reason: "  งบพื้นที่ไม่พอ ",
    });
    expect(rejected.status).toBe(200);
    const rejectedRequest = (await readEnvelope<StorageRequestView>(rejected)).data;
    expect(rejectedRequest).toMatchObject({
      requestId: request3.requestId,
      status: "rejected",
      requestedBytes: 2_000_000_000,
      grantedBytes: null,
      decidedByUserId: saUserId,
      decisionReason: "งบพื้นที่ไม่พอ",
      revision: 2,
    });
    expect(rejectedRequest?.closedAt).toBeTruthy();
    const rejectAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: QUOTA_AUDIT_ACTIONS.storageDecision, targetId: request3.requestId },
    });
    expect(rejectAudit.reason).toBe("งบพื้นที่ไม่พอ");
    expect(rejectAudit.changeSummary).toMatchObject({
      newStatus: "rejected",
      grantedBytes: null,
      requestedBytes: 2_000_000_000,
    });

    // Direct adjust below requested keeps pending; reaching requested closes received.
    const request4Response = await createRequest(ownerCookie, familyAId, {
      requestedBytes: 1_000_000_000,
    });
    expect(request4Response.status).toBe(201);
    const request4 = (await readEnvelope<StorageRequestView>(request4Response)).data;
    if (!request4) throw new Error("Missing fourth storage request");

    const capBelow = await patchStorageCap(saCookie, familyAId, {
      storageCapBytes: 950_000_000,
      expectedRevision: 2,
    });
    expect(capBelow.status).toBe(200);
    expect((await readEnvelope<{ revision: number }>(capBelow)).data).toMatchObject({
      storageCapBytes: 950_000_000,
      revision: 3,
    });
    expect(
      (await prisma.storageRequest.findUniqueOrThrow({ where: { id: request4.requestId } })).status,
    ).toBe("pending");
    const belowAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: QUOTA_AUDIT_ACTIONS.storageCapChange, familyId: familyAId },
      orderBy: { occurredAt: "desc" },
    });
    expect(belowAudit.changeSummary).toMatchObject({
      previousCeilingBytes: 900_000_000,
      newCeilingBytes: 950_000_000,
      closedRequestId: null,
      closedRequestStatus: null,
    });

    const capAtRequest = await patchStorageCap(saCookie, familyAId, {
      storageCapBytes: 1_100_000_000,
      expectedRevision: 3,
    });
    expect(capAtRequest.status).toBe(200);
    const capAtResponse = (await readEnvelope<{ revision: number }>(capAtRequest)).data;
    expect(capAtResponse).toMatchObject({ storageCapBytes: 1_100_000_000, revision: 4 });
    const receivedRow = await prisma.storageRequest.findUniqueOrThrow({
      where: { id: request4.requestId },
    });
    expect(receivedRow).toMatchObject({
      status: "received",
      grantedBytes: 1_100_000_000n,
      decidedByUserId: saUserId,
      revision: 2,
      openKey: null,
    });
    expect(receivedRow.closedAt).toBeTruthy();
    const latestCapAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { action: QUOTA_AUDIT_ACTIONS.storageCapChange, familyId: familyAId },
      orderBy: { occurredAt: "desc" },
    });
    expect(latestCapAudit.changeSummary).toMatchObject({
      previousCeilingBytes: 950_000_000,
      newCeilingBytes: 1_100_000_000,
      closedRequestId: request4.requestId,
      closedRequestStatus: "received",
    });

    const history = await listRequests(ownerCookie, familyAId, "?status=received");
    expect(history.status).toBe(200);
    const historyEnvelope = await readEnvelope<StorageRequestListData>(history);
    expect(historyEnvelope.data?.requests.map((item) => item.requestId)).toEqual([
      request4.requestId,
    ]);
    const allList = await listRequests(ownerCookie, familyAId, "?limit=2");
    expect(allList.status).toBe(200);
    const allEnvelope = await readEnvelope<StorageRequestListData>(allList);
    expect(allEnvelope.data?.requests).toHaveLength(2);
    expect(allEnvelope.data?.pageInfo.hasMore).toBe(true);
    expect(allEnvelope.data?.pageInfo.nextCursor).toBeTruthy();
    if (allEnvelope.data?.pageInfo.nextCursor) {
      const page2 = await listRequests(
        ownerCookie,
        familyAId,
        `?limit=2&cursor=${encodeURIComponent(allEnvelope.data.pageInfo.nextCursor)}`,
      );
      expect(page2.status).toBe(200);
      const page2Envelope = await readEnvelope<StorageRequestListData>(page2);
      expect(page2Envelope.data?.requests.length).toBeGreaterThanOrEqual(1);
      expect(
        new Set([
          ...allEnvelope.data.requests.map((item) => item.requestId),
          ...(page2Envelope.data?.requests.map((item) => item.requestId) ?? []),
        ]).size,
      ).toBe(4);
    }

    // Admin overview includes pending/all storage requests and current family cap.
    const finalAdmin = await adminStorageRoute(
      buildRequest("GET", "/api/admin/storage", { cookie: saCookie }),
    );
    const finalAdminEnvelope = await readEnvelope<AdminStorageOverview>(finalAdmin);
    const finalFamilyA = finalAdminEnvelope.data?.families.find(
      (family) => family.familyId === familyAId,
    );
    expect(finalFamilyA).toMatchObject({
      familyName: `${PREFIX} Family A`,
      ceilingBytes: 1_100_000_000,
      revision: 4,
    });
    const adminRequests = (finalAdminEnvelope.data?.storageRequests ?? []).filter(
      (item) => item.familyId === familyAId,
    );
    expect(adminRequests).toHaveLength(4);
    const receivedAdminView = adminRequests.find((item) => item.requestId === request4.requestId);
    expect(receivedAdminView).toMatchObject({
      familyName: `${PREFIX} Family A`,
      requesterUsername: `${PREFIX}_owner`,
      status: "received",
      grantedBytes: 1_100_000_000,
      decidedByUsername: `${PREFIX}_sa`,
    });

    // System cap and stale pool revision reject direct cap changes.
    process.env.SYSTEM_STORAGE_CAP_BYTES = "1000000000";
    resetServerEnvCacheForTests();
    const capAboveSystem = await patchStorageCap(saCookie, familyAId, {
      storageCapBytes: 1_200_000_000,
      expectedRevision: 4,
    });
    expect(capAboveSystem.status).toBe(409);
    expect((await readEnvelope(capAboveSystem)).error?.code).toBe("STORAGE_CAP_EXCEEDED");
    delete process.env.SYSTEM_STORAGE_CAP_BYTES;
    resetServerEnvCacheForTests();
    const capStale = await patchStorageCap(saCookie, familyAId, {
      storageCapBytes: 1_200_000_000,
      expectedRevision: 3,
    });
    expect(capStale.status).toBe(409);
    expect((await readEnvelope(capStale)).error?.code).toBe("REVISION_CONFLICT");
    const ownerCapAttempt = await patchStorageCap(ownerCookie, familyAId, {
      storageCapBytes: 1_200_000_000,
      expectedRevision: 4,
    });
    expect(ownerCapAttempt.status).toBe(403);
    expect(await prisma.auditEvent.count({ where: { targetId: familyAId } })).toBeGreaterThan(0);
  }, 300_000);
});
