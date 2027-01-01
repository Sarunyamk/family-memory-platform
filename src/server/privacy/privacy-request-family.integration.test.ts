import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Family, Member, PrismaClient, User } from "@/generated/prisma/client";
import { PRIVACY_REQUEST_AUDIT_ACTIONS } from "@/domain/constants/privacy";
import { getPrisma } from "@/server/db/prisma";
import { resetServerEnvCacheForTests } from "@/server/env";
import {
  awaitRequesterAdminPrivacyRequest,
  createAdminPrivacyRequest,
  listAdminPrivacyRequests,
  resolveAdminPrivacyRequest,
  startAdminPrivacyRequest,
} from "./privacy-request-admin";
import {
  createFamilyPrivacyRequest,
  getFamilyPrivacyRequest,
  triageFamilyPrivacyRequest,
  withdrawFamilyPrivacyRequest,
} from "./privacy-request-family";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const PREFIX = `itprivfam_${Date.now().toString(36).slice(-6)}`;
const NOW = new Date("2027-01-01T00:00:00.000Z");
const HOUR = 60 * 60 * 1000;

describe.runIf(runDbTests)("family privacy requests service (integration)", () => {
  let prisma: PrismaClient;
  let superAdmin: User;
  let ownerA: User;
  let editorA: User;
  let viewerA: User;
  let outsider: User;
  let familyA: Family;
  let familyB: Family;
  let memberUnlinked: Member;
  let memberLinked: Member;
  let memberDeleted: Member;
  let memberB: Member;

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

  async function addMembership(
    familyId: string,
    userId: string,
    roles: Array<"family_owner" | "family_editor" | "family_viewer">,
  ): Promise<void> {
    await prisma.membership.create({
      data: { id: randomUUID(), familyId, userId, roles },
    });
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "integration-test-secret-0123456789-abcdef";
    resetServerEnvCacheForTests();
    prisma = getPrisma();
    await cleanup();
    superAdmin = await createUser("sa", true);
    ownerA = await createUser("owner_a");
    editorA = await createUser("editor_a");
    viewerA = await createUser("viewer_a");
    outsider = await createUser("outsider");
    familyA = await prisma.family.create({
      data: { id: randomUUID(), name: `${PREFIX} family A` },
    });
    familyB = await prisma.family.create({
      data: { id: randomUUID(), name: `${PREFIX} family B` },
    });
    await addMembership(familyA.id, ownerA.id, ["family_owner"]);
    await addMembership(familyA.id, editorA.id, ["family_editor"]);
    await addMembership(familyA.id, viewerA.id, ["family_viewer"]);
    await addMembership(familyB.id, ownerA.id, ["family_owner"]);
    memberUnlinked = await prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: familyA.id,
        nickname: `${PREFIX} unlinked`,
        birthYearUnknown: true,
        ownerUserId: null,
      },
    });
    memberLinked = await prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: familyA.id,
        nickname: `${PREFIX} linked`,
        birthYearUnknown: true,
        ownerUserId: ownerA.id,
      },
    });
    memberDeleted = await prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: familyA.id,
        nickname: `${PREFIX} deleted`,
        birthYearUnknown: true,
        ownerUserId: null,
        createdAt: new Date(NOW.getTime() - 1000),
        deletedAt: NOW,
      },
    });
    memberB = await prisma.member.create({
      data: {
        id: randomUUID(),
        familyId: familyB.id,
        nickname: `${PREFIX} member b`,
        birthYearUnknown: true,
        ownerUserId: null,
      },
    });
  }, 120_000);

  afterAll(async () => {
    await cleanup();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 120_000);

  it("creates Member-without-User intake, shares duplicate keys, and enforces family visibility/permissions", async () => {
    const created = await createFamilyPrivacyRequest({
      db: prisma,
      actor: editorA,
      familyId: familyA.id,
      requestId: "family-create-1",
      now: NOW,
      input: {
        memberId: memberUnlinked.id,
        type: "correction",
        targetRefs: [{ resourceType: "member", resourceId: memberUnlinked.id }],
        summary: "  ขอแก้ไขชื่อเล่น  ",
      },
    });
    expect(created).toMatchObject({
      type: "correction",
      requesterKind: "member_without_user",
      requesterUserId: null,
      subjectMemberId: memberUnlinked.id,
      familyId: familyA.id,
      submittedByUserId: editorA.id,
      channel: "in_app_family",
      summary: "ขอแก้ไขชื่อเล่น",
      state: "received",
      requestRevision: 1,
      slaTargetAt: new Date(NOW.getTime() + 168 * HOUR).toISOString(),
    });
    expect(created).not.toHaveProperty("assignedRole");
    expect(created).not.toHaveProperty("openKey");
    expect(created).not.toHaveProperty("slaPausedAt");
    expect(created).not.toHaveProperty("slaPauseUsed");
    const createdRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: created.requestId },
    });
    expect(createdRow.assignedRole).toBeNull();
    expect(createdRow.openKey).toBe(
      `member:${memberUnlinked.id}:correction:member:${memberUnlinked.id}`,
    );
    const createdAudits = await prisma.auditEvent.findMany({
      where: {
        action: PRIVACY_REQUEST_AUDIT_ACTIONS.created,
        targetId: created.requestId,
        requestId: "family-create-1",
      },
    });
    expect(createdAudits).toHaveLength(1);
    expect(createdAudits[0]).toMatchObject({
      actorUserId: editorA.id,
      actorRoleSummary: "family_editor",
      familyId: familyA.id,
    });
    expect(JSON.stringify(createdAudits[0]?.changeSummary)).not.toContain("ขอแก้ไขชื่อเล่น");

    await expect(
      createFamilyPrivacyRequest({
        db: prisma,
        actor: ownerA,
        familyId: familyA.id,
        requestId: "family-create-dup",
        input: {
          memberId: memberUnlinked.id,
          type: "correction",
          targetRefs: [{ resourceType: "member", resourceId: memberUnlinked.id }],
        },
      }),
    ).rejects.toMatchObject({ status: 409, code: "PRIVACY_REQUEST_OPEN" });
    await expect(
      createAdminPrivacyRequest({
        db: prisma,
        actor: superAdmin,
        requestId: "family-create-dup-admin",
        input: {
          type: "correction",
          channel: "email",
          subjectMemberId: memberUnlinked.id,
          targetRefs: [{ resourceType: "member", resourceId: memberUnlinked.id }],
        },
      }),
    ).rejects.toMatchObject({ status: 409, code: "PRIVACY_REQUEST_OPEN" });

    const adminContact = await createAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: "family-admin-contact",
      now: new Date(NOW.getTime() + 500),
      input: { type: "other", channel: "email", subjectMemberId: memberUnlinked.id },
    });
    await expect(
      getFamilyPrivacyRequest({
        db: prisma,
        actor: editorA,
        familyId: familyA.id,
        requestId: adminContact.requestId,
      }),
    ).rejects.toMatchObject({ status: 404 });

    const distinctType = await createFamilyPrivacyRequest({
      db: prisma,
      actor: ownerA,
      familyId: familyA.id,
      requestId: "family-create-2",
      now: new Date(NOW.getTime() + 1000),
      input: { memberId: memberUnlinked.id, type: "deletion" },
    });
    expect(distinctType.requestId).not.toBe(created.requestId);

    await expect(
      createFamilyPrivacyRequest({
        db: prisma,
        actor: viewerA,
        familyId: familyA.id,
        requestId: "family-create-viewer",
        input: { memberId: memberUnlinked.id, type: "hide" },
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      createFamilyPrivacyRequest({
        db: prisma,
        actor: outsider,
        familyId: familyA.id,
        requestId: "family-create-outsider",
        input: { memberId: memberUnlinked.id, type: "hide" },
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      createFamilyPrivacyRequest({
        db: prisma,
        actor: editorA,
        familyId: familyA.id,
        requestId: "family-create-linked",
        input: { memberId: memberLinked.id, type: "hide" },
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      createFamilyPrivacyRequest({
        db: prisma,
        actor: editorA,
        familyId: familyA.id,
        requestId: "family-create-deleted",
        input: { memberId: memberDeleted.id, type: "hide" },
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      createFamilyPrivacyRequest({
        db: prisma,
        actor: editorA,
        familyId: familyA.id,
        requestId: "family-create-other-member",
        input: { memberId: memberB.id, type: "hide" },
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      createFamilyPrivacyRequest({
        db: prisma,
        actor: editorA,
        familyId: familyA.id,
        requestId: "family-create-missing-member",
        input: { memberId: randomUUID(), type: "hide" },
      }),
    ).rejects.toMatchObject({ status: 404 });

    const detail = await getFamilyPrivacyRequest({
      db: prisma,
      actor: editorA,
      familyId: familyA.id,
      requestId: created.requestId,
    });
    expect(detail).toMatchObject({ requestId: created.requestId, state: "received" });
    expect(detail).not.toHaveProperty("assignedRole");
    await expect(
      getFamilyPrivacyRequest({
        db: prisma,
        actor: viewerA,
        familyId: familyA.id,
        requestId: created.requestId,
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      getFamilyPrivacyRequest({
        db: prisma,
        actor: outsider,
        familyId: familyA.id,
        requestId: created.requestId,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      getFamilyPrivacyRequest({
        db: prisma,
        actor: editorA,
        familyId: familyA.id,
        requestId: "not-a-uuid",
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      getFamilyPrivacyRequest({
        db: prisma,
        actor: ownerA,
        familyId: familyB.id,
        requestId: created.requestId,
      }),
    ).rejects.toMatchObject({ status: 404 });

    const adminList = await listAdminPrivacyRequests({
      db: prisma,
      actor: superAdmin,
      query: { familyId: familyA.id, requesterKind: "member_without_user" },
    });
    expect(adminList.requests.map((item) => item.requestId)).toEqual(
      expect.arrayContaining([created.requestId, distinctType.requestId]),
    );
    expect(
      adminList.requests.find((item) => item.requestId === created.requestId)?.assignedRole,
    ).toBeNull();
  });

  it("lets FO/Editor triage and SA continue the lifecycle, with SLA pause/resume and closed-state guards", async () => {
    const created = await createFamilyPrivacyRequest({
      db: prisma,
      actor: editorA,
      familyId: familyA.id,
      requestId: "family-lifecycle-create",
      now: NOW,
      input: {
        memberId: memberUnlinked.id,
        type: "access_export",
        targetRefs: [{ resourceType: "member", resourceId: memberUnlinked.id }],
      },
    });
    await expect(
      triageFamilyPrivacyRequest({
        db: prisma,
        actor: viewerA,
        familyId: familyA.id,
        requestId: created.requestId,
        auditRequestId: "family-triage-viewer",
        input: { expectedRequestRevision: 1 },
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      triageFamilyPrivacyRequest({
        db: prisma,
        actor: outsider,
        familyId: familyA.id,
        requestId: created.requestId,
        auditRequestId: "family-triage-outsider",
        input: { expectedRequestRevision: 1 },
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      triageFamilyPrivacyRequest({
        db: prisma,
        actor: editorA,
        familyId: familyA.id,
        requestId: created.requestId,
        auditRequestId: "family-triage-stale",
        input: { expectedRequestRevision: 9 },
      }),
    ).rejects.toMatchObject({ status: 409, code: "REVISION_CONFLICT" });

    const triaged = await triageFamilyPrivacyRequest({
      db: prisma,
      actor: editorA,
      familyId: familyA.id,
      requestId: created.requestId,
      auditRequestId: "family-triage-1",
      now: new Date(NOW.getTime() + 10 * 60 * 1000),
      input: { expectedRequestRevision: 1 },
    });
    expect(triaged).toMatchObject({
      state: "triage",
      requestRevision: 2,
      firstResponseAt: new Date(NOW.getTime() + 10 * 60 * 1000).toISOString(),
    });
    expect(triaged).not.toHaveProperty("assignedRole");
    const triagedRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: created.requestId },
    });
    expect(triagedRow.assignedRole).toBe("family_editor");
    const triageAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { targetId: created.requestId, requestId: "family-triage-1" },
    });
    expect(triageAudit).toMatchObject({
      actorUserId: editorA.id,
      actorRoleSummary: "family_editor",
      familyId: familyA.id,
    });
    await expect(
      triageFamilyPrivacyRequest({
        db: prisma,
        actor: ownerA,
        familyId: familyA.id,
        requestId: created.requestId,
        auditRequestId: "family-triage-again",
        input: { expectedRequestRevision: 2 },
      }),
    ).rejects.toMatchObject({ status: 409, code: "STATE_CONFLICT" });

    const paused = await awaitRequesterAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: created.requestId,
      auditRequestId: "family-admin-await",
      now: new Date(NOW.getTime() + HOUR),
      input: { expectedRequestRevision: 2, reason: "รอผู้ยืนยันตัวตน" },
    });
    expect(paused).toMatchObject({
      state: "awaiting_requester",
      requestRevision: 3,
      assignedRole: "family_editor",
    });
    const resumed = await startAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: created.requestId,
      auditRequestId: "family-admin-start",
      now: new Date(NOW.getTime() + 3 * HOUR),
      input: { expectedRequestRevision: 3 },
    });
    expect(resumed).toMatchObject({ state: "in_progress", requestRevision: 4 });
    const resolved = await resolveAdminPrivacyRequest({
      db: prisma,
      actor: superAdmin,
      requestId: created.requestId,
      auditRequestId: "family-admin-resolve",
      now: new Date(NOW.getTime() + 4 * HOUR),
      input: {
        expectedRequestRevision: 4,
        outcomeCode: "export_ready",
        outcomeSummary: "พร้อมสำหรับ FO/Editor",
      },
    });
    expect(resolved).toMatchObject({ state: "resolved", requestRevision: 5 });
    const familyDetail = await getFamilyPrivacyRequest({
      db: prisma,
      actor: editorA,
      familyId: familyA.id,
      requestId: created.requestId,
    });
    expect(familyDetail).toMatchObject({
      state: "resolved",
      requestRevision: 5,
      outcomeCode: "export_ready",
      outcomeSummary: "พร้อมสำหรับ FO/Editor",
    });
    expect(familyDetail).not.toHaveProperty("assignedRole");
    await expect(
      withdrawFamilyPrivacyRequest({
        db: prisma,
        actor: editorA,
        familyId: familyA.id,
        requestId: created.requestId,
        auditRequestId: "family-withdraw-closed",
        input: { expectedRequestRevision: 5 },
      }),
    ).rejects.toMatchObject({ status: 409, code: "STATE_CONFLICT" });
  });

  it("lets FO/Editor withdraw Member requests from open states with revision/ownership guards and audit", async () => {
    const created = await createFamilyPrivacyRequest({
      db: prisma,
      actor: editorA,
      familyId: familyA.id,
      requestId: "family-withdraw-create",
      now: NOW,
      input: { memberId: memberUnlinked.id, type: "hide" },
    });
    await expect(
      withdrawFamilyPrivacyRequest({
        db: prisma,
        actor: viewerA,
        familyId: familyA.id,
        requestId: created.requestId,
        auditRequestId: "family-withdraw-viewer",
        input: { expectedRequestRevision: 1 },
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      withdrawFamilyPrivacyRequest({
        db: prisma,
        actor: editorA,
        familyId: familyA.id,
        requestId: created.requestId,
        auditRequestId: "family-withdraw-stale",
        input: { expectedRequestRevision: 9 },
      }),
    ).rejects.toMatchObject({ status: 409, code: "REVISION_CONFLICT" });

    const withdrawn = await withdrawFamilyPrivacyRequest({
      db: prisma,
      actor: editorA,
      familyId: familyA.id,
      requestId: created.requestId,
      auditRequestId: "family-withdraw-1",
      now: new Date(NOW.getTime() + 2000),
      input: { expectedRequestRevision: 1 },
    });
    expect(withdrawn).toMatchObject({ state: "withdrawn", requestRevision: 2 });
    const withdrawnRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: created.requestId },
    });
    expect(withdrawnRow.openKey).toBeNull();
    const withdrawAudit = await prisma.auditEvent.findFirstOrThrow({
      where: { targetId: created.requestId, requestId: "family-withdraw-1" },
    });
    expect(withdrawAudit).toMatchObject({
      actorUserId: editorA.id,
      actorRoleSummary: "family_editor",
      familyId: familyA.id,
    });
    await expect(
      withdrawFamilyPrivacyRequest({
        db: prisma,
        actor: ownerA,
        familyId: familyA.id,
        requestId: created.requestId,
        auditRequestId: "family-withdraw-closed",
        input: { expectedRequestRevision: 2 },
      }),
    ).rejects.toMatchObject({ status: 409, code: "STATE_CONFLICT" });

    const reopened = await createFamilyPrivacyRequest({
      db: prisma,
      actor: ownerA,
      familyId: familyA.id,
      requestId: "family-withdraw-reopen",
      now: new Date(NOW.getTime() + 3000),
      input: { memberId: memberUnlinked.id, type: "hide" },
    });
    expect(reopened.requestId).not.toBe(created.requestId);
    const ownerTriaged = await triageFamilyPrivacyRequest({
      db: prisma,
      actor: ownerA,
      familyId: familyA.id,
      requestId: reopened.requestId,
      auditRequestId: "family-owner-triage",
      now: new Date(NOW.getTime() + 4000),
      input: { expectedRequestRevision: 1 },
    });
    expect(ownerTriaged).toMatchObject({ state: "triage", requestRevision: 2 });
    const ownerTriagedRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: reopened.requestId },
    });
    expect(ownerTriagedRow.assignedRole).toBe("family_owner");
    const editorWithdrawn = await withdrawFamilyPrivacyRequest({
      db: prisma,
      actor: editorA,
      familyId: familyA.id,
      requestId: reopened.requestId,
      auditRequestId: "family-editor-withdraw-other-submitter",
      now: new Date(NOW.getTime() + 5000),
      input: { expectedRequestRevision: 2 },
    });
    expect(editorWithdrawn).toMatchObject({ state: "withdrawn", requestRevision: 3 });
    const reopenedRow = await prisma.privacyRequest.findUniqueOrThrow({
      where: { id: reopened.requestId },
    });
    expect(reopenedRow.openKey).toBeNull();
  });
});
