import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { POST as createFamilyRoute } from "@/app/api/families/route";
import { PATCH as updateFamilyRoute } from "@/app/api/families/[familyId]/route";
import { GET as familyAuditRoute } from "@/app/api/families/[familyId]/audit/route";
import { GET as adminAuditRoute } from "@/app/api/admin/audit/route";
import { POST as adminCreateUserRoute } from "@/app/api/admin/users/route";
import { POST as adminIssueInvitationRoute } from "@/app/api/admin/users/[userId]/invitations/route";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { resetAuthCacheForTests } from "@/server/auth/config";
import { handleAuthRequest } from "@/server/auth/handler";
import { getPrisma } from "@/server/db/prisma";
import { applyTestCsrfHeaders } from "@/server/http/csrf-test-headers";
import { resetServerEnvCacheForTests } from "@/server/env";
import { cleanupExpiredIdempotencyRecords } from "@/server/idempotency/execute-idempotent-mutation";
import {
  computeIdempotencyRequestHash,
  hashIdempotencyKey,
} from "@/server/idempotency/idempotency-hash";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const TEST_SECRET = "integration-test-secret-0123456789-abcdef";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `it7${RUN_ID}`;
const TEST_PASSPHRASE = "IdempotencyTest2026!";

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.103.${((ipCounter - 1) % 200) + 1}`;
}

let keySeq = 0;
function nextKey(): string {
  keySeq += 1;
  return `idem-it7-${RUN_ID}-${String(keySeq).padStart(20, "0")}`;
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
  idempotencyKey?: string | null;
};

function buildRequest(
  method: "GET" | "PATCH" | "POST" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Request {
  const headers = new Headers();
  if (body !== undefined) headers.set("content-type", "application/json");
  if (options.origin !== null) headers.set("origin", options.origin ?? BASE);
  if (options.cookie) headers.set("cookie", options.cookie);
  headers.set("x-forwarded-for", options.ip ?? nextIp());
  applyTestCsrfHeaders(headers, method);
  if (options.idempotencyKey) headers.set("idempotency-key", options.idempotencyKey);
  return new Request(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function readEnvelope<T = Record<string, unknown>>(response: Response): Promise<Envelope<T>> {
  return (await response.json()) as Envelope<T>;
}

describe.runIf(runDbTests)("audit, idempotency, envelope, and redaction (integration)", () => {
  let prisma: PrismaClient;
  let userSeq = 0;
  let saId = "";
  let saUsername = "";
  let saCookie = "";
  let hashedTestPassphrase = "";

  function uniqueUsername(role: string): string {
    userSeq += 1;
    return `${PREFIX}_${role}_${userSeq}`;
  }

  async function createCredentialUser(username: string): Promise<string> {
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
      data: {
        userId,
        accountId: userId,
        providerId: "credential",
        password: hashedTestPassphrase,
      },
    });
    return userId;
  }

  async function signIn(username: string, password: string = TEST_PASSPHRASE): Promise<string> {
    const response = await handleAuthRequest(
      buildRequest("POST", "/api/auth/sign-in/username", {
        username,
        password,
        rememberMe: false,
      }),
    );
    expect(response.status).toBe(200);
    const cookie = response.headers.getSetCookie().find((item) => item.startsWith("or_session="));
    if (!cookie) throw new Error("Expected or_session cookie");
    return cookie.split(";")[0] ?? "";
  }

  async function createFamilyViaApi(cookie: string, name: string) {
    const response = await createFamilyRoute(
      buildRequest("POST", "/api/families", { name }, { cookie, idempotencyKey: nextKey() }),
    );
    expect(response.status).toBe(201);
    const envelope = await readEnvelope<{ familyId: string; name: string }>(response);
    if (!envelope.data) throw new Error("Missing family");
    return { envelope, familyId: envelope.data.familyId };
  }

  async function cleanupTestData(): Promise<void> {
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.103." } } });
    const users = await prisma.user.findMany({
      where: { username: { startsWith: "it7" } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);
    if (userIds.length > 0) {
      await prisma.creationGrant.deleteMany({
        where: {
          OR: [{ issuedByUserId: { in: userIds } }, { issuedToUserId: { in: userIds } }],
        },
      });
      await prisma.idempotencyRecord.deleteMany({
        where: { actorScope: { in: userIds.map((id) => `user:${id}`) } },
      });
    }
    await prisma.family.deleteMany({ where: { name: { startsWith: "it7" } } });
    await prisma.user.deleteMany({ where: { username: { startsWith: "it7" } } });
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.103." } } });
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = BASE;
    process.env.BETTER_AUTH_SECRET = TEST_SECRET;
    resetServerEnvCacheForTests();
    resetAuthCacheForTests();
    prisma = getPrisma();
    await cleanupTestData();
    hashedTestPassphrase = await hashPassword(TEST_PASSPHRASE);

    saUsername = uniqueUsername("sa");
    saId = await createCredentialUser(saUsername);
    await prisma.user.update({
      where: { id: saId },
      data: { platformRole: "platform_super_admin" },
    });
    saCookie = await signIn(saUsername);
  }, 300_000);

  afterAll(async () => {
    await cleanupTestData();
    resetAuthCacheForTests();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 300_000);

  it("enforces K2 idempotency replay, reuse, validation release, in-flight lease, and redacts invite secrets", async () => {
    const username1 = uniqueUsername("idemuser");
    const key1 = nextKey();
    const first = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: username1 },
        {
          cookie: saCookie,
          idempotencyKey: key1,
        },
      ),
    );
    expect(first.status).toBe(201);
    const firstEnvelope = await readEnvelope<{
      userId: string;
      username: string;
      status: string;
      accountRevision: number;
    }>(first);
    if (!firstEnvelope.data) throw new Error("Missing created user");
    const createdUserId = firstEnvelope.data.userId;
    expect(await prisma.user.count({ where: { username: username1 } })).toBe(1);
    expect(
      await prisma.auditEvent.count({
        where: { action: "user_create", targetId: createdUserId },
      }),
    ).toBe(1);

    const replay = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: username1 },
        {
          cookie: saCookie,
          idempotencyKey: key1,
        },
      ),
    );
    expect(replay.status).toBe(201);
    const replayEnvelope = await readEnvelope<{ userId: string }>(replay);
    expect(replayEnvelope.data?.userId).toBe(createdUserId);
    expect(await prisma.user.count({ where: { username: username1 } })).toBe(1);
    expect(
      await prisma.auditEvent.count({
        where: { action: "user_create", targetId: createdUserId },
      }),
    ).toBe(1);

    const username2 = uniqueUsername("reused");
    const reused = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: username2 },
        {
          cookie: saCookie,
          idempotencyKey: key1,
        },
      ),
    );
    expect(reused.status).toBe(409);
    expect((await readEnvelope(reused)).error?.code).toBe("IDEMPOTENCY_KEY_REUSED");
    expect(await prisma.user.count({ where: { username: username2 } })).toBe(0);

    const missingKey = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: uniqueUsername("nokey") },
        {
          cookie: saCookie,
          idempotencyKey: null,
        },
      ),
    );
    expect(missingKey.status).toBe(400);
    expect((await readEnvelope(missingKey)).error?.code).toBe("IDEMPOTENCY_KEY_REQUIRED");

    const invalidKey = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: uniqueUsername("badkey") },
        {
          cookie: saCookie,
          idempotencyKey: "short",
        },
      ),
    );
    expect(invalidKey.status).toBe(400);
    expect((await readEnvelope(invalidKey)).error?.code).toBe("INVALID_IDEMPOTENCY_KEY");

    const releaseKey = nextKey();
    const validationFailure = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: "ab" },
        {
          cookie: saCookie,
          idempotencyKey: releaseKey,
        },
      ),
    );
    expect(validationFailure.status).toBe(422);
    expect(
      await prisma.idempotencyRecord.count({
        where: {
          actorScope: `user:${saId}`,
          action: IDEMPOTENCY_ACTIONS.createPendingUser,
          keyHash: hashIdempotencyKey(releaseKey),
        },
      }),
    ).toBe(0);
    const validAfterRelease = uniqueUsername("released");
    const afterRelease = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: validAfterRelease },
        {
          cookie: saCookie,
          idempotencyKey: releaseKey,
        },
      ),
    );
    expect(afterRelease.status).toBe(201);

    const inflightKey = nextKey();
    const inflightUsername = uniqueUsername("inflight");
    const inflightAction = IDEMPOTENCY_ACTIONS.createPendingUser;
    const inflightHash = computeIdempotencyRequestHash({
      action: inflightAction,
      payload: { username: inflightUsername },
    });
    const seeded = await prisma.idempotencyRecord.create({
      data: {
        actorScope: `user:${saId}`,
        action: inflightAction,
        keyHash: hashIdempotencyKey(inflightKey),
        requestHash: inflightHash,
        state: "processing",
        leaseUntil: new Date(Date.now() + 30_000),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    const inProgress = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: inflightUsername },
        {
          cookie: saCookie,
          idempotencyKey: inflightKey,
        },
      ),
    );
    expect(inProgress.status).toBe(409);
    const inProgressEnvelope = await readEnvelope(inProgress);
    expect(inProgressEnvelope.error?.code).toBe("IDEMPOTENCY_IN_PROGRESS");
    expect(inProgressEnvelope.error?.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    expect(inProgress.headers.get("retry-after")).toMatch(/^\d+$/);
    expect(await prisma.user.count({ where: { username: inflightUsername } })).toBe(0);

    await prisma.idempotencyRecord.update({
      where: { id: seeded.id },
      data: { leaseUntil: new Date(Date.now() - 1000) },
    });
    const takeover = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: inflightUsername },
        {
          cookie: saCookie,
          idempotencyKey: inflightKey,
        },
      ),
    );
    expect(takeover.status).toBe(201);
    expect(await prisma.user.count({ where: { username: inflightUsername } })).toBe(1);

    const inviteFamily = await prisma.family.create({
      data: { name: `${PREFIX} Invite Secret` },
    });
    const inviteTargetName = uniqueUsername("invitetarget");
    const inviteTargetId = await createCredentialUser(inviteTargetName);
    const inviteKey = nextKey();
    const issueResponse = await adminIssueInvitationRoute(
      buildRequest(
        "POST",
        `/api/admin/users/${inviteTargetId}/invitations`,
        { familyId: inviteFamily.id, roles: ["family_viewer"] },
        { cookie: saCookie, idempotencyKey: inviteKey },
      ),
      { params: Promise.resolve({ userId: inviteTargetId }) },
    );
    expect(issueResponse.status).toBe(201);
    const issueEnvelope = await readEnvelope<{
      invitationId: string;
      expiresAt: string;
      linkToken: string;
      activationCode: string;
    }>(issueResponse);
    if (!issueEnvelope.data) throw new Error("Missing issued invite");
    expect(issueEnvelope.data.linkToken).toBeTruthy();
    expect(issueEnvelope.data.activationCode).toBeTruthy();
    expect(await prisma.invitation.count({ where: { targetUserId: inviteTargetId } })).toBe(1);

    const issueReplay = await adminIssueInvitationRoute(
      buildRequest(
        "POST",
        `/api/admin/users/${inviteTargetId}/invitations`,
        { familyId: inviteFamily.id, roles: ["family_viewer"] },
        { cookie: saCookie, idempotencyKey: inviteKey },
      ),
      { params: Promise.resolve({ userId: inviteTargetId }) },
    );
    expect(issueReplay.status).toBe(201);
    const issueReplayEnvelope = await readEnvelope<Record<string, unknown>>(issueReplay);
    expect(issueReplayEnvelope.data).toEqual({
      invitationId: issueEnvelope.data.invitationId,
      expiresAt: issueEnvelope.data.expiresAt,
    });
    expect(issueReplayEnvelope.data).not.toHaveProperty("linkToken");
    expect(issueReplayEnvelope.data).not.toHaveProperty("activationCode");
    expect(await prisma.invitation.count({ where: { targetUserId: inviteTargetId } })).toBe(1);
    expect(
      await prisma.auditEvent.count({
        where: { action: "invite_create", targetId: issueEnvelope.data.invitationId },
      }),
    ).toBe(1);
  }, 300_000);

  it("scopes keys per actor, replaces expired records, cleans up and rechecks replay authority", async () => {
    const userAName = uniqueUsername("scopea");
    const userBName = uniqueUsername("scopeb");
    await createCredentialUser(userAName);
    await createCredentialUser(userBName);
    const cookieA = await signIn(userAName);
    const cookieB = await signIn(userBName);

    const sharedKey = nextKey();
    const sameFamilyName = `${PREFIX} Shared Name`;
    const responseA = await createFamilyRoute(
      buildRequest(
        "POST",
        "/api/families",
        { name: sameFamilyName },
        {
          cookie: cookieA,
          idempotencyKey: sharedKey,
        },
      ),
    );
    const responseB = await createFamilyRoute(
      buildRequest(
        "POST",
        "/api/families",
        { name: sameFamilyName },
        {
          cookie: cookieB,
          idempotencyKey: sharedKey,
        },
      ),
    );
    expect(responseA.status).toBe(201);
    expect(responseB.status).toBe(201);
    expect(await prisma.family.count({ where: { name: sameFamilyName } })).toBe(2);

    const missingFamilyKey = await createFamilyRoute(
      buildRequest("POST", "/api/families", { name: `${PREFIX} Missing Key` }, { cookie: cookieA }),
    );
    expect(missingFamilyKey.status).toBe(400);
    expect((await readEnvelope(missingFamilyKey)).error?.code).toBe("IDEMPOTENCY_KEY_REQUIRED");

    const userCName = uniqueUsername("scopec");
    await createCredentialUser(userCName);
    const cookieC = await signIn(userCName);
    const userC = await prisma.user.findUniqueOrThrow({ where: { username: userCName } });
    const expiredKey = nextKey();
    const expiredPayload = { name: `${PREFIX} After Expiry` };
    const stale = await prisma.idempotencyRecord.create({
      data: {
        actorScope: `user:${userC.id}`,
        action: IDEMPOTENCY_ACTIONS.createFamily,
        keyHash: hashIdempotencyKey(expiredKey),
        requestHash: computeIdempotencyRequestHash({
          action: IDEMPOTENCY_ACTIONS.createFamily,
          payload: expiredPayload,
        }),
        state: "completed",
        resultStatus: 201,
        resultJson: { familyId: randomUUID() },
        expiresAt: new Date(Date.now() - 1000),
      },
    });
    const afterExpiry = await createFamilyRoute(
      buildRequest("POST", "/api/families", expiredPayload, {
        cookie: cookieC,
        idempotencyKey: expiredKey,
      }),
    );
    expect(afterExpiry.status).toBe(201);
    const afterExpiryEnvelope = await readEnvelope<{ familyId: string }>(afterExpiry);
    expect(afterExpiryEnvelope.data?.familyId).toBeTruthy();
    expect(afterExpiryEnvelope.data?.familyId).not.toBe(
      (stale.resultJson as { familyId?: string } | null)?.familyId,
    );
    const renewed = await prisma.idempotencyRecord.findFirstOrThrow({
      where: {
        actorScope: `user:${userC.id}`,
        action: IDEMPOTENCY_ACTIONS.createFamily,
        keyHash: hashIdempotencyKey(expiredKey),
      },
    });
    expect(renewed.state).toBe("completed");
    expect(renewed.expiresAt.getTime()).toBeGreaterThan(Date.now());

    const userB = await prisma.user.findUniqueOrThrow({ where: { username: userBName } });
    await prisma.idempotencyRecord.create({
      data: {
        actorScope: `user:${userB.id}`,
        action: "cleanup.test",
        keyHash: hashIdempotencyKey("expired-cleanup-key-placeholder"),
        requestHash: "r1",
        state: "completed",
        expiresAt: new Date(Date.now() - 60_000),
      },
    });
    const activeCleanup = await prisma.idempotencyRecord.create({
      data: {
        actorScope: `user:${userB.id}`,
        action: "cleanup.test",
        keyHash: hashIdempotencyKey("active-cleanup-key-placeholder"),
        requestHash: "r2",
        state: "completed",
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    expect(await cleanupExpiredIdempotencyRecords(prisma)).toBeGreaterThanOrEqual(1);
    expect(await prisma.idempotencyRecord.count({ where: { id: activeCleanup.id } })).toBe(1);
    expect(
      await prisma.idempotencyRecord.count({
        where: { action: "cleanup.test", expiresAt: { lte: new Date() } },
      }),
    ).toBe(0);

    const tempSaName = uniqueUsername("tempsa");
    const tempSaId = await createCredentialUser(tempSaName);
    await prisma.user.update({
      where: { id: tempSaId },
      data: { platformRole: "platform_super_admin" },
    });
    const tempSaCookie = await signIn(tempSaName);
    const authorityKey = nextKey();
    const authorityUsername = uniqueUsername("authority");
    const authorizedCreate = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: authorityUsername },
        {
          cookie: tempSaCookie,
          idempotencyKey: authorityKey,
        },
      ),
    );
    expect(authorizedCreate.status).toBe(201);
    await prisma.user.update({ where: { id: tempSaId }, data: { platformRole: null } });
    const replayAfterRevoke = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: authorityUsername },
        {
          cookie: tempSaCookie,
          idempotencyKey: authorityKey,
        },
      ),
    );
    expect(replayAfterRevoke.status).toBe(403);
    const replayAfterRevokeEnvelope = await readEnvelope(replayAfterRevoke);
    expect(replayAfterRevokeEnvelope.error?.code).toBe("ACTION_FORBIDDEN");
    expect(replayAfterRevokeEnvelope.data).toBeUndefined();
    expect(await prisma.user.count({ where: { username: authorityUsername } })).toBe(1);
  }, 300_000);

  it("serves scoped redacted audit logs with filters/cursor and normalizes auth errors", async () => {
    const ownerUsername = uniqueUsername("auditowner");
    const ownerId = await createCredentialUser(ownerUsername);
    const ownerCookie = await signIn(ownerUsername);
    const familyName = `${PREFIX} Audit Home`;
    const { envelope: createdEnvelope, familyId } = await createFamilyViaApi(
      ownerCookie,
      familyName,
    );
    expect(createdEnvelope.requestId).toBeTruthy();

    const renamed = `${familyName} Renamed`;
    const updateResponse = await updateFamilyRoute(
      buildRequest(
        "PATCH",
        `/api/families/${familyId}`,
        { name: renamed, expectedRevision: 1 },
        { cookie: ownerCookie, idempotencyKey: nextKey() },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(updateResponse.status).toBe(200);

    const viewerUsername = uniqueUsername("auditviewer");
    const viewerId = await createCredentialUser(viewerUsername);
    await prisma.membership.create({
      data: { familyId, userId: viewerId, roles: ["family_viewer"] },
    });
    const viewerCookie = await signIn(viewerUsername);
    const outsiderUsername = uniqueUsername("auditoutsider");
    await createCredentialUser(outsiderUsername);
    const outsiderCookie = await signIn(outsiderUsername);

    await prisma.auditEvent.create({
      data: {
        id: randomUUID(),
        action: "sensitive_test",
        actorUserId: ownerId,
        actorRoleSummary: "family_owner",
        familyId,
        targetType: "family",
        targetId: familyId,
        outcome: "success",
        reason: "redaction",
        requestId: randomUUID(),
        changeSummary: {
          passphrase: "secret-passphrase",
          linkToken: "secret-link-token",
          tokenHash: "secret-token-hash",
          nested: {
            activationCode: "123456",
            roles: ["family_editor"],
            authorizationRevisionAfter: 5,
          },
          safe: "ok",
        },
      },
    });
    await writeAuditEvent(prisma, {
      action: "write_redaction_test",
      actorUserId: ownerId,
      actorRoleSummary: "family_owner",
      familyId,
      targetType: "family",
      targetId: familyId,
      outcome: "success",
      requestId: randomUUID(),
      changeSummary: {
        password: "drop-password",
        newPassphrase: "drop-passphrase",
        cookie: "drop-cookie",
        safeNumber: 2,
        nested: { token: "drop-token", keep: true },
      },
    });
    const written = await prisma.auditEvent.findFirstOrThrow({
      where: { action: "write_redaction_test", familyId },
    });
    expect(written.changeSummary).toEqual({ safeNumber: 2, nested: { keep: true } });

    const page1 = await familyAuditRoute(
      buildRequest("GET", `/api/families/${familyId}/audit?limit=1`, undefined, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(page1.status).toBe(200);
    expect(page1.headers.get("cache-control")).toBe("no-store");
    const page1Envelope = await readEnvelope<{
      events: Array<{ auditEventId: string; action: string; changeSummary: unknown }>;
      pageInfo: { nextCursor: string | null; hasMore: boolean };
    }>(page1);
    expect(page1Envelope.data?.events).toHaveLength(1);
    expect(page1Envelope.data?.pageInfo.hasMore).toBe(true);
    const cursor = page1Envelope.data?.pageInfo.nextCursor;
    expect(cursor).toBeTruthy();

    const page2 = await familyAuditRoute(
      buildRequest(
        "GET",
        `/api/families/${familyId}/audit?limit=10&cursor=${encodeURIComponent(cursor ?? "")}`,
        undefined,
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(page2.status).toBe(200);
    const page2Envelope = await readEnvelope<{
      events: Array<{ auditEventId: string; action: string }>;
    }>(page2);
    const seenIds = new Set([
      ...(page1Envelope.data?.events.map((event) => event.auditEventId) ?? []),
      ...(page2Envelope.data?.events.map((event) => event.auditEventId) ?? []),
    ]);
    expect(seenIds.size).toBe(
      (page1Envelope.data?.events.length ?? 0) + (page2Envelope.data?.events.length ?? 0),
    );
    const actions = [
      ...(page1Envelope.data?.events ?? []),
      ...(page2Envelope.data?.events ?? []),
    ].map((event) => event.action);
    expect(actions).toEqual(
      expect.arrayContaining(["family_create", "family_settings_change", "sensitive_test"]),
    );
    const sensitive = (
      await prisma.auditEvent.findFirstOrThrow({ where: { familyId, action: "sensitive_test" } })
    ).id;
    const allResponse = await familyAuditRoute(
      buildRequest("GET", `/api/families/${familyId}/audit?limit=100`, undefined, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId }) },
    );
    const allEnvelope = await readEnvelope<{
      events: Array<{
        auditEventId: string;
        action: string;
        changeSummary: unknown;
      }>;
    }>(allResponse);
    const sensitiveEvent = allEnvelope.data?.events.find(
      (event) => event.auditEventId === sensitive,
    );
    expect(sensitiveEvent?.changeSummary).toEqual({
      nested: { roles: ["family_editor"], authorizationRevisionAfter: 5 },
      safe: "ok",
    });
    expect(JSON.stringify(allEnvelope)).not.toContain("secret-passphrase");
    expect(JSON.stringify(allEnvelope)).not.toContain("secret-link-token");
    expect(JSON.stringify(allEnvelope)).not.toContain("secret-token-hash");
    expect(JSON.stringify(sensitiveEvent?.changeSummary)).not.toContain("activationCode");

    const filtered = await familyAuditRoute(
      buildRequest(
        "GET",
        `/api/families/${familyId}/audit?action=family_settings_change`,
        undefined,
        {
          cookie: ownerCookie,
        },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(filtered.status).toBe(200);
    const filteredEnvelope = await readEnvelope<{ events: Array<{ action: string }> }>(filtered);
    expect(filteredEnvelope.data?.events.length).toBeGreaterThanOrEqual(1);
    expect(
      filteredEnvelope.data?.events.every((event) => event.action === "family_settings_change"),
    ).toBe(true);

    const invalidCursor = await familyAuditRoute(
      buildRequest("GET", `/api/families/${familyId}/audit?cursor=bad`, undefined, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(invalidCursor.status).toBe(400);
    expect((await readEnvelope(invalidCursor)).error?.code).toBe("INVALID_CURSOR");

    const invalidRange = await familyAuditRoute(
      buildRequest(
        "GET",
        `/api/families/${familyId}/audit?from=2026-12-24T00:00:00Z&to=2026-12-20T00:00:00Z`,
        undefined,
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(invalidRange.status).toBe(422);
    const invalidRangeEnvelope = await readEnvelope(invalidRange);
    expect(invalidRangeEnvelope.error?.code).toBe("VALIDATION_FAILED");
    expect(invalidRangeEnvelope.error?.fieldErrors?.some((item) => item.field === "to")).toBe(true);

    const unknownQuery = await familyAuditRoute(
      buildRequest("GET", `/api/families/${familyId}/audit?unknown=1`, undefined, {
        cookie: ownerCookie,
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(unknownQuery.status).toBe(422);
    expect(
      (await readEnvelope(unknownQuery)).error?.fieldErrors?.some(
        (item) => item.field === "unknown",
      ),
    ).toBe(true);

    const viewerAudit = await familyAuditRoute(
      buildRequest("GET", `/api/families/${familyId}/audit`, undefined, {
        cookie: viewerCookie,
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(viewerAudit.status).toBe(403);
    const outsiderAudit = await familyAuditRoute(
      buildRequest("GET", `/api/families/${familyId}/audit`, undefined, {
        cookie: outsiderCookie,
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(outsiderAudit.status).toBe(404);

    const adminAudit = await adminAuditRoute(
      buildRequest("GET", `/api/admin/audit?familyId=${familyId}&limit=100`, undefined, {
        cookie: saCookie,
      }),
    );
    expect(adminAudit.status).toBe(200);
    const adminAuditEnvelope = await readEnvelope<{
      events: Array<{ auditEventId: string; changeSummary: unknown }>;
    }>(adminAudit);
    expect(adminAuditEnvelope.data?.events.length).toBeGreaterThanOrEqual(3);
    expect(adminAuditEnvelope.data?.events.some((event) => event.auditEventId === sensitive)).toBe(
      true,
    );
    expect(JSON.stringify(adminAuditEnvelope)).not.toContain("secret-passphrase");
    const adminViewerAudit = await adminAuditRoute(
      buildRequest("GET", "/api/admin/audit", undefined, { cookie: ownerCookie }),
    );
    expect(adminViewerAudit.status).toBe(403);

    const wrongPassphrase = "WrongEnvelopeTest2026!";
    const badLogin = await handleAuthRequest(
      buildRequest("POST", "/api/auth/sign-in/username", {
        username: ownerUsername,
        password: wrongPassphrase,
      }),
    );
    expect(badLogin.status).toBe(401);
    const badLoginEnvelope = await readEnvelope(badLogin);
    expect(badLoginEnvelope.ok).toBe(false);
    expect(badLoginEnvelope.error).toMatchObject({ code: "INVALID_CREDENTIALS" });
    expect(typeof badLoginEnvelope.requestId).toBe("string");
    expect(JSON.stringify(badLoginEnvelope)).not.toContain(wrongPassphrase);
  }, 300_000);
});
