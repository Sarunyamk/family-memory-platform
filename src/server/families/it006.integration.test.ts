import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { CAPABILITIES } from "@/domain/constants/capabilities";
import { POST as createFamilyRoute } from "@/app/api/families/route";
import {
  GET as familyContextRoute,
  PATCH as updateFamilyRoute,
} from "@/app/api/families/[familyId]/route";
import { GET as membershipsRoute } from "@/app/api/families/[familyId]/memberships/route";
import {
  DELETE as removeMembershipRoute,
  PATCH as updateMembershipRoute,
} from "@/app/api/families/[familyId]/memberships/[userId]/route";
import {
  DELETE as removeOwnerRoute,
  POST as addOwnerRoute,
} from "@/app/api/families/[familyId]/owners/[userId]/route";
import {
  GET as groupsRoute,
  POST as createGroupRoute,
} from "@/app/api/families/[familyId]/groups/route";
import {
  DELETE as deleteGroupRoute,
  PATCH as updateGroupRoute,
} from "@/app/api/families/[familyId]/groups/[groupId]/route";
import { POST as addGroupMemberRoute } from "@/app/api/families/[familyId]/groups/[groupId]/memberships/route";
import {
  DELETE as removeGroupMemberRoute,
  PATCH as updateGroupMemberRoute,
} from "@/app/api/families/[familyId]/groups/[groupId]/memberships/[userId]/route";
import { POST as assignGroupOwnerRoute } from "@/app/api/families/[familyId]/groups/[groupId]/group-owner/route";
import { POST as leaveGroupRoute } from "@/app/api/families/[familyId]/groups/[groupId]/leave/route";
import { GET as listOverridesRoute } from "@/app/api/families/[familyId]/capability-overrides/route";
import {
  DELETE as deleteOverrideRoute,
  PUT as putOverrideRoute,
} from "@/app/api/families/[familyId]/capability-overrides/[id]/route";
import { POST as issueGrantRoute } from "@/app/api/families/[familyId]/creation-grants/route";
import { DELETE as revokeGrantRoute } from "@/app/api/families/[familyId]/creation-grants/[grantId]/route";
import { GET as myGrantsRoute } from "@/app/api/me/family-creation-grants/route";
import { POST as updateUserStatusRoute } from "@/app/api/admin/users/[userId]/status/route";
import { PATCH as updatePlatformRoleRoute } from "@/app/api/admin/users/[userId]/platform-role/route";
import { resetAuthCacheForTests } from "@/server/auth/config";
import { handleAuthRequest } from "@/server/auth/handler";
import { getPrisma } from "@/server/db/prisma";
import { applyTestCsrfHeaders } from "@/server/http/csrf-test-headers";
import { resetServerEnvCacheForTests } from "@/server/env";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const TEST_SECRET = "integration-test-secret-0123456789-abcdef";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `it6${RUN_ID}`;
const TEST_PASSPHRASE = "FamilyAccessTest2026!";

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.102.${((ipCounter - 1) % 200) + 1}`;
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
  ip?: string;
  origin?: string | null;
  contentType?: string | null;
  idempotencyKey?: string | null;
};

let keyCounter = 0;
function nextIdempotencyKey(): string {
  keyCounter += 1;
  return `idem-${RUN_ID}-${String(keyCounter).padStart(24, "0")}`;
}

function buildRequest(
  method: "GET" | "PATCH" | "POST" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Request {
  const headers = new Headers();
  if (body !== undefined) {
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
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function readEnvelope<T = Record<string, unknown>>(response: Response): Promise<Envelope<T>> {
  return (await response.json()) as Envelope<T>;
}

describe.runIf(runDbTests)("family/roles/groups/capabilities/grants/last-SA (integration)", () => {
  let prisma: PrismaClient;
  let userSeq = 0;
  let familySeq = 0;
  let saUserId = "";
  let saUsername = "";
  let saCookie = "";
  let hashedTestPassphrase = "";

  function uniqueUsername(role: string): string {
    userSeq += 1;
    return `${PREFIX}_${role}_${userSeq}`;
  }

  function uniqueFamilyName(label: string): string {
    familySeq += 1;
    return `${PREFIX} ${label} ${familySeq}`;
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

  async function createMemberUser(
    role: string,
    familyId: string,
    roles: Array<"family_owner" | "family_editor" | "family_viewer">,
  ): Promise<{ userId: string; username: string; cookie: string }> {
    const username = uniqueUsername(role);
    const userId = await createCredentialUser(username);
    await prisma.membership.create({ data: { familyId, userId, roles } });
    const cookie = await signIn(username);
    return { userId, username, cookie };
  }

  async function createFamilyFixture(label: string): Promise<{
    familyId: string;
    familyName: string;
    ownerId: string;
    ownerUsername: string;
    ownerCookie: string;
  }> {
    const familyName = uniqueFamilyName(label);
    const ownerUsername = uniqueUsername("owner");
    const ownerId = await createCredentialUser(ownerUsername);
    const family = await prisma.family.create({ data: { name: familyName } });
    await prisma.membership.create({
      data: { familyId: family.id, userId: ownerId, roles: ["family_owner"] },
    });
    const ownerCookie = await signIn(ownerUsername);
    return { familyId: family.id, familyName, ownerId, ownerUsername, ownerCookie };
  }

  async function auditForRequest(requestId: string) {
    return prisma.auditEvent.findMany({
      where: { requestId },
      orderBy: { occurredAt: "asc" },
    });
  }

  async function familyRevision(familyId: string): Promise<number> {
    const family = await prisma.family.findUniqueOrThrow({
      where: { id: familyId },
      select: { authorizationRevision: true },
    });
    return family.authorizationRevision;
  }

  async function groupRevision(groupId: string): Promise<number> {
    const group = await prisma.group.findUniqueOrThrow({
      where: { id: groupId },
      select: { revision: true },
    });
    return group.revision;
  }

  function familyContext(familyId: string, cookie: string): Promise<Response> {
    return familyContextRoute(
      buildRequest("GET", `/api/families/${familyId}`, undefined, { cookie }),
      {
        params: Promise.resolve({ familyId }),
      },
    );
  }

  function createFamilyAs(cookie: string, name: string): Promise<Response> {
    return createFamilyRoute(buildRequest("POST", "/api/families", { name }, { cookie }));
  }

  function issueGrantAs(
    familyId: string,
    cookie: string,
    body: { username?: string; userId?: string },
  ): Promise<Response> {
    return issueGrantRoute(
      buildRequest("POST", `/api/families/${familyId}/creation-grants`, body, { cookie }),
      { params: Promise.resolve({ familyId }) },
    );
  }

  function revokeGrantAs(familyId: string, grantId: string, cookie: string): Promise<Response> {
    return revokeGrantRoute(
      buildRequest("DELETE", `/api/families/${familyId}/creation-grants/${grantId}`, undefined, {
        cookie,
      }),
      { params: Promise.resolve({ familyId, grantId }) },
    );
  }

  async function putOverrideAs(
    familyId: string,
    targetUserId: string,
    cookie: string,
    body: Record<string, unknown>,
  ): Promise<Response> {
    return putOverrideRoute(
      buildRequest("PUT", `/api/families/${familyId}/capability-overrides/${targetUserId}`, body, {
        cookie,
      }),
      { params: Promise.resolve({ familyId, id: targetUserId }) },
    );
  }

  async function createGroupAs(
    familyId: string,
    cookie: string,
    body: Record<string, unknown>,
  ): Promise<Response> {
    return createGroupRoute(
      buildRequest("POST", `/api/families/${familyId}/groups`, body, { cookie }),
      { params: Promise.resolve({ familyId }) },
    );
  }

  async function cleanupTestData(): Promise<void> {
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.102." } } });
    const users = await prisma.user.findMany({
      where: { username: { startsWith: "it6" } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);
    if (userIds.length > 0) {
      await prisma.creationGrant.deleteMany({
        where: {
          OR: [{ issuedByUserId: { in: userIds } }, { issuedToUserId: { in: userIds } }],
        },
      });
    }
    await prisma.family.deleteMany({ where: { name: { startsWith: "it6" } } });
    await prisma.user.deleteMany({ where: { username: { startsWith: "it6" } } });
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.102." } } });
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
    saUserId = await createCredentialUser(saUsername);
    await prisma.user.update({
      where: { id: saUserId },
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

  it("creates first family freely, requires single-use grants afterwards, and exposes own grant list", async () => {
    const firstUsername = uniqueUsername("first");
    await createCredentialUser(firstUsername);
    const firstCookie = await signIn(firstUsername);

    const firstFamilyName = uniqueFamilyName("First Home");
    const firstResponse = await createFamilyAs(firstCookie, firstFamilyName);
    expect(firstResponse.status).toBe(201);
    const firstEnvelope = await readEnvelope<{
      familyId: string;
      name: string;
      timezone: string;
      roles: string[];
      settingsRevision: number;
      authorizationRevision: number;
    }>(firstResponse);
    expect(firstEnvelope.data).toMatchObject({
      name: firstFamilyName,
      timezone: "Asia/Bangkok",
      roles: ["family_owner"],
      settingsRevision: 1,
      authorizationRevision: 1,
    });
    // Verify via DB using user lookup.
    const firstUser = await prisma.user.findUniqueOrThrow({ where: { username: firstUsername } });
    const firstMembershipRow = await prisma.membership.findUniqueOrThrow({
      where: {
        familyId_userId: { familyId: firstEnvelope.data?.familyId ?? "", userId: firstUser.id },
      },
    });
    expect(firstMembershipRow.roles).toEqual(["family_owner"]);
    const firstAudit = await auditForRequest(firstEnvelope.requestId);
    expect(firstAudit.map((row) => row.action)).toEqual(["family_create"]);

    const secondResponse = await createFamilyAs(firstCookie, uniqueFamilyName("Denied Second"));
    expect(secondResponse.status).toBe(403);
    expect((await readEnvelope(secondResponse)).error?.code).toBe("FAMILY_CREATION_NOT_ALLOWED");

    const fixture = await createFamilyFixture("Grant Source");
    const target = await createMemberUser("grantee", fixture.familyId, ["family_viewer"]);
    const outsiderUsername = uniqueUsername("grantoutsider");
    await createCredentialUser(outsiderUsername);
    const outsiderCookie = await signIn(outsiderUsername);

    const viewerIssue = await issueGrantAs(fixture.familyId, target.cookie, {
      username: target.username,
    });
    expect(viewerIssue.status).toBe(403);
    expect((await readEnvelope(viewerIssue)).error?.code).toBe("ACTION_FORBIDDEN");

    const outsiderIssue = await issueGrantAs(fixture.familyId, outsiderCookie, {
      username: target.username,
    });
    expect(outsiderIssue.status).toBe(404);
    expect((await readEnvelope(outsiderIssue)).error?.code).toBe("NOT_FOUND_OR_NO_ACCESS");

    const bothTargets = await issueGrantAs(fixture.familyId, fixture.ownerCookie, {
      username: target.username,
      userId: target.userId,
    });
    expect(bothTargets.status).toBe(422);
    expect((await readEnvelope(bothTargets)).error?.code).toBe("VALIDATION_FAILED");

    const missingTarget = await issueGrantAs(fixture.familyId, fixture.ownerCookie, {
      username: `${target.username}_missing`,
    });
    expect(missingTarget.status).toBe(404);
    expect((await readEnvelope(missingTarget)).error?.code).toBe("NOT_FOUND_OR_NO_ACCESS");

    const issueResponse = await issueGrantAs(fixture.familyId, fixture.ownerCookie, {
      username: target.username,
    });
    expect(issueResponse.status).toBe(201);
    const issueEnvelope = await readEnvelope<{
      grantId: string;
      issuedByUserId: string;
      issuedToUserId: string;
      status: string;
    }>(issueResponse);
    if (!issueEnvelope.data) throw new Error("Missing grant");
    const grant = issueEnvelope.data;
    expect(grant).toMatchObject({
      issuedByUserId: fixture.ownerId,
      issuedToUserId: target.userId,
      status: "unused",
    });
    const issueAudit = await auditForRequest(issueEnvelope.requestId);
    expect(issueAudit.map((row) => row.action)).toEqual(["creation_grant_issue"]);

    const myGrantsBefore = await myGrantsRoute(
      buildRequest("GET", "/api/me/family-creation-grants", undefined, { cookie: target.cookie }),
    );
    expect(myGrantsBefore.status).toBe(200);
    const beforeEnvelope = await readEnvelope<{
      grants: Array<{ grantId: string; status: string; usedByFamilyId: string | null }>;
    }>(myGrantsBefore);
    expect(beforeEnvelope.data?.grants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ grantId: grant.grantId, status: "unused", usedByFamilyId: null }),
      ]),
    );

    const targetFamilyName = uniqueFamilyName("Grantee Home");
    const useResponse = await createFamilyAs(target.cookie, targetFamilyName);
    expect(useResponse.status).toBe(201);
    const useEnvelope = await readEnvelope<{ familyId: string }>(useResponse);
    if (!useEnvelope.data) throw new Error("Missing created family");
    const usedFamilyId = useEnvelope.data.familyId;
    const usedGrant = await prisma.creationGrant.findUniqueOrThrow({
      where: { id: grant.grantId },
    });
    expect(usedGrant.status).toBe("consumed");
    expect(usedGrant.consumedAt).not.toBeNull();
    expect(usedGrant.familyId).toBe(fixture.familyId);
    const useAudit = await auditForRequest(useEnvelope.requestId);
    expect(useAudit.map((row) => row.action).sort()).toEqual([
      "creation_grant_use",
      "family_create",
    ]);

    const myGrantsAfter = await myGrantsRoute(
      buildRequest("GET", "/api/me/family-creation-grants", undefined, { cookie: target.cookie }),
    );
    const afterEnvelope = await readEnvelope<{
      grants: Array<{ grantId: string; status: string; usedByFamilyId: string | null }>;
    }>(myGrantsAfter);
    expect(afterEnvelope.data?.grants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          grantId: grant.grantId,
          status: "used",
          usedByFamilyId: usedFamilyId,
        }),
      ]),
    );

    const revokeConsumed = await revokeGrantAs(
      fixture.familyId,
      grant.grantId,
      fixture.ownerCookie,
    );
    expect(revokeConsumed.status).toBe(409);
    expect((await readEnvelope(revokeConsumed)).error?.code).toBe("STATE_CONFLICT");

    const target2 = await createMemberUser("grantee2", fixture.familyId, ["family_viewer"]);
    const issue2Response = await issueGrantAs(fixture.familyId, fixture.ownerCookie, {
      userId: target2.userId,
    });
    expect(issue2Response.status).toBe(201);
    const issue2Envelope = await readEnvelope<{ grantId: string }>(issue2Response);
    if (!issue2Envelope.data) throw new Error("Missing second grant");

    const revokeResponse = await revokeGrantAs(
      fixture.familyId,
      issue2Envelope.data.grantId,
      fixture.ownerCookie,
    );
    expect(revokeResponse.status).toBe(204);
    expect(
      (await prisma.creationGrant.findUniqueOrThrow({ where: { id: issue2Envelope.data.grantId } }))
        .status,
    ).toBe("revoked");
    const deniedAfterRevoke = await createFamilyAs(
      target2.cookie,
      uniqueFamilyName("Denied Revoked"),
    );
    expect(deniedAfterRevoke.status).toBe(403);
    expect((await readEnvelope(deniedAfterRevoke)).error?.code).toBe("FAMILY_CREATION_NOT_ALLOWED");
    const revokeAgain = await revokeGrantAs(
      fixture.familyId,
      issue2Envelope.data.grantId,
      fixture.ownerCookie,
    );
    expect(revokeAgain.status).toBe(409);

    const issue3Response = await issueGrantAs(fixture.familyId, fixture.ownerCookie, {
      userId: target2.userId,
    });
    expect(issue3Response.status).toBe(201);
    const issue3Envelope = await readEnvelope<{ grantId: string }>(issue3Response);
    if (!issue3Envelope.data) throw new Error("Missing race grant");
    const [raceA, raceB] = await Promise.all([
      createFamilyAs(target2.cookie, uniqueFamilyName("Race A")),
      createFamilyAs(target2.cookie, uniqueFamilyName("Race B")),
    ]);
    expect([raceA.status, raceB.status].sort((a, b) => a - b)).toEqual([201, 403]);
    const raceGrant = await prisma.creationGrant.findUniqueOrThrow({
      where: { id: issue3Envelope.data.grantId },
    });
    expect(raceGrant.status).toBe("consumed");
    expect(await prisma.membership.count({ where: { userId: target2.userId } })).toBe(2);
  }, 300_000);

  it("updates family settings with revisions, computes context capabilities, and guards roles/owners/membership invariant", async () => {
    const fixture = await createFamilyFixture("Roles Family");
    const editor = await createMemberUser("roleseditor", fixture.familyId, ["family_editor"]);
    const viewer = await createMemberUser("rolesviewer", fixture.familyId, ["family_viewer"]);
    const outsiderUsername = uniqueUsername("rolesoutsider");
    await createCredentialUser(outsiderUsername);
    const outsiderCookie = await signIn(outsiderUsername);

    const ownerContext = await familyContext(fixture.familyId, fixture.ownerCookie);
    expect(ownerContext.status).toBe(200);
    const ownerContextEnvelope = await readEnvelope<{
      roles: string[];
      effectiveCapabilities: string[];
      settingsRevision: number;
      authorizationRevision: number;
    }>(ownerContext);
    expect(ownerContextEnvelope.data?.roles).toEqual(["family_owner"]);
    expect([...(ownerContextEnvelope.data?.effectiveCapabilities ?? [])].sort()).toEqual(
      [...CAPABILITIES].sort(),
    );
    expect(ownerContextEnvelope.data?.settingsRevision).toBe(1);
    expect(ownerContextEnvelope.data?.authorizationRevision).toBe(1);

    const editorContext = await familyContext(fixture.familyId, editor.cookie);
    expect(
      (await readEnvelope<{ effectiveCapabilities: string[] }>(editorContext)).data
        ?.effectiveCapabilities,
    ).toEqual(["graph.manage"]);
    const viewerContext = await familyContext(fixture.familyId, viewer.cookie);
    expect(
      (await readEnvelope<{ effectiveCapabilities: string[] }>(viewerContext)).data
        ?.effectiveCapabilities,
    ).toEqual([]);
    const outsiderContext = await familyContext(fixture.familyId, outsiderCookie);
    expect(outsiderContext.status).toBe(404);

    const renamed = `${fixture.familyName} Renamed`;
    const settingsResponse = await updateFamilyRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}`,
        { name: renamed, expectedRevision: 1 },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId }) },
    );
    expect(settingsResponse.status).toBe(200);
    const settingsEnvelope = await readEnvelope<{ name: string; settingsRevision: number }>(
      settingsResponse,
    );
    expect(settingsEnvelope.data).toMatchObject({ name: renamed, settingsRevision: 2 });
    const settingsAudit = await auditForRequest(settingsEnvelope.requestId);
    expect(settingsAudit.map((row) => row.action)).toEqual(["family_settings_change"]);
    expect(JSON.stringify(settingsAudit[0]?.changeSummary)).toContain(renamed);

    const staleSettings = await updateFamilyRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}`,
        { name: "Stale", expectedRevision: 1 },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId }) },
    );
    expect(staleSettings.status).toBe(409);
    expect((await readEnvelope(staleSettings)).error?.code).toBe("REVISION_CONFLICT");

    const invalidTimezone = await updateFamilyRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}`,
        { timezone: "Mars/Olympus", expectedRevision: 2 },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId }) },
    );
    expect(invalidTimezone.status).toBe(422);
    expect((await readEnvelope(invalidTimezone)).error?.code).toBe("VALIDATION_FAILED");

    const viewerPatchSettings = await updateFamilyRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}`,
        { name: "Nope", expectedRevision: 2 },
        { cookie: viewer.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId }) },
    );
    expect(viewerPatchSettings.status).toBe(403);

    let revision = await familyRevision(fixture.familyId);
    const editorPatchOther = await updateMembershipRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}/memberships/${viewer.userId}`,
        { roles: ["family_editor"], expectedAuthorizationRevision: revision },
        { cookie: editor.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: viewer.userId }) },
    );
    expect(editorPatchOther.status).toBe(403);

    const rolesResponse = await updateMembershipRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}/memberships/${viewer.userId}`,
        { roles: ["family_editor"], expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: viewer.userId }) },
    );
    expect(rolesResponse.status).toBe(200);
    const rolesEnvelope = await readEnvelope<{ roles: string[]; authorizationRevision: number }>(
      rolesResponse,
    );
    expect(rolesEnvelope.data?.roles).toEqual(["family_editor"]);
    expect(rolesEnvelope.data?.authorizationRevision).toBe(revision + 1);
    const rolesAudit = await auditForRequest(rolesEnvelope.requestId);
    expect(rolesAudit.map((row) => row.action)).toEqual(["role_change"]);
    revision += 1;

    const viewerNowContext = await familyContext(fixture.familyId, viewer.cookie);
    expect(
      (await readEnvelope<{ effectiveCapabilities: string[] }>(viewerNowContext)).data
        ?.effectiveCapabilities,
    ).toEqual(["graph.manage"]);

    const ownerRoleViaMembership = await updateMembershipRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}/memberships/${viewer.userId}`,
        { roles: ["family_owner"], expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: viewer.userId }) },
    );
    expect(ownerRoleViaMembership.status).toBe(422);

    const emptyNonOwnerRoles = await updateMembershipRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}/memberships/${viewer.userId}`,
        { roles: [], expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: viewer.userId }) },
    );
    expect(emptyNonOwnerRoles.status).toBe(422);
    expect(
      (await readEnvelope(emptyNonOwnerRoles)).error?.fieldErrors?.some(
        (item) => item.field === "roles" && item.code === "REQUIRED",
      ),
    ).toBe(true);

    const autoOwnerResponse = await addOwnerRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/owners/${editor.userId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: editor.userId }) },
    );
    expect(autoOwnerResponse.status).toBe(200);
    const autoOwnerEnvelope = await readEnvelope<{
      roles: string[];
      authorizationRevision: number;
    }>(autoOwnerResponse);
    expect(autoOwnerEnvelope.data).toMatchObject({
      roles: ["family_owner", "family_editor"],
      authorizationRevision: revision + 1,
    });
    revision += 1;

    const duplicateOwner = await addOwnerRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/owners/${editor.userId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: editor.userId }) },
    );
    expect(duplicateOwner.status).toBe(409);
    expect((await readEnvelope(duplicateOwner)).error?.code).toBe("STATE_CONFLICT");

    const removeOwnerEditor = await removeOwnerRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/owners/${editor.userId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: editor.userId }) },
    );
    expect(removeOwnerEditor.status).toBe(204);
    revision += 1;
    expect(
      (
        await prisma.membership.findUniqueOrThrow({
          where: { familyId_userId: { familyId: fixture.familyId, userId: editor.userId } },
        })
      ).roles,
    ).toEqual(["family_editor"]);

    const saRemoveSoleOwner = await removeOwnerRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/owners/${fixture.ownerId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: fixture.ownerId }) },
    );
    expect(saRemoveSoleOwner.status).toBe(409);
    expect((await readEnvelope(saRemoveSoleOwner)).error?.code).toBe("LAST_FAMILY_OWNER");

    const solo = await createMemberUser("solo", fixture.familyId, ["family_viewer"]);
    revision = await familyRevision(fixture.familyId);
    const lastFamilyAttempt = await removeMembershipRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/memberships/${solo.userId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: solo.userId }) },
    );
    expect(lastFamilyAttempt.status).toBe(409);
    expect((await readEnvelope(lastFamilyAttempt)).error?.code).toBe("LAST_FAMILY_MEMBERSHIP");

    const selfRemoveAttempt = await removeMembershipRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/memberships/${fixture.ownerId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: fixture.ownerId }) },
    );
    expect(selfRemoveAttempt.status).toBe(403);

    const soleOwnerMembershipRemove = await removeMembershipRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/memberships/${fixture.ownerId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: fixture.ownerId }) },
    );
    expect(soleOwnerMembershipRemove.status).toBe(409);
    expect((await readEnvelope(soleOwnerMembershipRemove)).error?.code).toBe("LAST_FAMILY_OWNER");

    const overrideResponse = await putOverrideAs(
      fixture.familyId,
      viewer.userId,
      fixture.ownerCookie,
      {
        capability: "audit.read",
        scope: "family",
        effect: "allow",
        expectedAuthorizationRevision: revision,
      },
    );
    expect(overrideResponse.status).toBe(200);
    revision += 1;

    const secondFamily = await prisma.family.create({
      data: { name: uniqueFamilyName("Viewer Second") },
    });
    await prisma.membership.create({
      data: { familyId: secondFamily.id, userId: viewer.userId, roles: ["family_viewer"] },
    });

    const removeViewer = await removeMembershipRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/memberships/${viewer.userId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: viewer.userId }) },
    );
    expect(removeViewer.status).toBe(204);
    revision += 1;
    expect(
      await prisma.membership.count({
        where: { familyId: fixture.familyId, userId: viewer.userId },
      }),
    ).toBe(0);
    expect(
      await prisma.capabilityOverride.count({
        where: { familyId: fixture.familyId, userId: viewer.userId },
      }),
    ).toBe(0);
    expect(
      await prisma.auditEvent.count({
        where: {
          action: "capability_override",
          familyId: fixture.familyId,
          targetId: viewer.userId,
          reason: "membership_removed",
        },
      }),
    ).toBe(1);
    expect(await familyRevision(fixture.familyId)).toBe(revision);
    const viewerAfterRemoval = await familyContext(fixture.familyId, viewer.cookie);
    expect(viewerAfterRemoval.status).toBe(404);

    await prisma.user.update({ where: { id: solo.userId }, data: { status: "inactive" } });
    const removeInactiveSolo = await removeMembershipRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/memberships/${solo.userId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, userId: solo.userId }) },
    );
    expect(removeInactiveSolo.status).toBe(204);

    const membershipsList = await membershipsRoute(
      buildRequest("GET", `/api/families/${fixture.familyId}/memberships`, undefined, {
        cookie: fixture.ownerCookie,
      }),
      { params: Promise.resolve({ familyId: fixture.familyId }) },
    );
    expect(membershipsList.status).toBe(200);
  }, 300_000);

  it("manages groups, memberships, group owner transfer, leave guard, and group cleanup", async () => {
    const fixture = await createFamilyFixture("Groups Family");
    const memberA = await createMemberUser("groupa", fixture.familyId, ["family_editor"]);
    const memberB = await createMemberUser("groupb", fixture.familyId, ["family_viewer"]);
    const outsiderUsername = uniqueUsername("groupoutsider");
    const outsiderId = await createCredentialUser(outsiderUsername);

    const createResponse = await createGroupAs(fixture.familyId, fixture.ownerCookie, {
      name: "รุ่นลูก",
      description: "ลูกหลาน",
      ownerUserId: memberB.userId,
    });
    expect(createResponse.status).toBe(201);
    const createEnvelope = await readEnvelope<{
      groupId: string;
      groupRevision: number;
      authorizationRevision: number;
      ownerUserId: string;
    }>(createResponse);
    if (!createEnvelope.data) throw new Error("Missing group");
    const groupId = createEnvelope.data.groupId;
    expect(createEnvelope.data).toMatchObject({
      groupRevision: 1,
      ownerUserId: memberB.userId,
    });
    expect(
      (
        await prisma.groupMembership.findUniqueOrThrow({
          where: { groupId_userId: { groupId, userId: memberB.userId } },
        })
      ).roles,
    ).toEqual(["group_owner"]);
    const createAudit = await auditForRequest(createEnvelope.requestId);
    expect(createAudit.map((row) => row.action)).toEqual(["group_create"]);

    const listResponse = await groupsRoute(
      buildRequest("GET", `/api/families/${fixture.familyId}/groups`, undefined, {
        cookie: memberA.cookie,
      }),
      { params: Promise.resolve({ familyId: fixture.familyId }) },
    );
    expect(listResponse.status).toBe(200);
    const listEnvelope = await readEnvelope<{
      groups: Array<{ groupId: string; owner: { userId: string; username: string } }>;
    }>(listResponse);
    expect(listEnvelope.data?.groups).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          groupId,
          owner: { userId: memberB.userId, username: memberB.username },
        }),
      ]),
    );

    const addMemberA = await addGroupMemberRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${groupId}/memberships`,
        { userId: memberA.userId, roles: ["group_editor"] },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(addMemberA.status).toBe(201);
    const addMemberAEnvelope = await readEnvelope<{ groupRevision: number }>(addMemberA);
    expect(addMemberAEnvelope.data?.groupRevision).toBe(2);

    const duplicateAdd = await addGroupMemberRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${groupId}/memberships`,
        { userId: memberA.userId, roles: ["group_viewer"] },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(duplicateAdd.status).toBe(409);

    const outsiderAdd = await addGroupMemberRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${groupId}/memberships`,
        { userId: outsiderId, roles: ["group_viewer"] },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(outsiderAdd.status).toBe(404);

    const ownerRoleInBody = await addGroupMemberRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${groupId}/memberships`,
        { userId: memberA.userId, roles: ["group_owner"] },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(ownerRoleInBody.status).toBe(422);

    const editorPatchGroup = await updateGroupRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}/groups/${groupId}`,
        { name: "Nope", expectedGroupRevision: 2 },
        { cookie: memberA.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(editorPatchGroup.status).toBe(403);

    const groupOwnerPatch = await updateGroupRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}/groups/${groupId}`,
        { name: "รุ่นลูก rename", expectedGroupRevision: 2 },
        { cookie: memberB.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(groupOwnerPatch.status).toBe(200);
    const groupOwnerPatchEnvelope = await readEnvelope<{ groupRevision: number }>(groupOwnerPatch);
    expect(groupOwnerPatchEnvelope.data?.groupRevision).toBe(3);

    const transfer = await assignGroupOwnerRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${groupId}/group-owner`,
        { userId: memberA.userId, expectedGroupRevision: 3 },
        { cookie: memberB.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(transfer.status).toBe(200);
    const transferEnvelope = await readEnvelope<{ groupRevision: number; ownerUserId: string }>(
      transfer,
    );
    expect(transferEnvelope.data).toMatchObject({ groupRevision: 4, ownerUserId: memberA.userId });
    expect(
      (
        await prisma.groupMembership.findUniqueOrThrow({
          where: { groupId_userId: { groupId, userId: memberB.userId } },
        })
      ).roles,
    ).toEqual(["group_viewer"]);
    expect(
      (
        await prisma.groupMembership.findUniqueOrThrow({
          where: { groupId_userId: { groupId, userId: memberA.userId } },
        })
      ).roles,
    ).toEqual(["group_owner", "group_editor"]);

    const leaveB = await leaveGroupRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${groupId}/leave`,
        { expectedGroupRevision: 4 },
        { cookie: memberB.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(leaveB.status).toBe(204);

    const leaveOwnerA = await leaveGroupRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${groupId}/leave`,
        { expectedGroupRevision: 5 },
        { cookie: memberA.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(leaveOwnerA.status).toBe(409);
    expect((await readEnvelope(leaveOwnerA)).error?.code).toBe("LAST_GROUP_OWNER");

    const removeOwnerMembership = await removeGroupMemberRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/groups/${groupId}/memberships/${memberA.userId}`,
        { expectedGroupRevision: 5 },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId, userId: memberA.userId }) },
    );
    expect(removeOwnerMembership.status).toBe(409);

    const reAddB = await addGroupMemberRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${groupId}/memberships`,
        { userId: memberB.userId, roles: ["group_viewer"] },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(reAddB.status).toBe(201);

    const patchGroupMember = await updateGroupMemberRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}/groups/${groupId}/memberships/${memberB.userId}`,
        { roles: ["group_editor", "group_viewer"], expectedGroupRevision: 6 },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId, userId: memberB.userId }) },
    );
    expect(patchGroupMember.status).toBe(200);
    const patchGroupMemberEnvelope = await readEnvelope<{
      roles: string[];
      groupRevision: number;
    }>(patchGroupMember);
    expect(patchGroupMemberEnvelope.data).toMatchObject({
      roles: ["group_editor", "group_viewer"],
      groupRevision: 7,
    });

    const transferBack = await assignGroupOwnerRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${groupId}/group-owner`,
        { userId: memberB.userId, expectedGroupRevision: 7 },
        { cookie: memberA.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(transferBack.status).toBe(200);

    const leaveANow = await leaveGroupRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${groupId}/leave`,
        { expectedGroupRevision: 8 },
        { cookie: memberA.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(leaveANow.status).toBe(204);

    const staleDelete = await deleteGroupRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/groups/${groupId}`,
        { expectedGroupRevision: 8 },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(staleDelete.status).toBe(409);
    expect((await readEnvelope(staleDelete)).error?.code).toBe("REVISION_CONFLICT");

    const deleteGroup = await deleteGroupRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/groups/${groupId}`,
        { expectedGroupRevision: 9 },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId }) },
    );
    expect(deleteGroup.status).toBe(204);
    expect(await prisma.group.count({ where: { id: groupId } })).toBe(0);
    expect(
      await prisma.auditEvent.count({
        where: { action: "group_delete", groupId, familyId: fixture.familyId },
      }),
    ).toBe(1);
  }, 300_000);

  it("enforces capability override catalog/authority/inheritance and immediate effects", async () => {
    const fixture = await createFamilyFixture("Overrides Family");
    const member = await createMemberUser("ovmember", fixture.familyId, ["family_viewer"]);
    let revision = await familyRevision(fixture.familyId);

    const invalidCapability = await putOverrideAs(
      fixture.familyId,
      member.userId,
      fixture.ownerCookie,
      {
        capability: "content.edit",
        scope: "family",
        effect: "allow",
        expectedAuthorizationRevision: revision,
      },
    );
    expect(invalidCapability.status).toBe(422);

    const invalidScope = await putOverrideAs(fixture.familyId, member.userId, fixture.ownerCookie, {
      capability: "graph.manage",
      scope: "group",
      groupId: randomUUID(),
      effect: "allow",
      expectedAuthorizationRevision: revision,
    });
    expect(invalidScope.status).toBe(422);

    const missingGroupId = await putOverrideAs(
      fixture.familyId,
      member.userId,
      fixture.ownerCookie,
      {
        capability: "group.manage",
        scope: "group",
        effect: "allow",
        expectedAuthorizationRevision: revision,
      },
    );
    expect(missingGroupId.status).toBe(422);

    const ownerTargetByOwner = await putOverrideAs(
      fixture.familyId,
      fixture.ownerId,
      fixture.ownerCookie,
      {
        capability: "audit.read",
        scope: "family",
        effect: "deny",
        expectedAuthorizationRevision: revision,
      },
    );
    expect(ownerTargetByOwner.status).toBe(403);
    expect((await readEnvelope(ownerTargetByOwner)).error?.code).toBe("ACTION_FORBIDDEN");

    const stalePut = await putOverrideAs(fixture.familyId, member.userId, fixture.ownerCookie, {
      capability: "group.manage",
      scope: "family",
      effect: "allow",
      expectedAuthorizationRevision: revision + 10,
    });
    expect(stalePut.status).toBe(409);
    expect((await readEnvelope(stalePut)).error?.code).toBe("REVISION_CONFLICT");

    const allowFamily = await putOverrideAs(fixture.familyId, member.userId, fixture.ownerCookie, {
      capability: "group.manage",
      scope: "family",
      effect: "allow",
      expectedAuthorizationRevision: revision,
    });
    expect(allowFamily.status).toBe(200);
    const allowFamilyEnvelope = await readEnvelope<{
      override: { overrideId: string; effect: string };
      authorizationRevision: number;
    }>(allowFamily);
    expect(allowFamilyEnvelope.data?.override.effect).toBe("allow");
    revision = allowFamilyEnvelope.data?.authorizationRevision ?? revision + 1;
    const overrideAudit = await auditForRequest(allowFamilyEnvelope.requestId);
    expect(overrideAudit.map((row) => row.action)).toEqual(["capability_override"]);
    expect(overrideAudit[0]?.changeSummary).toMatchObject({
      capability: "group.manage",
      previousEffect: null,
      newEffect: "allow",
    });

    const memberContext = await familyContext(fixture.familyId, member.cookie);
    expect(
      (await readEnvelope<{ effectiveCapabilities: string[] }>(memberContext)).data
        ?.effectiveCapabilities,
    ).toContain("group.manage");

    const memberGroupCreate = await createGroupAs(fixture.familyId, member.cookie, {
      name: "Member Managed",
      ownerUserId: fixture.ownerId,
    });
    expect(memberGroupCreate.status).toBe(201);
    const memberGroupEnvelope = await readEnvelope<{ groupId: string }>(memberGroupCreate);
    if (!memberGroupEnvelope.data) throw new Error("Missing member group");
    const managedGroupId = memberGroupEnvelope.data.groupId;

    const ownerGroupCreate = await createGroupAs(fixture.familyId, fixture.ownerCookie, {
      name: "Other Group",
      ownerUserId: fixture.ownerId,
    });
    expect(ownerGroupCreate.status).toBe(201);
    const ownerGroupEnvelope = await readEnvelope<{ groupId: string }>(ownerGroupCreate);
    if (!ownerGroupEnvelope.data) throw new Error("Missing owner group");
    const otherGroupId = ownerGroupEnvelope.data.groupId;
    revision = await familyRevision(fixture.familyId);

    const targetNotInGroup = await putOverrideAs(
      fixture.familyId,
      member.userId,
      fixture.ownerCookie,
      {
        capability: "tree.root.manage",
        scope: "group",
        groupId: otherGroupId,
        effect: "allow",
        expectedAuthorizationRevision: revision,
      },
    );
    expect(targetNotInGroup.status).toBe(422);
    expect(
      (await readEnvelope(targetNotInGroup)).error?.fieldErrors?.some(
        (item) => item.field === "groupId" && item.code === "TARGET_NOT_IN_GROUP",
      ),
    ).toBe(true);

    const addToOtherGroup = await addGroupMemberRoute(
      buildRequest(
        "POST",
        `/api/families/${fixture.familyId}/groups/${otherGroupId}/memberships`,
        { userId: member.userId, roles: ["group_viewer"] },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId: otherGroupId }) },
    );
    expect(addToOtherGroup.status).toBe(201);
    revision = await familyRevision(fixture.familyId);

    const groupScopeAllow = await putOverrideAs(
      fixture.familyId,
      member.userId,
      fixture.ownerCookie,
      {
        capability: "group.manage",
        scope: "group",
        groupId: otherGroupId,
        effect: "allow",
        expectedAuthorizationRevision: revision,
      },
    );
    expect(groupScopeAllow.status).toBe(200);
    const groupScopeEnvelope = await readEnvelope<{
      override: { overrideId: string };
      authorizationRevision: number;
    }>(groupScopeAllow);
    if (!groupScopeEnvelope.data) throw new Error("Missing group override");
    revision = groupScopeEnvelope.data.authorizationRevision;

    const familyDeny = await putOverrideAs(fixture.familyId, member.userId, fixture.ownerCookie, {
      capability: "group.manage",
      scope: "family",
      effect: "deny",
      expectedAuthorizationRevision: revision,
    });
    expect(familyDeny.status).toBe(200);
    const familyDenyEnvelope = await readEnvelope<{
      override: { overrideId: string };
      authorizationRevision: number;
    }>(familyDeny);
    if (!familyDenyEnvelope.data) throw new Error("Missing deny override");
    revision = familyDenyEnvelope.data.authorizationRevision;

    const blockedPatch = await updateGroupRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}/groups/${otherGroupId}`,
        { name: "Blocked By Deny", expectedGroupRevision: await groupRevision(otherGroupId) },
        { cookie: member.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId: otherGroupId }) },
    );
    expect(blockedPatch.status).toBe(403);

    const deleteDeny = await deleteOverrideRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/capability-overrides/${familyDenyEnvelope.data.override.overrideId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: fixture.ownerCookie },
      ),
      {
        params: Promise.resolve({
          familyId: fixture.familyId,
          id: familyDenyEnvelope.data.override.overrideId,
        }),
      },
    );
    expect(deleteDeny.status).toBe(200);
    const deleteDenyEnvelope = await readEnvelope<{
      removed: boolean;
      authorizationRevision: number;
    }>(deleteDeny);
    expect(deleteDenyEnvelope.data?.removed).toBe(true);
    revision = deleteDenyEnvelope.data?.authorizationRevision ?? revision + 1;

    const allowedPatchOtherGroup = await updateGroupRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}/groups/${otherGroupId}`,
        {
          name: "Allowed By Group Scope",
          expectedGroupRevision: await groupRevision(otherGroupId),
        },
        { cookie: member.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId: otherGroupId }) },
    );
    expect(allowedPatchOtherGroup.status).toBe(200);

    const blockedPatchManagedGroup = await updateGroupRoute(
      buildRequest(
        "PATCH",
        `/api/families/${fixture.familyId}/groups/${managedGroupId}`,
        { name: "Nope", expectedGroupRevision: await groupRevision(managedGroupId) },
        { cookie: member.cookie },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId, groupId: managedGroupId }) },
    );
    expect(blockedPatchManagedGroup.status).toBe(403);

    const saDenyOwner = await putOverrideAs(fixture.familyId, fixture.ownerId, saCookie, {
      capability: "audit.read",
      scope: "family",
      effect: "deny",
      expectedAuthorizationRevision: revision,
    });
    expect(saDenyOwner.status).toBe(200);
    const saDenyEnvelope = await readEnvelope<{
      override: { overrideId: string };
      authorizationRevision: number;
    }>(saDenyOwner);
    if (!saDenyEnvelope.data) throw new Error("Missing SA owner override");
    revision = saDenyEnvelope.data.authorizationRevision;
    const ownerContextDenied = await familyContext(fixture.familyId, fixture.ownerCookie);
    expect(
      (await readEnvelope<{ effectiveCapabilities: string[] }>(ownerContextDenied)).data
        ?.effectiveCapabilities,
    ).not.toContain("audit.read");

    const ownerList = await listOverridesRoute(
      buildRequest(
        "GET",
        `/api/families/${fixture.familyId}/capability-overrides?limit=100`,
        undefined,
        {
          cookie: fixture.ownerCookie,
        },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId }) },
    );
    expect(ownerList.status).toBe(200);
    const ownerListEnvelope = await readEnvelope<{
      overrides: Array<{ userId: string; overrideId: string }>;
      pageInfo: { nextCursor: string | null; hasMore: boolean };
    }>(ownerList);
    expect(ownerListEnvelope.data?.overrides.some((item) => item.userId === fixture.ownerId)).toBe(
      false,
    );

    const saList = await listOverridesRoute(
      buildRequest(
        "GET",
        `/api/families/${fixture.familyId}/capability-overrides?limit=100`,
        undefined,
        {
          cookie: saCookie,
        },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId }) },
    );
    expect(saList.status).toBe(200);
    const saListEnvelope = await readEnvelope<{ overrides: Array<{ userId: string }> }>(saList);
    expect(saListEnvelope.data?.overrides.some((item) => item.userId === fixture.ownerId)).toBe(
      true,
    );

    const invalidCursor = await listOverridesRoute(
      buildRequest(
        "GET",
        `/api/families/${fixture.familyId}/capability-overrides?cursor=not-a-cursor`,
        undefined,
        {
          cookie: saCookie,
        },
      ),
      { params: Promise.resolve({ familyId: fixture.familyId }) },
    );
    expect(invalidCursor.status).toBe(400);
    expect((await readEnvelope(invalidCursor)).error?.code).toBe("INVALID_CURSOR");

    const saDeleteOwnerOverride = await deleteOverrideRoute(
      buildRequest(
        "DELETE",
        `/api/families/${fixture.familyId}/capability-overrides/${saDenyEnvelope.data.override.overrideId}`,
        { expectedAuthorizationRevision: revision },
        { cookie: saCookie },
      ),
      {
        params: Promise.resolve({
          familyId: fixture.familyId,
          id: saDenyEnvelope.data.override.overrideId,
        }),
      },
    );
    expect(saDeleteOwnerOverride.status).toBe(200);
    const ownerContextRestored = await familyContext(fixture.familyId, fixture.ownerCookie);
    expect(
      (await readEnvelope<{ effectiveCapabilities: string[] }>(ownerContextRestored)).data
        ?.effectiveCapabilities,
    ).toContain("audit.read");
  }, 300_000);

  it("guards last Super Admin, revokes sessions on inactive, and requires Family membership to reactivate", async () => {
    const fixture = await createFamilyFixture("Admin Family");
    const target = await createMemberUser("admintarget", fixture.familyId, ["family_editor"]);
    const targetBefore = await prisma.user.findUniqueOrThrow({ where: { id: target.userId } });

    const nonAdminStatus = await updateUserStatusRoute(
      buildRequest(
        "POST",
        `/api/admin/users/${target.userId}/status`,
        { status: "inactive" },
        { cookie: fixture.ownerCookie },
      ),
      { params: Promise.resolve({ userId: target.userId }) },
    );
    expect(nonAdminStatus.status).toBe(403);
    expect((await readEnvelope(nonAdminStatus)).error?.code).toBe("ACTION_FORBIDDEN");

    const promote = await updatePlatformRoleRoute(
      buildRequest(
        "PATCH",
        `/api/admin/users/${target.userId}/platform-role`,
        { role: "platform_super_admin", expectedRevision: targetBefore.accountRevision },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ userId: target.userId }) },
    );
    expect(promote.status).toBe(200);
    const promoteEnvelope = await readEnvelope<{
      platformRole: string | null;
      accountRevision: number;
    }>(promote);
    expect(promoteEnvelope.data).toMatchObject({
      platformRole: "platform_super_admin",
      accountRevision: targetBefore.accountRevision + 1,
    });
    expect((await auditForRequest(promoteEnvelope.requestId)).map((row) => row.action)).toEqual([
      "platform_role_change",
    ]);

    const demote = await updatePlatformRoleRoute(
      buildRequest(
        "PATCH",
        `/api/admin/users/${target.userId}/platform-role`,
        { role: null, expectedRevision: targetBefore.accountRevision + 1 },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ userId: target.userId }) },
    );
    expect(demote.status).toBe(200);
    const demoteEnvelope = await readEnvelope<{ accountRevision: number }>(demote);
    expect(demoteEnvelope.data?.accountRevision).toBe(targetBefore.accountRevision + 2);

    const saBefore = await prisma.user.findUniqueOrThrow({ where: { id: saUserId } });
    const selfDemote = await updatePlatformRoleRoute(
      buildRequest(
        "PATCH",
        `/api/admin/users/${saUserId}/platform-role`,
        { role: null, expectedRevision: saBefore.accountRevision },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ userId: saUserId }) },
    );
    expect(selfDemote.status).toBe(409);
    expect((await readEnvelope(selfDemote)).error?.code).toBe("LAST_ACTIVE_SUPER_ADMIN");

    const selfInactive = await updateUserStatusRoute(
      buildRequest(
        "POST",
        `/api/admin/users/${saUserId}/status`,
        { status: "inactive" },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ userId: saUserId }) },
    );
    expect(selfInactive.status).toBe(409);
    expect((await readEnvelope(selfInactive)).error?.code).toBe("LAST_ACTIVE_SUPER_ADMIN");

    const targetBeforeInactive = await prisma.user.findUniqueOrThrow({
      where: { id: target.userId },
    });
    const staleRevision = await updateUserStatusRoute(
      buildRequest(
        "POST",
        `/api/admin/users/${target.userId}/status`,
        { status: "inactive", expectedRevision: targetBeforeInactive.accountRevision - 1 },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ userId: target.userId }) },
    );
    expect(staleRevision.status).toBe(409);

    const inactive = await updateUserStatusRoute(
      buildRequest(
        "POST",
        `/api/admin/users/${target.userId}/status`,
        { status: "inactive", expectedRevision: targetBeforeInactive.accountRevision },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ userId: target.userId }) },
    );
    expect(inactive.status).toBe(200);
    const inactiveEnvelope = await readEnvelope<{
      status: string;
      accountRevision: number;
    }>(inactive);
    expect(inactiveEnvelope.data).toMatchObject({
      status: "inactive",
      accountRevision: targetBeforeInactive.accountRevision + 1,
    });
    expect(await prisma.session.count({ where: { userId: target.userId } })).toBe(0);
    expect((await auditForRequest(inactiveEnvelope.requestId)).map((row) => row.action)).toEqual([
      "account_status_change",
    ]);
    const oldSessionResponse = await familyContext(fixture.familyId, target.cookie);
    expect(oldSessionResponse.status).toBe(401);

    const reactivated = await updateUserStatusRoute(
      buildRequest(
        "POST",
        `/api/admin/users/${target.userId}/status`,
        { status: "active", expectedRevision: targetBeforeInactive.accountRevision + 1 },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ userId: target.userId }) },
    );
    expect(reactivated.status).toBe(200);
    const newTargetCookie = await signIn(target.username);
    const refreshedContext = await familyContext(fixture.familyId, newTargetCookie);
    expect(refreshedContext.status).toBe(200);

    const homelessUsername = uniqueUsername("homeless");
    const homelessId = await createCredentialUser(homelessUsername);
    const homelessBefore = await prisma.user.findUniqueOrThrow({ where: { id: homelessId } });
    const deactivateHomeless = await updateUserStatusRoute(
      buildRequest(
        "POST",
        `/api/admin/users/${homelessId}/status`,
        { status: "inactive", expectedRevision: homelessBefore.accountRevision },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ userId: homelessId }) },
    );
    expect(deactivateHomeless.status).toBe(200);
    const activateHomeless = await updateUserStatusRoute(
      buildRequest(
        "POST",
        `/api/admin/users/${homelessId}/status`,
        { status: "active", expectedRevision: homelessBefore.accountRevision + 1 },
        { cookie: saCookie },
      ),
      { params: Promise.resolve({ userId: homelessId }) },
    );
    expect(activateHomeless.status).toBe(409);
    expect((await readEnvelope(activateHomeless)).error?.code).toBe("LAST_FAMILY_MEMBERSHIP");

    const sa2Username = uniqueUsername("sa2");
    const sa2Id = await createCredentialUser(sa2Username);
    const sa2Cookie = await signIn(sa2Username);
    await prisma.user.update({
      where: { id: sa2Id },
      data: { platformRole: "platform_super_admin" },
    });
    const sa2Before = await prisma.user.findUniqueOrThrow({ where: { id: sa2Id } });
    const sa1Before = await prisma.user.findUniqueOrThrow({ where: { id: saUserId } });

    const [demoteSa2, demoteSa1] = await Promise.all([
      updatePlatformRoleRoute(
        buildRequest(
          "PATCH",
          `/api/admin/users/${sa2Id}/platform-role`,
          { role: null, expectedRevision: sa2Before.accountRevision },
          { cookie: saCookie },
        ),
        { params: Promise.resolve({ userId: sa2Id }) },
      ),
      updatePlatformRoleRoute(
        buildRequest(
          "PATCH",
          `/api/admin/users/${saUserId}/platform-role`,
          { role: null, expectedRevision: sa1Before.accountRevision },
          { cookie: sa2Cookie },
        ),
        { params: Promise.resolve({ userId: saUserId }) },
      ),
    ]);
    const outcomes = [demoteSa2.status, demoteSa1.status].sort((a, b) => a - b);
    expect(outcomes[0]).toBe(200);
    expect([403, 409]).toContain(outcomes[1]);
    expect(
      await prisma.user.count({
        where: { status: "active", platformRole: "platform_super_admin" },
      }),
    ).toBe(1);
  }, 300_000);
});
