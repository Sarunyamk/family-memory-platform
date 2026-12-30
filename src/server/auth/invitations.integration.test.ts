import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { POST as adminCreateUserRoute } from "@/app/api/admin/users/route";
import { POST as adminIssueRoute } from "@/app/api/admin/users/[userId]/invitations/route";
import { POST as adminRevokeRoute } from "@/app/api/admin/invitations/[id]/revoke/route";
import { POST as adminReissueRoute } from "@/app/api/admin/invitations/[id]/reissue/route";
import { POST as inspectRoute } from "@/app/api/auth/invitations/inspect/route";
import { POST as redeemRoute } from "@/app/api/auth/invitations/redeem/route";
import { POST as familyIssueRoute } from "@/app/api/families/[familyId]/invitations/route";
import { POST as familyRevokeRoute } from "@/app/api/families/[familyId]/invitations/[id]/revoke/route";
import { POST as familyReissueRoute } from "@/app/api/families/[familyId]/invitations/[id]/reissue/route";
import { AUTH_SESSION_POLICY } from "@/domain/constants/auth";
import { resetAuthCacheForTests, getAuth } from "@/server/auth/config";
import { handleAuthRequest } from "@/server/auth/handler";
import { INVITE_PUBLIC_RATE_LIMIT_KEY_PREFIX } from "@/server/auth/invite-public-rate-limit";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import { applyTestCsrfHeaders } from "@/server/http/csrf-test-headers";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const TEST_SECRET = "integration-test-secret-0123456789-abcdef";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `inv${RUN_ID}`;
const TEST_PASSPHRASE = "InviteFlowTest2026!";
const HOUR_MS = 60 * 60 * 1000;

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.100.${((ipCounter - 1) % 200) + 1}`;
}

type Envelope<T = Record<string, unknown>> = {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    fieldErrors?: Array<{ field: string; code: string }>;
    retryable?: boolean;
    retryAfterSeconds?: number;
  };
  requestId: string;
};

type RequestOptions = {
  cookie?: string;
  ip?: string;
  origin?: string | null;
  contentType?: string | null;
  rawBody?: string;
  idempotencyKey?: string | null;
};

let keyCounter = 0;
function nextIdempotencyKey(): string {
  keyCounter += 1;
  return `idem-${RUN_ID}-${String(keyCounter).padStart(24, "0")}`;
}

function buildRequest(
  method: "GET" | "POST",
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Request {
  const headers = new Headers();
  if (body !== undefined || options.rawBody !== undefined) {
    const contentType =
      options.contentType === undefined ? "application/json" : options.contentType;
    if (contentType !== null) headers.set("content-type", contentType);
  }
  if (options.origin !== null) headers.set("origin", options.origin ?? BASE);
  if (options.cookie) headers.set("cookie", options.cookie);
  headers.set("x-forwarded-for", options.ip ?? nextIp());
  applyTestCsrfHeaders(headers, method);
  if (method !== "GET" && options.idempotencyKey !== null) {
    headers.set("idempotency-key", options.idempotencyKey ?? nextIdempotencyKey());
  }
  return new Request(`${BASE}${path}`, {
    method,
    headers,
    body: options.rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
}

async function readEnvelope<T = Record<string, unknown>>(response: Response): Promise<Envelope<T>> {
  return (await response.json()) as Envelope<T>;
}

type IssuedData = {
  invitationId: string;
  expiresAt: string;
  linkToken: string;
  activationCode: string;
};

type InspectData = {
  invitationId: string;
  familyName: string;
  memberNickname: string | null;
  roleLabelsToGrant: string[];
  accountMode: "new" | "existing";
};

type RedeemData = {
  invitationId: string;
  familyId: string;
  familyName: string;
  userId: string;
  status: "accepted" | "declined";
  accountMode: "new" | "existing";
  roles?: string[];
  familyAuthorizationRevision?: number;
};

describe.runIf(runDbTests)("invitation flow (integration)", () => {
  let prisma: PrismaClient;
  let userSeq = 0;

  function uname(role: string): string {
    userSeq += 1;
    return `${PREFIX}_${role}_${userSeq}`;
  }

  async function createCredentialUser(
    username: string,
    passphrase: string = TEST_PASSPHRASE,
  ): Promise<string> {
    const created = await getAuth().api.signUpEmail({
      body: {
        name: username,
        email: `${username}@local.invalid`,
        username,
        password: passphrase,
      },
    });
    await prisma.session.deleteMany({ where: { userId: created.user.id } });
    return created.user.id;
  }

  async function signIn(username: string, password: string): Promise<string> {
    const response = await handleAuthRequest(
      buildRequest("POST", "/api/auth/sign-in/username", {
        username,
        password,
        rememberMe: false,
      }),
    );
    expect(response.status).toBe(200);
    const cookies = response.headers.getSetCookie();
    const sessionCookie = cookies.find((cookie) => cookie.startsWith("or_session="));
    if (!sessionCookie) throw new Error("Expected or_session cookie");
    return sessionCookie.split(";")[0] ?? "";
  }

  async function auditForRequest(requestId: string) {
    return prisma.auditEvent.findMany({
      where: { requestId },
      orderBy: { occurredAt: "asc" },
    });
  }

  async function createPendingUserViaAdmin(username: string) {
    const response = await adminCreateUserRoute(
      buildRequest("POST", "/api/admin/users", { username }, { cookie: saCookie }),
    );
    expect(response.status).toBe(201);
    const envelope = await readEnvelope<{
      userId: string;
      username: string;
      status: string;
      accountRevision: number;
    }>(response);
    expect(envelope.ok).toBe(true);
    if (!envelope.data) throw new Error("Missing created user");
    return { data: envelope.data, requestId: envelope.requestId };
  }

  async function issueAdminInvite(
    targetUserId: string,
    roles: Array<"family_editor" | "family_viewer">,
    options: { familyId?: string; memberId?: string } = {},
  ) {
    const response = await adminIssueRoute(
      buildRequest(
        "POST",
        `/api/admin/users/${targetUserId}/invitations`,
        {
          familyId: options.familyId ?? familyId,
          roles,
          ...(options.memberId ? { memberId: options.memberId } : {}),
        },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ userId: targetUserId }) },
    );
    return response;
  }

  async function createInviteForNewPendingUser(
    roles: Array<"family_editor" | "family_viewer"> = ["family_editor"],
    options: { memberId?: string } = {},
  ) {
    const username = uname("pending");
    const { data: created } = await createPendingUserViaAdmin(username);
    const response = await issueAdminInvite(created.userId, roles, options);
    expect(response.status).toBe(201);
    const envelope = await readEnvelope<IssuedData>(response);
    if (!envelope.data) throw new Error("Missing issued invitation");
    return {
      username,
      userId: created.userId,
      issued: envelope.data,
      requestId: envelope.requestId,
    };
  }

  let familyId = "";
  let familyName = "";
  let saUserId = "";
  let saUsername = "";
  let ownerUsername = "";
  let editorUsername = "";
  let saCookie = "";
  let ownerCookie = "";
  let editorCookie = "";

  async function cleanupTestData(): Promise<void> {
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.100." } } });
    await prisma.family.deleteMany({ where: { name: { startsWith: PREFIX } } });
    await prisma.user.deleteMany({ where: { username: { startsWith: `${PREFIX}_` } } });
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.100." } } });
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = BASE;
    process.env.BETTER_AUTH_SECRET = TEST_SECRET;
    resetServerEnvCacheForTests();
    resetAuthCacheForTests();
    prisma = getPrisma();
    await cleanupTestData();

    familyName = `${PREFIX} Main Family`;
    const family = await prisma.family.create({ data: { name: familyName } });
    familyId = family.id;

    saUsername = uname("sa");
    saUserId = await createCredentialUser(saUsername);
    await prisma.user.update({
      where: { id: saUserId },
      data: { platformRole: "platform_super_admin" },
    });
    saCookie = await signIn(saUsername, TEST_PASSPHRASE);

    ownerUsername = uname("owner");
    const ownerId = await createCredentialUser(ownerUsername);
    await prisma.membership.create({
      data: { familyId, userId: ownerId, roles: ["family_owner"] },
    });
    ownerCookie = await signIn(ownerUsername, TEST_PASSPHRASE);

    editorUsername = uname("editor");
    const editorId = await createCredentialUser(editorUsername);
    await prisma.membership.create({
      data: { familyId, userId: editorId, roles: ["family_editor"] },
    });
    editorCookie = await signIn(editorUsername, TEST_PASSPHRASE);
  }, 120_000);

  afterAll(async () => {
    await cleanupTestData();
    resetAuthCacheForTests();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 120_000);

  it("SA creates a pending User, issues an invite stored hash-only, and a new User redeems to an active session", async () => {
    const username = uname("newbie");
    const createdResult = await createPendingUserViaAdmin(username);
    expect(createdResult.data).toEqual({
      userId: expect.any(String),
      username,
      status: "active",
      accountRevision: 1,
    });
    expect(await prisma.account.count({ where: { userId: createdResult.data.userId } })).toBe(0);

    const createAudit = await auditForRequest(createdResult.requestId);
    expect(createAudit.map((row) => row.action)).toEqual(["user_create"]);
    expect(createAudit[0]?.actorUserId).toBe(saUserId);
    expect(createAudit[0]?.outcome).toBe("success");
    expect(JSON.stringify(createAudit[0]?.changeSummary)).not.toContain(TEST_PASSPHRASE);

    const member = await prisma.member.create({
      data: {
        familyId,
        nickname: "สมาชิกใหม่ทดสอบ",
        birthYearUnknown: true,
        lifeStatus: "unknown",
      },
    });
    const memberId = member.id;
    const issueResponse = await issueAdminInvite(createdResult.data.userId, ["family_editor"], {
      memberId,
    });
    expect(issueResponse.status).toBe(201);
    const issueEnvelope = await readEnvelope<IssuedData>(issueResponse);
    if (!issueEnvelope.data) throw new Error("Missing issued invitation");
    const issued = issueEnvelope.data;
    expect(issued.linkToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(issued.activationCode).toMatch(/^\d{6}$/);
    expect(new Date(issued.expiresAt).getTime()).toBeGreaterThan(
      Date.now() + 24 * HOUR_MS - 5 * 60 * 1000,
    );
    expect(new Date(issued.expiresAt).getTime()).toBeLessThanOrEqual(Date.now() + 24 * HOUR_MS);

    const stored = await prisma.invitation.findUniqueOrThrow({
      where: { id: issued.invitationId },
    });
    expect(stored.status).toBe("pending");
    expect(stored.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(stored.activationCodeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(stored.tokenHash).not.toBe(issued.linkToken);
    expect(stored.activationCodeHash).not.toBe(issued.activationCode);
    expect(stored.targetUserId).toBe(createdResult.data.userId);
    expect(stored.memberId).toBe(memberId);
    expect(stored.roles).toEqual(["family_editor"]);

    const createInviteAudit = await auditForRequest(issueEnvelope.requestId);
    expect(createInviteAudit.map((row) => row.action)).toEqual(["invite_create"]);
    expect(createInviteAudit[0]?.actorUserId).toBe(saUserId);
    expect(createInviteAudit[0]?.changeSummary).toEqual({
      targetUserId: createdResult.data.userId,
      roles: ["family_editor"],
      memberId,
      expiresAt: issued.expiresAt,
    });
    expect(JSON.stringify(createInviteAudit)).not.toContain(issued.linkToken);

    const inspectResponse = await inspectRoute(
      buildRequest("POST", "/api/auth/invitations/inspect", {
        token: issued.linkToken,
        activationCode: issued.activationCode,
      }),
    );
    expect(inspectResponse.status).toBe(200);
    const inspectEnvelope = await readEnvelope<InspectData>(inspectResponse);
    expect(inspectEnvelope.ok).toBe(true);
    expect(inspectEnvelope.data).toEqual({
      invitationId: issued.invitationId,
      familyName,
      memberNickname: "สมาชิกใหม่ทดสอบ",
      roleLabelsToGrant: ["ผู้แก้ไข"],
      accountMode: "new",
    });
    expect(JSON.stringify(inspectEnvelope.data)).not.toContain(issued.linkToken);
    expect(
      Object.keys(inspectEnvelope.data ?? {}).some((key) => /token|code|hash/i.test(key)),
    ).toBe(false);
    expect(
      (await prisma.invitation.findUniqueOrThrow({ where: { id: issued.invitationId } })).status,
    ).toBe("pending");

    const newPassphrase = "NewMemberPass2026!";
    const redeemResponse = await redeemRoute(
      buildRequest("POST", "/api/auth/invitations/redeem", {
        token: issued.linkToken,
        activationCode: issued.activationCode,
        accept: true,
        newPassphrase,
      }),
    );
    expect(redeemResponse.status).toBe(200);
    const redeemEnvelope = await readEnvelope<RedeemData>(redeemResponse);
    expect(redeemEnvelope.ok).toBe(true);
    expect(redeemEnvelope.data).toMatchObject({
      invitationId: issued.invitationId,
      familyId,
      familyName,
      userId: createdResult.data.userId,
      roles: ["family_editor"],
      status: "accepted",
      accountMode: "new",
    });
    const sessionCookies = redeemResponse.headers.getSetCookie();
    const sessionCookie = sessionCookies.find((cookie) => cookie.startsWith("or_session="));
    expect(sessionCookie).toBeTruthy();
    expect(sessionCookie).toMatch(/HttpOnly/i);
    expect(sessionCookie).toMatch(/SameSite=Lax/i);

    const consumed = await prisma.invitation.findUniqueOrThrow({
      where: { id: issued.invitationId },
    });
    expect(consumed.status).toBe("accepted");
    expect(consumed.consumedAt).not.toBeNull();

    const credential = await prisma.account.findFirstOrThrow({
      where: { userId: createdResult.data.userId, providerId: "credential" },
    });
    expect(credential.password).toBeTruthy();
    expect(credential.password).not.toBe(newPassphrase);
    expect(credential.password?.length).toBeGreaterThan(20);

    const membership = await prisma.membership.findUniqueOrThrow({
      where: { familyId_userId: { familyId, userId: createdResult.data.userId } },
    });
    expect(membership.roles).toEqual(["family_editor"]);

    const session = await prisma.session.findFirstOrThrow({
      where: { userId: createdResult.data.userId },
      orderBy: { createdAt: "desc" },
      include: { policy: true },
    });
    expect(session.policy).not.toBeNull();
    expect(session.policy?.rememberDevice).toBe(false);
    expect(session.policy?.absoluteExpiresAt.getTime()).toBe(
      session.createdAt.getTime() + AUTH_SESSION_POLICY.nonRemembered.absoluteMs,
    );
    expect(session.policy?.idleExpiresAt.getTime()).toBe(
      session.createdAt.getTime() + AUTH_SESSION_POLICY.nonRemembered.idleMs,
    );

    const redeemAudit = await auditForRequest(redeemEnvelope.requestId);
    expect(redeemAudit.map((row) => row.action)).toEqual([
      "profile_access_change",
      "invite_redeem",
    ]);
    expect(JSON.stringify(redeemAudit)).not.toContain(newPassphrase);
    expect(JSON.stringify(redeemAudit)).not.toContain(issued.linkToken);
    const boundMember = await prisma.member.findUniqueOrThrow({ where: { id: memberId } });
    expect(boundMember.ownerUserId).toBe(createdResult.data.userId);
    expect(boundMember.custodianUserId).toBeNull();
    expect(boundMember.custodyRevision).toBe(2);

    const reusedInspect = await inspectRoute(
      buildRequest("POST", "/api/auth/invitations/inspect", {
        token: issued.linkToken,
        activationCode: issued.activationCode,
      }),
    );
    expect(reusedInspect.status).toBe(400);
    const reusedEnvelope = await readEnvelope(reusedInspect);
    expect(reusedEnvelope.error?.code).toBe("INVITE_INVALID");

    const loginCookie = await signIn(username, newPassphrase);
    expect(loginCookie.startsWith("or_session=")).toBe(true);
  }, 120_000);

  it("shares activation-code attempts across inspect/redeem and revokes at 5 failures", async () => {
    const invite = await createInviteForNewPendingUser(["family_viewer"]);
    const wrongCode = invite.issued.activationCode === "000000" ? "000001" : "000000";
    const messages = new Set<string>();

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const response =
        attempt % 2 === 1
          ? await inspectRoute(
              buildRequest("POST", "/api/auth/invitations/inspect", {
                token: invite.issued.linkToken,
                activationCode: wrongCode,
              }),
            )
          : await redeemRoute(
              buildRequest("POST", "/api/auth/invitations/redeem", {
                token: invite.issued.linkToken,
                activationCode: wrongCode,
                accept: false,
              }),
            );
      expect(response.status).toBe(400);
      const envelope = await readEnvelope(response);
      expect(envelope.error?.code).toBe("INVITE_INVALID");
      if (envelope.error?.message) messages.add(envelope.error.message);
      const row = await prisma.invitation.findUniqueOrThrow({
        where: { id: invite.issued.invitationId },
      });
      expect(row.status).toBe("pending");
      expect(row.attempts).toBe(attempt);
    }

    const fifth = await inspectRoute(
      buildRequest("POST", "/api/auth/invitations/inspect", {
        token: invite.issued.linkToken,
        activationCode: wrongCode,
      }),
    );
    expect(fifth.status).toBe(400);
    const fifthEnvelope = await readEnvelope(fifth);
    expect(fifthEnvelope.error?.code).toBe("INVITE_INVALID");
    if (fifthEnvelope.error?.message) messages.add(fifthEnvelope.error.message);
    expect(messages.size).toBe(1);

    const revoked = await prisma.invitation.findUniqueOrThrow({
      where: { id: invite.issued.invitationId },
    });
    expect(revoked.status).toBe("revoked");
    expect(revoked.attempts).toBe(5);
    expect(revoked.revokedAt).not.toBeNull();

    const revokeAudit = await auditForRequest(fifthEnvelope.requestId);
    expect(
      revokeAudit.some(
        (row) => row.action === "invite_revoke" && row.reason === "max_attempts_exceeded",
      ),
    ).toBe(true);

    const afterRevokeInspect = await inspectRoute(
      buildRequest("POST", "/api/auth/invitations/inspect", {
        token: invite.issued.linkToken,
        activationCode: invite.issued.activationCode,
      }),
    );
    expect(afterRevokeInspect.status).toBe(400);
    expect(await prisma.account.count({ where: { userId: invite.userId } })).toBe(0);
    expect(await prisma.membership.count({ where: { familyId, userId: invite.userId } })).toBe(0);
    expect(
      (await prisma.invitation.findUniqueOrThrow({ where: { id: invite.issued.invitationId } }))
        .attempts,
    ).toBe(5);
  }, 120_000);

  it("marks an expired invitation expired and refuses inspect/redeem without granting access", async () => {
    const invite = await createInviteForNewPendingUser(["family_viewer"]);
    await prisma.invitation.update({
      where: { id: invite.issued.invitationId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const inspectResponse = await inspectRoute(
      buildRequest("POST", "/api/auth/invitations/inspect", {
        token: invite.issued.linkToken,
        activationCode: invite.issued.activationCode,
      }),
    );
    expect(inspectResponse.status).toBe(400);
    expect((await readEnvelope(inspectResponse)).error?.code).toBe("INVITE_INVALID");
    const expired = await prisma.invitation.findUniqueOrThrow({
      where: { id: invite.issued.invitationId },
    });
    expect(expired.status).toBe("expired");
    expect(expired.attempts).toBe(0);

    const redeemResponse = await redeemRoute(
      buildRequest("POST", "/api/auth/invitations/redeem", {
        token: invite.issued.linkToken,
        activationCode: invite.issued.activationCode,
        accept: true,
        newPassphrase: "ExpiredInvitePass2026!",
      }),
    );
    expect(redeemResponse.status).toBe(400);
    expect((await readEnvelope(redeemResponse)).error?.code).toBe("INVITE_INVALID");
    expect(await prisma.account.count({ where: { userId: invite.userId } })).toBe(0);
    expect(await prisma.membership.count({ where: { familyId, userId: invite.userId } })).toBe(0);
  }, 120_000);

  it("declines without granting access and allows only one concurrent redemption", async () => {
    const declinedInvite = await createInviteForNewPendingUser(["family_viewer"]);
    const declineResponse = await redeemRoute(
      buildRequest("POST", "/api/auth/invitations/redeem", {
        token: declinedInvite.issued.linkToken,
        activationCode: declinedInvite.issued.activationCode,
        accept: false,
      }),
    );
    expect(declineResponse.status).toBe(200);
    expect(declineResponse.headers.get("set-cookie")).toBeNull();
    const declineEnvelope = await readEnvelope<RedeemData>(declineResponse);
    expect(declineEnvelope.data).toMatchObject({
      invitationId: declinedInvite.issued.invitationId,
      familyId,
      familyName,
      userId: declinedInvite.userId,
      status: "declined",
      accountMode: "new",
    });
    const declinedRow = await prisma.invitation.findUniqueOrThrow({
      where: { id: declinedInvite.issued.invitationId },
    });
    expect(declinedRow.status).toBe("declined");
    expect(declinedRow.consumedAt).not.toBeNull();
    expect(await prisma.account.count({ where: { userId: declinedInvite.userId } })).toBe(0);
    expect(
      await prisma.membership.count({ where: { familyId, userId: declinedInvite.userId } }),
    ).toBe(0);
    const declineAudit = await auditForRequest(declineEnvelope.requestId);
    expect(
      declineAudit.some(
        (row) =>
          row.action === "invite_revoke" &&
          row.reason === "declined_by_recipient" &&
          row.targetId === declinedInvite.issued.invitationId,
      ),
    ).toBe(true);

    const secondInspect = await inspectRoute(
      buildRequest("POST", "/api/auth/invitations/inspect", {
        token: declinedInvite.issued.linkToken,
        activationCode: declinedInvite.issued.activationCode,
      }),
    );
    expect(secondInspect.status).toBe(400);

    const raceInvite = await createInviteForNewPendingUser(["family_editor"]);
    const passphraseA = "RaceDevicePassA2026!";
    const passphraseB = "RaceDevicePassB2026!";
    const [responseA, responseB] = await Promise.all([
      redeemRoute(
        buildRequest("POST", "/api/auth/invitations/redeem", {
          token: raceInvite.issued.linkToken,
          activationCode: raceInvite.issued.activationCode,
          accept: true,
          newPassphrase: passphraseA,
        }),
      ),
      redeemRoute(
        buildRequest("POST", "/api/auth/invitations/redeem", {
          token: raceInvite.issued.linkToken,
          activationCode: raceInvite.issued.activationCode,
          accept: true,
          newPassphrase: passphraseB,
        }),
      ),
    ]);
    const statuses = [responseA.status, responseB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 400]);
    const loser = responseA.status === 400 ? responseA : responseB;
    expect((await readEnvelope(loser)).error?.code).toBe("INVITE_INVALID");
    const winnerPassphrase = responseA.status === 200 ? passphraseA : passphraseB;

    expect(await prisma.account.count({ where: { userId: raceInvite.userId } })).toBe(1);
    expect(await prisma.membership.count({ where: { familyId, userId: raceInvite.userId } })).toBe(
      1,
    );
    expect(
      await prisma.auditEvent.count({
        where: { action: "invite_redeem", targetId: raceInvite.issued.invitationId },
      }),
    ).toBe(1);
    expect((await signIn(raceInvite.username, winnerPassphrase)).startsWith("or_session=")).toBe(
      true,
    );
  }, 120_000);

  it("Owner invites an existing User by exact username; only the target session can accept", async () => {
    const targetUsername = uname("existing");
    const originalPassphrase = "ExistingMemberPass2026!";
    const targetId = await createCredentialUser(targetUsername, originalPassphrase);
    const targetCookie = await signIn(targetUsername, originalPassphrase);

    const missingUsername = `${targetUsername}_missing`;
    const missingResponse = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: missingUsername, roles: ["family_viewer"] },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(missingResponse.status).toBe(404);
    const missingEnvelope = await readEnvelope(missingResponse);
    expect(missingEnvelope.error?.code).toBe("NOT_FOUND_OR_NO_ACCESS");

    await prisma.user.update({ where: { id: targetId }, data: { status: "inactive" } });
    const inactiveResponse = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"] },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    await prisma.user.update({ where: { id: targetId }, data: { status: "active" } });
    expect(inactiveResponse.status).toBe(404);
    const inactiveEnvelope = await readEnvelope(inactiveResponse);
    expect(inactiveEnvelope.error?.code).toBe("NOT_FOUND_OR_NO_ACCESS");
    expect(inactiveEnvelope.error?.message).toBe(missingEnvelope.error?.message);

    const caseMismatchResponse = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername.toUpperCase(), roles: ["family_viewer"] },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(caseMismatchResponse.status).toBe(404);

    const issueResponse = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"] },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(issueResponse.status).toBe(201);
    const issueEnvelope = await readEnvelope<IssuedData>(issueResponse);
    if (!issueEnvelope.data) throw new Error("Missing owner invitation");
    const issued = issueEnvelope.data;

    const stored = await prisma.invitation.findUniqueOrThrow({
      where: { id: issued.invitationId },
    });
    expect(stored.targetUserId).toBe(targetId);
    expect(stored.status).toBe("pending");

    const duplicateResponse = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"] },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(duplicateResponse.status).toBe(409);
    expect((await readEnvelope(duplicateResponse)).error?.code).toBe("STATE_CONFLICT");

    const inspectResponse = await inspectRoute(
      buildRequest("POST", "/api/auth/invitations/inspect", {
        token: issued.linkToken,
        activationCode: issued.activationCode,
      }),
    );
    expect(inspectResponse.status).toBe(200);
    const inspectEnvelope = await readEnvelope<InspectData>(inspectResponse);
    expect(inspectEnvelope.data).toMatchObject({
      invitationId: issued.invitationId,
      familyName,
      accountMode: "existing",
      roleLabelsToGrant: ["ผู้ชม"],
    });

    const noSession = await redeemRoute(
      buildRequest("POST", "/api/auth/invitations/redeem", {
        token: issued.linkToken,
        activationCode: issued.activationCode,
        accept: true,
      }),
    );
    expect(noSession.status).toBe(400);
    expect((await readEnvelope(noSession)).error?.code).toBe("INVITE_INVALID");

    const wrongSession = await redeemRoute(
      buildRequest(
        "POST",
        "/api/auth/invitations/redeem",
        { token: issued.linkToken, activationCode: issued.activationCode, accept: true },
        { cookie: ownerCookie },
      ),
    );
    expect(wrongSession.status).toBe(400);
    expect((await readEnvelope(wrongSession)).error?.code).toBe("INVITE_INVALID");

    const passphraseNotAllowed = await redeemRoute(
      buildRequest(
        "POST",
        "/api/auth/invitations/redeem",
        {
          token: issued.linkToken,
          activationCode: issued.activationCode,
          accept: true,
          newPassphrase: "NewShouldNotApply2026!",
        },
        { cookie: targetCookie },
      ),
    );
    expect(passphraseNotAllowed.status).toBe(422);
    const passphraseEnvelope = await readEnvelope(passphraseNotAllowed);
    expect(passphraseEnvelope.error?.code).toBe("VALIDATION_FAILED");
    expect(passphraseEnvelope.error?.fieldErrors).toEqual([
      { field: "newPassphrase", code: "NOT_ALLOWED" },
    ]);
    expect(
      (await prisma.invitation.findUniqueOrThrow({ where: { id: issued.invitationId } })).status,
    ).toBe("pending");

    const originalCredential = await prisma.account.findFirstOrThrow({
      where: { userId: targetId, providerId: "credential" },
    });
    const acceptResponse = await redeemRoute(
      buildRequest(
        "POST",
        "/api/auth/invitations/redeem",
        { token: issued.linkToken, activationCode: issued.activationCode, accept: true },
        { cookie: targetCookie },
      ),
    );
    expect(acceptResponse.status).toBe(200);
    expect(acceptResponse.headers.get("set-cookie")).toBeNull();
    const acceptEnvelope = await readEnvelope<RedeemData>(acceptResponse);
    expect(acceptEnvelope.data).toMatchObject({
      invitationId: issued.invitationId,
      familyId,
      familyName,
      userId: targetId,
      status: "accepted",
      accountMode: "existing",
      roles: ["family_viewer"],
    });

    const credentialAfter = await prisma.account.findFirstOrThrow({
      where: { userId: targetId, providerId: "credential" },
    });
    expect(credentialAfter.password).toBe(originalCredential.password);
    expect(credentialAfter.id).toBe(originalCredential.id);
    expect(
      (
        await prisma.membership.findUniqueOrThrow({
          where: { familyId_userId: { familyId, userId: targetId } },
        })
      ).roles,
    ).toEqual(["family_viewer"]);

    const acceptAudit = await auditForRequest(acceptEnvelope.requestId);
    expect(acceptAudit.map((row) => row.action)).toEqual(["invite_redeem"]);
    expect(acceptAudit[0]?.actorUserId).toBe(targetId);
    expect(acceptAudit[0]?.actorRoleSummary).toBe("existing_user");
    expect(JSON.stringify(acceptAudit)).not.toContain(issued.linkToken);

    const afterMemberResponse = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"] },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(afterMemberResponse.status).toBe(409);
    expect((await readEnvelope(afterMemberResponse)).error?.code).toBe("STATE_CONFLICT");
  }, 120_000);

  it("enforces invitation management authorization, validation, reissue/revoke, and reauth", async () => {
    const targetUsername = uname("reissue");
    const targetId = await createCredentialUser(targetUsername);

    const unauthResponse = await familyIssueRoute(
      buildRequest("POST", `/api/families/${familyId}/invitations`, {
        username: targetUsername,
        roles: ["family_viewer"],
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(unauthResponse.status).toBe(401);
    expect((await readEnvelope(unauthResponse)).error?.code).toBe("UNAUTHENTICATED");

    const outsiderUsername = uname("outsider");
    await createCredentialUser(outsiderUsername);
    const outsiderCookie = await signIn(outsiderUsername, TEST_PASSPHRASE);
    const outsiderResponse = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"] },
        { cookie: outsiderCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(outsiderResponse.status).toBe(404);
    expect((await readEnvelope(outsiderResponse)).error?.code).toBe("NOT_FOUND_OR_NO_ACCESS");

    const editorResponse = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"] },
        { cookie: editorCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(editorResponse.status).toBe(403);
    expect((await readEnvelope(editorResponse)).error?.code).toBe("ACTION_FORBIDDEN");

    const ownerCreateUser = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: uname("forbidden") },
        { cookie: ownerCookie },
      ),
    );
    expect(ownerCreateUser.status).toBe(403);
    expect((await readEnvelope(ownerCreateUser)).error?.code).toBe("ACTION_FORBIDDEN");

    const ownerRoleEscalation = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_owner"] },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(ownerRoleEscalation.status).toBe(422);
    const escalationEnvelope = await readEnvelope(ownerRoleEscalation);
    expect(escalationEnvelope.error?.code).toBe("VALIDATION_FAILED");
    expect(escalationEnvelope.error?.fieldErrors?.some((f) => f.field.startsWith("roles"))).toBe(
      true,
    );

    const unknownField = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"], extra: "nope" },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(unknownField.status).toBe(422);
    const unknownEnvelope = await readEnvelope(unknownField);
    expect(unknownEnvelope.error?.code).toBe("VALIDATION_FAILED");
    expect(unknownEnvelope.error?.fieldErrors).toEqual([{ field: "extra", code: "UNKNOWN_FIELD" }]);

    const malformed = await familyIssueRoute(
      buildRequest("POST", `/api/families/${familyId}/invitations`, undefined, {
        cookie: ownerCookie,
        rawBody: "{",
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(malformed.status).toBe(400);
    expect((await readEnvelope(malformed)).error?.code).toBe("MALFORMED_REQUEST");

    const wrongMediaType = await familyIssueRoute(
      buildRequest("POST", `/api/families/${familyId}/invitations`, undefined, {
        cookie: ownerCookie,
        rawBody: "{}",
        contentType: "text/plain",
      }),
      { params: Promise.resolve({ familyId }) },
    );
    expect(wrongMediaType.status).toBe(415);
    expect((await readEnvelope(wrongMediaType)).error?.code).toBe("UNSUPPORTED_MEDIA_TYPE");

    const invalidOrigin = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"] },
        { cookie: ownerCookie, origin: "http://evil.example" },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(invalidOrigin.status).toBe(403);
    expect((await readEnvelope(invalidOrigin)).error?.code).toBe("INVALID_ORIGIN");

    const issueResponse = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"] },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(issueResponse.status).toBe(201);
    const issueEnvelope = await readEnvelope<IssuedData>(issueResponse);
    if (!issueEnvelope.data) throw new Error("Missing owner-issued invitation");
    const first = issueEnvelope.data;

    const duplicate = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"] },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(duplicate.status).toBe(409);
    expect((await readEnvelope(duplicate)).error?.code).toBe("STATE_CONFLICT");

    const reissueResponse = await familyReissueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations/${first.invitationId}/reissue`,
        undefined,
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId, id: first.invitationId }) },
    );
    expect(reissueResponse.status).toBe(201);
    const reissueEnvelope = await readEnvelope<IssuedData>(reissueResponse);
    if (!reissueEnvelope.data) throw new Error("Missing reissued invitation");
    const second = reissueEnvelope.data;
    expect(second.invitationId).not.toBe(first.invitationId);
    expect(second.linkToken).not.toBe(first.linkToken);

    const oldRow = await prisma.invitation.findUniqueOrThrow({ where: { id: first.invitationId } });
    expect(oldRow.status).toBe("revoked");
    expect(oldRow.revokedAt).not.toBeNull();
    const newRow = await prisma.invitation.findUniqueOrThrow({
      where: { id: second.invitationId },
    });
    expect(newRow.status).toBe("pending");
    expect(newRow.targetUserId).toBe(targetId);
    expect(newRow.roles).toEqual(["family_viewer"]);
    expect(newRow.createdByUserId).not.toBe(targetId);

    const reissueAudit = await auditForRequest(reissueEnvelope.requestId);
    const reissueActions = reissueAudit.map((row) => row.action).sort();
    expect(reissueActions).toEqual(["invite_create", "invite_revoke"]);
    expect(
      reissueAudit.some(
        (row) =>
          row.action === "invite_revoke" &&
          row.reason === "reissued" &&
          row.targetId === first.invitationId,
      ),
    ).toBe(true);
    expect(
      reissueAudit.some(
        (row) =>
          row.action === "invite_create" &&
          row.targetId === second.invitationId &&
          JSON.stringify(row.changeSummary).includes(first.invitationId),
      ),
    ).toBe(true);

    const oldInspect = await inspectRoute(
      buildRequest("POST", "/api/auth/invitations/inspect", {
        token: first.linkToken,
        activationCode: first.activationCode,
      }),
    );
    expect(oldInspect.status).toBe(400);
    const newInspect = await inspectRoute(
      buildRequest("POST", "/api/auth/invitations/inspect", {
        token: second.linkToken,
        activationCode: second.activationCode,
      }),
    );
    expect(newInspect.status).toBe(200);

    const revokeResponse = await familyRevokeRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations/${second.invitationId}/revoke`,
        undefined,
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId, id: second.invitationId }) },
    );
    expect(revokeResponse.status).toBe(204);
    expect(await revokeResponse.text()).toBe("");
    const revokedRow = await prisma.invitation.findUniqueOrThrow({
      where: { id: second.invitationId },
    });
    expect(revokedRow.status).toBe("revoked");
    expect(revokedRow.revokedAt).not.toBeNull();

    const revokeAgain = await familyRevokeRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations/${second.invitationId}/revoke`,
        undefined,
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId, id: second.invitationId }) },
    );
    expect(revokeAgain.status).toBe(204);
    expect(
      await prisma.auditEvent.count({
        where: {
          action: "invite_revoke",
          targetId: second.invitationId,
          reason: "revoked_by_admin",
        },
      }),
    ).toBe(1);

    const adminReissueResponse = await adminReissueRoute(
      buildRequest("POST", `/api/admin/invitations/${second.invitationId}/reissue`, undefined, {
        cookie: saCookie,
      }),
      { params: Promise.resolve({ id: second.invitationId }) },
    );
    expect(adminReissueResponse.status).toBe(201);
    const adminReissueEnvelope = await readEnvelope<IssuedData>(adminReissueResponse);
    if (!adminReissueEnvelope.data) throw new Error("Missing admin reissue");
    const third = adminReissueEnvelope.data;
    expect(third.invitationId).not.toBe(second.invitationId);

    const adminRevokeResponse = await adminRevokeRoute(
      buildRequest("POST", `/api/admin/invitations/${third.invitationId}/revoke`, undefined, {
        cookie: saCookie,
      }),
      { params: Promise.resolve({ id: third.invitationId }) },
    );
    expect(adminRevokeResponse.status).toBe(204);
    expect(
      (await prisma.invitation.findUniqueOrThrow({ where: { id: third.invitationId } })).status,
    ).toBe("revoked");

    const duplicateUsername = await adminCreateUserRoute(
      buildRequest("POST", "/api/admin/users", { username: saUsername }, { cookie: saCookie }),
    );
    expect(duplicateUsername.status).toBe(409);
    expect((await readEnvelope(duplicateUsername)).error?.code).toBe("USERNAME_TAKEN");

    const invalidUsername = await adminCreateUserRoute(
      buildRequest("POST", "/api/admin/users", { username: "ab" }, { cookie: saCookie }),
    );
    expect(invalidUsername.status).toBe(422);
    const invalidUsernameEnvelope = await readEnvelope(invalidUsername);
    expect(invalidUsernameEnvelope.error?.code).toBe("VALIDATION_FAILED");
    expect(invalidUsernameEnvelope.error?.fieldErrors?.some((f) => f.field === "username")).toBe(
      true,
    );

    const freshSaCookie = await signIn(saUsername, TEST_PASSPHRASE);
    const freshSession = await prisma.session.findFirstOrThrow({
      where: { userId: saUserId },
      orderBy: { createdAt: "desc" },
    });
    await prisma.session.update({
      where: { id: freshSession.id },
      data: { createdAt: new Date(Date.now() - 11 * 60 * 1000) },
    });
    const staleResponse = await adminCreateUserRoute(
      buildRequest(
        "POST",
        "/api/admin/users",
        { username: uname("stale") },
        { cookie: freshSaCookie },
      ),
    );
    expect(staleResponse.status).toBe(403);
    expect((await readEnvelope(staleResponse)).error?.code).toBe("REAUTH_REQUIRED");
    expect(
      await prisma.user.count({ where: { username: { startsWith: `${PREFIX}_stale` } } }),
    ).toBe(0);
  }, 120_000);

  it("requires the target session to decline, rejects reissuing closed invites, and rate-limits public routes", async () => {
    const targetUsername = uname("decliner");
    const targetId = await createCredentialUser(targetUsername);
    const targetCookie = await signIn(targetUsername, TEST_PASSPHRASE);

    const issueResponse = await familyIssueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations`,
        { username: targetUsername, roles: ["family_viewer"] },
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId }) },
    );
    expect(issueResponse.status).toBe(201);
    const issueEnvelope = await readEnvelope<IssuedData>(issueResponse);
    if (!issueEnvelope.data) throw new Error("Missing invitation");
    const issued = issueEnvelope.data;

    const declineWithoutSession = await redeemRoute(
      buildRequest("POST", "/api/auth/invitations/redeem", {
        token: issued.linkToken,
        activationCode: issued.activationCode,
        accept: false,
      }),
    );
    expect(declineWithoutSession.status).toBe(400);
    expect((await readEnvelope(declineWithoutSession)).error?.code).toBe("INVITE_INVALID");

    const declineResponse = await redeemRoute(
      buildRequest(
        "POST",
        "/api/auth/invitations/redeem",
        { token: issued.linkToken, activationCode: issued.activationCode, accept: false },
        { cookie: targetCookie },
      ),
    );
    expect(declineResponse.status).toBe(200);
    const declineEnvelope = await readEnvelope<RedeemData>(declineResponse);
    expect(declineEnvelope.data).toMatchObject({
      invitationId: issued.invitationId,
      userId: targetId,
      status: "declined",
      accountMode: "existing",
    });
    expect(await prisma.membership.count({ where: { familyId, userId: targetId } })).toBe(0);
    const declineAudit = await auditForRequest(declineEnvelope.requestId);
    expect(
      declineAudit.some(
        (row) =>
          row.action === "invite_revoke" &&
          row.reason === "declined_by_recipient" &&
          row.actorUserId === targetId,
      ),
    ).toBe(true);

    const reissueClosed = await familyReissueRoute(
      buildRequest(
        "POST",
        `/api/families/${familyId}/invitations/${issued.invitationId}/reissue`,
        undefined,
        { cookie: ownerCookie },
      ),
      { params: Promise.resolve({ familyId, id: issued.invitationId }) },
    );
    expect(reissueClosed.status).toBe(409);
    expect((await readEnvelope(reissueClosed)).error?.code).toBe("STATE_CONFLICT");

    const rateLimitIp = "198.51.100.250";
    await prisma.rateLimit.create({
      data: {
        id: randomUUID(),
        key: `${INVITE_PUBLIC_RATE_LIMIT_KEY_PREFIX}${rateLimitIp}`,
        count: 29,
        lastRequest: BigInt(Date.now()),
      },
    });

    const thirtieth = await inspectRoute(
      buildRequest(
        "POST",
        "/api/auth/invitations/inspect",
        { token: "not-a-real-token-value", activationCode: "000000" },
        { ip: rateLimitIp },
      ),
    );
    expect(thirtieth.status).toBe(400);
    expect((await readEnvelope(thirtieth)).error?.code).toBe("INVITE_INVALID");

    const blocked = await inspectRoute(
      buildRequest(
        "POST",
        "/api/auth/invitations/inspect",
        { token: issued.linkToken, activationCode: issued.activationCode },
        { ip: rateLimitIp },
      ),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).toMatch(/^\d+$/);
    const blockedEnvelope = await readEnvelope(blocked);
    expect(blockedEnvelope.error?.code).toBe("RATE_LIMITED");
    expect(blockedEnvelope.error?.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    const sharedBucketRedeem = await redeemRoute(
      buildRequest(
        "POST",
        "/api/auth/invitations/redeem",
        { token: issued.linkToken, activationCode: issued.activationCode, accept: false },
        { ip: rateLimitIp },
      ),
    );
    expect(sharedBucketRedeem.status).toBe(429);

    const malformedPublic = await inspectRoute(
      buildRequest("POST", "/api/auth/invitations/inspect", undefined, {
        rawBody: "{",
        ip: "198.51.100.249",
      }),
    );
    expect(malformedPublic.status).toBe(400);
    expect((await readEnvelope(malformedPublic)).error?.code).toBe("INVITE_INVALID");

    const evilOrigin = await inspectRoute(
      buildRequest(
        "POST",
        "/api/auth/invitations/inspect",
        { token: issued.linkToken, activationCode: issued.activationCode },
        { ip: "198.51.100.248", origin: "http://evil.example" },
      ),
    );
    expect(evilOrigin.status).toBe(403);
    expect((await readEnvelope(evilOrigin)).error?.code).toBe("INVALID_ORIGIN");
  }, 120_000);
});
