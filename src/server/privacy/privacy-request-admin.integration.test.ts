import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Family, Member, PrismaClient, User } from "@/generated/prisma/client";
import { PRIVACY_REQUEST_AUDIT_ACTIONS } from "@/domain/constants/privacy";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import {
  awaitRequesterAdminPrivacyRequest,
  createAdminPrivacyRequest,
  getAdminPrivacyRequest,
  listAdminPrivacyRequests,
  rejectAdminPrivacyRequest,
  resolveAdminPrivacyRequest,
  startAdminPrivacyRequest,
  triageAdminPrivacyRequest,
  withdrawAdminPrivacyRequest,
} from "./privacy-request-admin";
import { createOwnPrivacyRequest } from "./privacy-requests";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const PREFIX = `itprivadm_${Date.now().toString(36).slice(-6)}`;
const NOW = new Date("2027-01-01T00:00:00.000Z");
const HOUR = 60 * 60 * 1000;

describe.runIf(runDbTests)("admin privacy requests service (integration)", () => {
  let prisma: PrismaClient;
  let superAdmin: User;
  let normalUser: User;
  let family: Family;
  let member: Member;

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
    if (userIds.length > 0 || familyIds.length > 0) {
      await prisma.privacyRequest.deleteMany({
        where: {
          OR: [
            { submittedByUserId: { in: userIds } },
            { requesterUserId: { in: userIds } },
            { familyId: { in: familyIds } },
          ],
        },
      });
      await prisma.idempotencyRecord.deleteMany({
        where: { actorScope: { in: userIds.map((id) => `user:${id}`) } },
      });
      await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
  }

  async function createUser(suffix: string, isSuperAdmin = false): Promise<User> {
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
        platformRole: isSuperAdmin ? "platform_super_admin" : null,
        accountRevision: 1,
      },
    });
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "integration-test-secret-0123456789-abcdef";
    resetServerEnvCacheForTests();
    prisma = getPrisma();
    await cleanup();
    superAdmin = await createUser("sa", true);
    normalUser = await createUser("user");
    family = await prisma.family.create({
      data: { id: randomUUID(), name: `${PREFIX} family` },
    });
    member = await prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: family.id,
        nickname: `${PREFIX} member`,
        birthYearUnknown: true,
      },
    });
  }, 120_000);

  afterAll(async () => {
    await cleanup();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 120_000);

  it("creates contact intake, enforces duplicates/scope, and lists with filters + pagination", async () => {
    const created = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "admin-create-1",
      now: NOW,
      input: {
        type: "correction",
        channel: "email",
        subjectMemberId: member.id,
        targetRefs: [{ resourceType: "member", resourceId: member.id }],
        summary: "  ขอแก้ไขชื่อเล่น  ",
      },
    });
    expect(created).toMatchObject({
      type: "correction",
      requesterKind: "contact",
      requesterUserId: null,
      subjectMemberId: member.id,
      familyId: family.id,
      submittedByUserId: superAdmin.id,
      channel: "email",
      summary: "ขอแก้ไขชื่อเล่น",
      state: "received",
      assignedRole: null,
      requestRevision: 1,
      slaTargetAt: new Date(NOW.getTime() + 168 * HOUR).toISOString(),
    });
    expect(created).not.toHaveProperty("openKey");
    expect(created).not.toHaveProperty("slaPausedAt");
    expect(created).not.toHaveProperty("slaPauseUsed");
    const createdAudits = await prisma.auditEvent.findMany({
      where: {
        action: PRIVACY_REQUEST_AUDIT_ACTIONS.created,
        targetId: created.requestId,
        requestId: "admin-create-1",
      },
    });
    expect(createdAudits).toHaveLength(1);
    expect(JSON.stringify(createdAudits[0]?.changeSummary)).not.toContain("ขอแก้ไขชื่อเล่น");

    await expect(
      createAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: "admin-create-dup",
        now: NOW,
        input: {
          type: "correction",
          channel: "contact",
          subjectMemberId: member.id,
          targetRefs: [{ resourceType: "member", resourceId: member.id }],
        },
      }),
    ).rejects.toMatchObject({ status: 409, code: "PRIVACY_REQUEST_OPEN" });

    const secondFamilyRequest = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "admin-create-2",
      now: new Date(NOW.getTime() + 1000),
      input: {
        type: "deletion",
        channel: "contact",
        subjectMemberId: member.id,
      },
    });
    expect(secondFamilyRequest.subjectMemberId).toBe(member.id);

    const firstAnonymous = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "admin-create-3",
      now: new Date(NOW.getTime() + 2000),
      input: {
        type: "other",
        channel: "email",
        targetRefs: [{ resourceType: "app", resourceId: "x" }],
      },
    });
    const secondAnonymous = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "admin-create-4",
      now: new Date(NOW.getTime() + 3000),
      input: {
        type: "other",
        channel: "email",
        targetRefs: [{ resourceType: "app", resourceId: "x" }],
      },
    });
    expect(secondAnonymous.requestId).not.toBe(firstAnonymous.requestId);

    await expect(
      createAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: "admin-create-missing-member",
        input: {
          type: "other",
          channel: "email",
          subjectMemberId: randomUUID(),
        },
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      createAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: "admin-create-mismatch",
        input: {
          type: "other",
          channel: "email",
          subjectMemberId: member.id,
          familyId: randomUUID(),
        },
      }),
    ).rejects.toMatchObject({ status: 422 });
    await expect(
      createAdminPrivacyRequest({
        db: prisma,
        actor: normalUser,
        requestId: "admin-create-forbidden",
        input: { type: "other", channel: "email" },
      }),
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      listAdminPrivacyRequests({ db: prisma, actor: normalUser, query: {} }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      getAdminPrivacyRequest({ db: prisma, actor: normalUser, requestId: created.requestId }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      getAdminPrivacyRequest({ db: prisma, actor: superAdmin, requestId: "not-a-uuid" }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      getAdminPrivacyRequest({ db: prisma, actor: superAdmin, requestId: randomUUID() }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      getAdminPrivacyRequest({ db: prisma, actor: superAdmin, requestId: created.requestId }),
    ).resolves.toMatchObject({ requestId: created.requestId, assignedRole: null });

    const familyPage1 = await listAdminPrivacyRequests({
      db: prisma,
      actor: superAdmin,
      query: { familyId: family.id, limit: 1 },
    });
    expect(familyPage1.requests).toHaveLength(1);
    expect(familyPage1.pageInfo.hasMore).toBe(true);
    expect(familyPage1.pageInfo.nextCursor).toBeTruthy();
    const familyPage2 = await listAdminPrivacyRequests({
      db: prisma,
      actor: superAdmin,
      query: {
        familyId: family.id,
        limit: 1,
        cursor: familyPage1.pageInfo.nextCursor ?? undefined,
      },
    });
    expect(familyPage2.requests).toHaveLength(1);
    expect(familyPage2.pageInfo.hasMore).toBe(false);
    const ids = new Set([
      ...familyPage1.requests.map((item) => item.requestId),
      ...familyPage2.requests.map((item) => item.requestId),
    ]);
    expect(ids).toEqual(new Set([created.requestId, secondFamilyRequest.requestId]));
    expect(
      await listAdminPrivacyRequests({
        db: prisma,
        actor: superAdmin,
        query: { familyId: family.id, state: "resolved" },
      }),
    ).toEqual({ requests: [], pageInfo: { nextCursor: null, hasMore: false } });
    const contactOnly = await listAdminPrivacyRequests({
      db: prisma,
      actor: superAdmin,
      query: { requesterKind: "contact", type: "other" },
    });
    expect(contactOnly.requests.map((item) => item.requestId)).toEqual(
      expect.arrayContaining([firstAnonymous.requestId, secondAnonymous.requestId]),
    );
  });

  it("runs triage → await-requester (single SLA pause) → start (resume) → resolve with revision/state guards + audit", async () => {
    const created = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "admin-lifecycle-create",
      now: NOW,
      input: {
        type: "access_export",
        channel: "contact",
        subjectMemberId: member.id,
        targetRefs: [{ resourceType: "member", resourceId: member.id }],
      },
    });
    await expect(
      triageAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: created.requestId,
        auditRequestId: "admin-triage-stale",
        input: { expectedRequestRevision: 9 },
      }),
    ).rejects.toMatchObject({ status: 409, code: "REVISION_CONFLICT" });

    const triaged = await triageAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: created.requestId,
      auditRequestId: "admin-triage-1",
      now: new Date(NOW.getTime() + 10 * 60 * 1000),
      input: { expectedRequestRevision: 1 },
    });
    expect(triaged).toMatchObject({
      state: "triage",
      requestRevision: 2,
      assignedRole: "platform_super_admin",
      firstResponseAt: new Date(NOW.getTime() + 10 * 60 * 1000).toISOString(),
    });
    await expect(
      triageAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: created.requestId,
        auditRequestId: "admin-triage-2",
        input: { expectedRequestRevision: 2 },
      }),
    ).rejects.toMatchObject({ status: 409, code: "STATE_CONFLICT" });

    const pauseReason = "รอผู้ขอยืนยันตัวตน";
    const paused = await awaitRequesterAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: created.requestId,
      auditRequestId: "admin-await-1",
      now: new Date(NOW.getTime() + HOUR),
      input: { expectedRequestRevision: 2, reason: `  ${pauseReason}  ` },
    });
    expect(paused).toMatchObject({ state: "awaiting_requester", requestRevision: 3 });
    const pausedRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: created.requestId },
    });
    expect(pausedRow.slaPausedAt?.toISOString()).toBe(new Date(NOW.getTime() + HOUR).toISOString());
    expect(pausedRow.slaPauseUsed).toBe(true);
    expect(pausedRow.slaTargetAt?.toISOString()).toBe(
      new Date(NOW.getTime() + 168 * HOUR).toISOString(),
    );
    const pauseAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { targetId: created.requestId, requestId: "admin-await-1" },
    });
    expect(pauseAudit.reason).toBe(pauseReason);
    expect(pauseAudit.familyId).toBe(family.id);

    const resumed = await startAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: created.requestId,
      auditRequestId: "admin-start-1",
      now: new Date(NOW.getTime() + 3 * HOUR),
      input: { expectedRequestRevision: 3 },
    });
    expect(resumed).toMatchObject({ state: "in_progress", requestRevision: 4 });
    const resumedRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: created.requestId },
    });
    expect(resumedRow.slaPausedAt).toBeNull();
    expect(resumedRow.slaPauseUsed).toBe(true);
    expect(resumedRow.slaTargetAt?.toISOString()).toBe(
      new Date(NOW.getTime() + 170 * HOUR).toISOString(),
    );

    const resolved = await resolveAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: created.requestId,
      auditRequestId: "admin-resolve-1",
      now: new Date(NOW.getTime() + 4 * HOUR),
      input: {
        expectedRequestRevision: 4,
        outcomeCode: "export_ready",
        outcomeSummary: "  พร้อมดาวน์โหลด  ",
      },
    });
    expect(resolved).toMatchObject({
      state: "resolved",
      requestRevision: 5,
      outcomeCode: "export_ready",
      outcomeSummary: "พร้อมดาวน์โหลด",
      resolvedAt: new Date(NOW.getTime() + 4 * HOUR).toISOString(),
    });
    const resolvedRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: created.requestId },
    });
    expect(resolvedRow.openKey).toBeNull();
    const resolveAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { targetId: created.requestId, requestId: "admin-resolve-1" },
    });
    expect(resolveAudit.changeSummary).toMatchObject({
      fromState: "in_progress",
      toState: "resolved",
      outcomeCode: "export_ready",
    });
    expect(JSON.stringify(resolveAudit.changeSummary)).not.toContain("พร้อมดาวน์โหลด");
    expect(
      await prisma.auditEvent.count({
        where: { targetId: created.requestId, action: PRIVACY_REQUEST_AUDIT_ACTIONS.transition },
      }),
    ).toBe(4);

    await expect(
      resolveAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: created.requestId,
        auditRequestId: "admin-resolve-closed",
        input: { expectedRequestRevision: 5, outcomeCode: "again" },
      }),
    ).rejects.toMatchObject({ status: 409, code: "STATE_CONFLICT" });
    await expect(
      rejectAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: created.requestId,
        auditRequestId: "admin-reject-closed",
        input: { expectedRequestRevision: 5, outcomeCode: "late" },
      }),
    ).rejects.toMatchObject({ status: 409, code: "STATE_CONFLICT" });

    const reopened = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "admin-lifecycle-reopen",
      now: new Date(NOW.getTime() + 5 * HOUR),
      input: {
        type: "access_export",
        channel: "contact",
        subjectMemberId: member.id,
        targetRefs: [{ resourceType: "member", resourceId: member.id }],
      },
    });
    expect(reopened.requestId).not.toBe(created.requestId);
    expect(reopened.state).toBe("received");
  });

  it("rejects, withdraws contact requests, blocks admin withdrawal of user requests, and enforces guards", async () => {
    const rejectTarget = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "admin-reject-create",
      now: new Date(NOW.getTime() + 6 * HOUR),
      input: { type: "hide", channel: "email" },
    });
    await expect(
      rejectAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: rejectTarget.requestId,
        auditRequestId: "admin-reject-too-early",
        input: { expectedRequestRevision: 1, outcomeCode: "out_of_scope" },
      }),
    ).rejects.toMatchObject({ status: 409, code: "STATE_CONFLICT" });
    await triageAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: rejectTarget.requestId,
      auditRequestId: "admin-reject-triage",
      now: new Date(NOW.getTime() + 6 * HOUR + 1000),
      input: { expectedRequestRevision: 1 },
    });
    const rejected = await rejectAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: rejectTarget.requestId,
      auditRequestId: "admin-reject-1",
      now: new Date(NOW.getTime() + 6 * HOUR + 2000),
      input: {
        expectedRequestRevision: 2,
        outcomeSummary: "  อยู่นอกขอบเขตที่ให้บริการ  ",
        reason: "out_of_scope",
      },
    });
    expect(rejected).toMatchObject({
      state: "rejected",
      requestRevision: 3,
      outcomeCode: null,
      outcomeSummary: "อยู่นอกขอบเขตที่ให้บริการ",
      resolvedAt: null,
    });
    const rejectedRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: rejectTarget.requestId },
    });
    expect(rejectedRow.openKey).toBeNull();
    const rejectAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { targetId: rejectTarget.requestId, requestId: "admin-reject-1" },
    });
    expect(rejectAudit.reason).toBe("out_of_scope");

    const withdrawTarget = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "admin-withdraw-create",
      now: new Date(NOW.getTime() + 7 * HOUR),
      input: { type: "other", channel: "contact" },
    });
    const withdrawn = await withdrawAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: withdrawTarget.requestId,
      auditRequestId: "admin-withdraw-1",
      now: new Date(NOW.getTime() + 7 * HOUR + 1000),
      input: { expectedRequestRevision: 1 },
    });
    expect(withdrawn).toMatchObject({ state: "withdrawn", requestRevision: 2 });
    const withdrawnRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: withdrawTarget.requestId },
    });
    expect(withdrawnRow.openKey).toBeNull();

    const userRequest = await createOwnPrivacyRequest({
      db: prisma,
      actor: normalUser,
      requestId: "admin-user-request",
      now: new Date(NOW.getTime() + 8 * HOUR),
      input: { type: "other" },
    });
    await expect(
      withdrawAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: userRequest.requestId,
        auditRequestId: "admin-withdraw-user",
        input: { expectedRequestRevision: 1 },
      }),
    ).rejects.toMatchObject({ status: 403 });
    const userRequestRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: userRequest.requestId },
    });
    expect(userRequestRow.state).toBe("received");

    const userList = await listAdminPrivacyRequests({
      db: prisma,
      actor: superAdmin,
      query: { requesterKind: "user" },
    });
    expect(userList.requests.map((item) => item.requestId)).toContain(userRequest.requestId);

    const pauseGuardTarget = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "admin-pause-guard-create",
      now: new Date(NOW.getTime() + 9 * HOUR),
      input: { type: "correction", channel: "contact" },
    });
    await prisma.privacyRequest.update({
      where: { id: pauseGuardTarget.requestId },
      data: { state: "triage", slaPauseUsed: true },
    });
    await expect(
      awaitRequesterAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: pauseGuardTarget.requestId,
        auditRequestId: "admin-pause-guard",
        input: { expectedRequestRevision: 1, reason: "second pause" },
      }),
    ).rejects.toMatchObject({ status: 409, code: "STATE_CONFLICT" });

    const directStartTarget = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "admin-direct-start-create",
      now: new Date(NOW.getTime() + 10 * HOUR),
      input: { type: "consent_withdraw", channel: "contact" },
    });
    await triageAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: directStartTarget.requestId,
      auditRequestId: "admin-direct-start-triage",
      now: new Date(NOW.getTime() + 10 * HOUR + 1000),
      input: { expectedRequestRevision: 1 },
    });
    const started = await startAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: directStartTarget.requestId,
      auditRequestId: "admin-direct-start",
      now: new Date(NOW.getTime() + 10 * HOUR + 2000),
      input: { expectedRequestRevision: 2 },
    });
    expect(started).toMatchObject({ state: "in_progress", requestRevision: 3 });
    const startedRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: directStartTarget.requestId },
    });
    expect(startedRow.slaTargetAt?.toISOString()).toBe(
      new Date(NOW.getTime() + 10 * HOUR + 168 * HOUR).toISOString(),
    );
    await expect(
      rejectAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: directStartTarget.requestId,
        auditRequestId: "admin-direct-start-reject",
        input: { expectedRequestRevision: 3, outcomeCode: "requester_cancelled" },
      }),
    ).resolves.toMatchObject({ state: "rejected", requestRevision: 4 });
  });
});
