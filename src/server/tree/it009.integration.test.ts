import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { GET as readTreeRoute } from "@/app/api/families/[familyId]/tree/route";
import { buildParentSetKey } from "@/domain/tree/sibling-order";
import { resetAuthCacheForTests } from "@/server/auth/config";
import { handleAuthRequest } from "@/server/auth/handler";
import { getPrisma } from "@/server/db/prisma";
import { applyTestCsrfHeaders } from "@/server/http/csrf-test-headers";
import { resetServerEnvCacheForTests } from "@/server/env";

const runDbTests = process.env.RUN_DB_TESTS === "1" && Boolean(process.env.DATABASE_URL);
const BASE = "http://localhost:3000";
const TEST_SECRET = "integration-test-secret-0123456789-abcdef";
const TEST_PASSPHRASE = "TreeReadTest2026!";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `it09${RUN_ID}`;

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `198.51.107.${((ipCounter - 1) % 200) + 1}`;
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

type TreeMember = {
  memberId: string;
  nickname: string;
  alias: string | null;
  birthYear: number | null;
  birthYearUnknown: boolean;
  deathYear: number | null;
  lifeStatus: string;
  displayImage: { source: string; mediaId: string | null };
  portrait: { mediaId: string | null; placeholder: boolean; reason: string | null } | null;
  cardImage: { mediaId: string | null; placeholder: boolean; reason: string | null } | null;
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  generationConflict: boolean;
  profileRevision: number;
  position: { x: number; y: number };
};

type TreeRelationship = {
  relationshipId: string;
  kind: string;
  fromMemberId: string;
  toMemberId: string;
  subtype: string;
  roleLabel: string | null;
  startedYear: number | null;
  endedYear: number | null;
};

type TreeData = {
  familyId: string;
  treeRevision: number;
  context: {
    rootContext: string;
    groupContext: string | null;
    groupName: string | null;
    rootState: string;
    rootMemberIds: string[];
  };
  summary: {
    activeMemberCount: number;
    visibleMemberCount: number;
    hiddenMemberCount: number;
    relationshipCount: number;
    generationCount: number;
    layout: {
      width: number;
      height: number;
      cardWidth: number;
      cardHeight: number;
      columnGap: number;
      rowGap: number;
      padding: number;
      rowCount: number;
      columnCount: number;
    };
  };
  members: TreeMember[];
  relationships: TreeRelationship[];
};

function getTree(
  cookie: string | null,
  familyId: string,
  query = "",
): Promise<{ response: Response; envelope: Envelope<TreeData> }> {
  const headers = new Headers();
  if (cookie) headers.set("cookie", cookie);
  headers.set("x-forwarded-for", nextIp());
  const request = new Request(`${BASE}/api/families/${familyId}/tree${query ? `?${query}` : ""}`, {
    method: "GET",
    headers,
  });
  return readTreeRoute(request, { params: Promise.resolve({ familyId }) }).then(
    async (response) => ({
      response,
      envelope: (await response.json()) as Envelope<TreeData>,
    }),
  );
}

describe.runIf(runDbTests)("tree read and shared layout API (IT-009 integration)", () => {
  let prisma: PrismaClient;
  let ownerId = "";
  let viewerId = "";
  let outsiderId = "";
  let ownerCookie = "";
  let viewerCookie = "";
  let outsiderCookie = "";
  let familyAId = "";
  let familyBId = "";
  let familyNoRootId = "";
  let groupAId = "";
  let groupAEmptyId = "";
  let groupBId = "";
  let root1Id = "";
  let root2Id = "";
  let child1Id = "";
  let child2Id = "";
  let partner1Id = "";
  let grandchild1Id = "";
  let disconnectedId = "";
  let bRootId = "";
  let bChildId = "";
  let noRootMemberId = "";

  async function createCredentialUser(username: string): Promise<string> {
    const passwordHash = await hashPassword(TEST_PASSPHRASE);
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
    const headers = new Headers({
      origin: BASE,
      "content-type": "application/json",
      "x-forwarded-for": nextIp(),
    });
    applyTestCsrfHeaders(headers, "POST");
    const request = new Request(`${BASE}/api/auth/sign-in/username`, {
      method: "POST",
      headers,
      body: JSON.stringify({ username, password: TEST_PASSPHRASE, rememberMe: false }),
    });
    const response = await handleAuthRequest(request);
    expect(response.status).toBe(200);
    const cookie = response.headers.getSetCookie().find((item) => item.startsWith("or_session="));
    if (!cookie) throw new Error("Expected or_session cookie");
    return cookie.split(";")[0] ?? "";
  }

  async function createFamilyDirect(name: string, ownerUserId: string): Promise<string> {
    const family = await prisma.family.create({ data: { name, timezone: "Asia/Bangkok" } });
    await prisma.membership.create({
      data: { familyId: family.id, userId: ownerUserId, roles: ["family_owner"] },
    });
    return family.id;
  }

  async function createMemberDirect(
    familyId: string,
    nickname: string,
    birthYear: number,
    createdAtOffsetSeconds = 0,
  ): Promise<string> {
    const createdAt = new Date(Date.UTC(2026, 0, 1) + createdAtOffsetSeconds * 1000);
    const member = await prisma.member.create({
      data: {
        familyId,
        nickname,
        birthYear,
        birthYearUnknown: false,
        lifeStatus: "living",
        createdAt,
        updatedAt: createdAt,
      },
      select: { id: true },
    });
    return member.id;
  }

  async function createRelationshipDirect(
    familyId: string,
    kind: "parent_child" | "partner",
    fromMemberId: string,
    toMemberId: string,
    subtype: "biological" | "married",
    offsetSeconds = 0,
  ): Promise<string> {
    const createdAt = new Date(Date.UTC(2026, 0, 2) + offsetSeconds * 1000);
    let from = fromMemberId;
    let to = toMemberId;
    if (kind === "partner" && from > to) {
      from = toMemberId;
      to = fromMemberId;
    }
    const activeKey = kind === "partner" ? `partner:${from}:${to}` : `parent_child:${from}:${to}`;
    const relationship = await prisma.relationship.create({
      data: {
        familyId,
        kind,
        fromMemberId: from,
        toMemberId: to,
        subtype,
        activeKey,
        createdAt,
        updatedAt: createdAt,
      },
      select: { id: true },
    });
    return relationship.id;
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
      await prisma.treeRoot.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.siblingOrder.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.relationship.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.member.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.group.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.invitation.deleteMany({ where: { familyId: { in: familyIds } } });
      await prisma.capabilityOverride.deleteMany({ where: { familyId: { in: familyIds } } });
    }
    if (userIds.length > 0) {
      await prisma.membership.deleteMany({ where: { userId: { in: userIds } } });
    }
    if (familyIds.length > 0) {
      await prisma.family.deleteMany({ where: { id: { in: familyIds } } });
    }
    if (userIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.rateLimit.deleteMany({ where: { key: { contains: "198.51.107." } } });
  }

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = BASE;
    process.env.BETTER_AUTH_SECRET = TEST_SECRET;
    delete process.env.SYSTEM_STORAGE_CAP_BYTES;
    resetServerEnvCacheForTests();
    resetAuthCacheForTests();
    prisma = getPrisma();
    await cleanupTestData();

    ownerId = await createCredentialUser(`${PREFIX}_owner`);
    viewerId = await createCredentialUser(`${PREFIX}_viewer`);
    outsiderId = await createCredentialUser(`${PREFIX}_outsider`);
    familyAId = await createFamilyDirect(`${PREFIX} Family A`, ownerId);
    familyBId = await createFamilyDirect(`${PREFIX} Family B`, outsiderId);
    familyNoRootId = await createFamilyDirect(`${PREFIX} Family No Root`, ownerId);
    await prisma.membership.create({
      data: { familyId: familyAId, userId: viewerId, roles: ["family_viewer"] },
    });
    const groupA = await prisma.group.create({
      data: { familyId: familyAId, name: `${PREFIX} Group A` },
    });
    groupAId = groupA.id;
    const groupAEmpty = await prisma.group.create({
      data: { familyId: familyAId, name: `${PREFIX} Group Empty` },
    });
    groupAEmptyId = groupAEmpty.id;
    const groupB = await prisma.group.create({
      data: { familyId: familyBId, name: `${PREFIX} Group B` },
    });
    groupBId = groupB.id;

    root1Id = await createMemberDirect(familyAId, "ปู่สมชาย", 2480, 1);
    root2Id = await createMemberDirect(familyAId, "ย่าสมศรี", 2482, 2);
    child1Id = await createMemberDirect(familyAId, "พ่อสมปอง", 2505, 3);
    child2Id = await createMemberDirect(familyAId, "น้าสมหญิง", 2508, 4);
    partner1Id = await createMemberDirect(familyAId, "ยายสมใจ", 2507, 5);
    grandchild1Id = await createMemberDirect(familyAId, "หลานสมหวัง", 2530, 6);
    disconnectedId = await createMemberDirect(familyAId, "คนนอกสาย", 2490, 7);

    let relOffset = 0;
    const nextRel = (): number => {
      relOffset += 1;
      return relOffset;
    };
    await createRelationshipDirect(familyAId, "partner", root1Id, root2Id, "married", nextRel());
    await createRelationshipDirect(
      familyAId,
      "parent_child",
      root1Id,
      child1Id,
      "biological",
      nextRel(),
    );
    await createRelationshipDirect(
      familyAId,
      "parent_child",
      root2Id,
      child1Id,
      "biological",
      nextRel(),
    );
    await createRelationshipDirect(
      familyAId,
      "parent_child",
      root1Id,
      child2Id,
      "biological",
      nextRel(),
    );
    await createRelationshipDirect(
      familyAId,
      "parent_child",
      root2Id,
      child2Id,
      "biological",
      nextRel(),
    );
    await createRelationshipDirect(
      familyAId,
      "partner",
      child1Id,
      partner1Id,
      "married",
      nextRel(),
    );
    await createRelationshipDirect(
      familyAId,
      "parent_child",
      child1Id,
      grandchild1Id,
      "biological",
      nextRel(),
    );
    await createRelationshipDirect(
      familyAId,
      "parent_child",
      partner1Id,
      grandchild1Id,
      "biological",
      nextRel(),
    );

    const rootParentSetKey = buildParentSetKey([root1Id, root2Id]);
    await prisma.siblingOrder.create({
      data: {
        familyId: familyAId,
        parentSetKey: rootParentSetKey,
        orderedChildMemberIds: [child2Id, child1Id],
        revision: 1,
      },
    });
    await prisma.treeRoot.create({
      data: {
        familyId: familyAId,
        groupId: null,
        scopeKey: "family",
        rootMemberIds: [root1Id, root2Id],
        updatedByUserId: ownerId,
      },
    });
    await prisma.treeRoot.create({
      data: {
        familyId: familyAId,
        groupId: groupAId,
        scopeKey: `group:${groupAId}`,
        rootMemberIds: [child1Id],
        updatedByUserId: ownerId,
      },
    });

    bRootId = await createMemberDirect(familyBId, "เจ้าบ้านอีกครอบครัว", 2495, 8);
    bChildId = await createMemberDirect(familyBId, "ลูกบ้านอื่น", 2520, 9);
    await createRelationshipDirect(familyBId, "parent_child", bRootId, bChildId, "biological", 20);
    await prisma.treeRoot.create({
      data: {
        familyId: familyBId,
        groupId: null,
        scopeKey: "family",
        rootMemberIds: [bRootId],
        updatedByUserId: outsiderId,
      },
    });

    noRootMemberId = await createMemberDirect(familyNoRootId, "ยังไม่ตั้งจุดเริ่มต้น", 2500, 10);

    ownerCookie = await signIn(`${PREFIX}_owner`);
    viewerCookie = await signIn(`${PREFIX}_viewer`);
    outsiderCookie = await signIn(`${PREFIX}_outsider`);
  }, 300_000);

  afterAll(async () => {
    await cleanupTestData();
    resetAuthCacheForTests();
    resetServerEnvCacheForTests();
    await prisma.$disconnect();
  }, 300_000);

  it("returns the canonical family branch with shared layout, sibling order, and safe projection", async () => {
    const familyBefore = await prisma.family.findUniqueOrThrow({
      where: { id: familyAId },
      select: { treeRevision: true },
    });
    const viewerRead = await getTree(viewerCookie, familyAId);
    expect(viewerRead.response.status).toBe(200);
    expect(viewerRead.response.headers.get("cache-control")).toBe("no-store");
    const data = viewerRead.envelope.data;
    if (!data) throw new Error("Missing tree data");
    expect(data.familyId).toBe(familyAId);
    expect(data.treeRevision).toBe(familyBefore.treeRevision);
    expect(data.context).toEqual({
      rootContext: "family",
      groupContext: null,
      groupName: null,
      rootState: "configured",
      rootMemberIds: [root1Id, root2Id],
    });
    expect(data.summary).toMatchObject({
      activeMemberCount: 7,
      visibleMemberCount: 6,
      hiddenMemberCount: 1,
      relationshipCount: 8,
      generationCount: 3,
    });
    expect(data.summary.layout.rowCount).toBe(3);
    expect(data.summary.layout.width).toBeGreaterThan(0);
    expect(data.summary.layout.height).toBeGreaterThan(0);
    expect(data.members).toHaveLength(6);
    const visibleIds = new Set(data.members.map((member) => member.memberId));
    expect([...visibleIds].sort()).toEqual(
      [root1Id, root2Id, child1Id, child2Id, partner1Id, grandchild1Id].sort(),
    );
    expect(visibleIds.has(disconnectedId)).toBe(false);
    expect(data.relationships).toHaveLength(8);
    for (const member of data.members) {
      expect(member.displayImage).toEqual({ source: "placeholder", mediaId: null });
      expect(member.portrait).toBeNull();
      expect(member.cardImage).toBeNull();
      expect(Number.isFinite(member.position.x)).toBe(true);
      expect(Number.isFinite(member.position.y)).toBe(true);
    }
    const byId = new Map(data.members.map((member) => [member.memberId, member]));
    expect(byId.get(child2Id)?.position.x).toBeLessThan(byId.get(child1Id)?.position.x ?? 0);
    expect(byId.get(root1Id)?.position.y).toBeLessThan(byId.get(child1Id)?.position.y ?? 0);
    expect(byId.get(child1Id)?.position.y).toBeLessThan(byId.get(grandchild1Id)?.position.y ?? 0);
    expect(
      data.relationships.filter((rel) => rel.kind === "partner" && rel.subtype === "married"),
    ).toHaveLength(2);
    expect(data.relationships.filter((rel) => rel.kind === "parent_child")).toHaveLength(6);
    const serialized = JSON.stringify(data);
    expect(serialized).not.toMatch(
      /email|ownerUserId|custodianUserId|createdByUserId|partner1@|it09|signedUrl|uploadUrl|password/i,
    );

    const ownerRead = await getTree(ownerCookie, familyAId);
    expect(ownerRead.response.status).toBe(200);
    expect(
      ownerRead.envelope.data?.members.map((member) => ({
        memberId: member.memberId,
        position: member.position,
      })),
    ).toEqual(
      data.members.map((member) => ({ memberId: member.memberId, position: member.position })),
    );

    const crossFamily = await getTree(ownerCookie, familyBId);
    expect(crossFamily.response.status).toBe(404);
    expect(crossFamily.envelope.error?.code).toBe("NOT_FOUND_OR_NO_ACCESS");
    const outsiderRead = await getTree(outsiderCookie, familyAId);
    expect(outsiderRead.response.status).toBe(404);

    // Two Families can each keep their own scopeKey='family' root row.
    const familyBRead = await getTree(outsiderCookie, familyBId);
    expect(familyBRead.response.status).toBe(200);
    expect(familyBRead.envelope.data?.context.rootMemberIds).toEqual([bRootId]);
    expect(familyBRead.envelope.data?.members.map((member) => member.memberId)).toEqual([
      bRootId,
      bChildId,
    ]);
  }, 180_000);

  it("supports group context, unset roots, and strict query/auth validation", async () => {
    const groupRead = await getTree(
      viewerCookie,
      familyAId,
      `rootContext=group&groupContext=${groupAId}`,
    );
    expect(groupRead.response.status).toBe(200);
    const groupData = groupRead.envelope.data;
    if (!groupData) throw new Error("Missing group tree data");
    expect(groupData.context).toEqual({
      rootContext: "group",
      groupContext: groupAId,
      groupName: `${PREFIX} Group A`,
      rootState: "configured",
      rootMemberIds: [child1Id],
    });
    expect(groupData.summary).toMatchObject({
      activeMemberCount: 7,
      visibleMemberCount: 3,
      hiddenMemberCount: 4,
      relationshipCount: 3,
      generationCount: 2,
    });
    expect(groupData.members.map((member) => member.memberId).sort()).toEqual(
      [child1Id, partner1Id, grandchild1Id].sort(),
    );
    expect(groupData.members.some((member) => member.memberId === root1Id)).toBe(false);
    expect(groupData.members.some((member) => member.memberId === child2Id)).toBe(false);

    const emptyGroupRead = await getTree(
      viewerCookie,
      familyAId,
      `rootContext=group&groupContext=${groupAEmptyId}`,
    );
    expect(emptyGroupRead.response.status).toBe(200);
    expect(emptyGroupRead.envelope.data?.context).toMatchObject({
      rootContext: "group",
      groupContext: groupAEmptyId,
      groupName: `${PREFIX} Group Empty`,
      rootState: "unset",
      rootMemberIds: [],
    });
    expect(emptyGroupRead.envelope.data?.members).toEqual([]);
    expect(emptyGroupRead.envelope.data?.relationships).toEqual([]);
    expect(emptyGroupRead.envelope.data?.summary).toMatchObject({
      activeMemberCount: 7,
      visibleMemberCount: 0,
      hiddenMemberCount: 7,
      relationshipCount: 0,
      generationCount: 0,
    });
    expect(emptyGroupRead.envelope.data?.summary.layout.width).toBe(0);
    expect(emptyGroupRead.envelope.data?.summary.layout.height).toBe(0);

    const noRootRead = await getTree(ownerCookie, familyNoRootId);
    expect(noRootRead.response.status).toBe(200);
    expect(noRootRead.envelope.data?.context.rootState).toBe("unset");
    expect(noRootRead.envelope.data?.summary).toMatchObject({
      activeMemberCount: 1,
      visibleMemberCount: 0,
      hiddenMemberCount: 1,
    });
    expect(noRootRead.envelope.data?.summary.layout.rowCount).toBe(0);
    expect(noRootMemberId).toBeTruthy();

    const missingGroup = await getTree(viewerCookie, familyAId, "rootContext=group");
    expect(missingGroup.response.status).toBe(422);
    expect(missingGroup.envelope.error?.fieldErrors).toEqual(
      expect.arrayContaining([{ field: "groupContext", code: "INVALID_VALUE" }]),
    );
    const groupWithoutContext = await getTree(viewerCookie, familyAId, `groupContext=${groupAId}`);
    expect(groupWithoutContext.response.status).toBe(422);
    const invalidGroup = await getTree(
      viewerCookie,
      familyAId,
      "rootContext=group&groupContext=not-a-uuid",
    );
    expect(invalidGroup.response.status).toBe(422);
    const unknownGroup = await getTree(
      viewerCookie,
      familyAId,
      `rootContext=group&groupContext=${randomUUID()}`,
    );
    expect(unknownGroup.response.status).toBe(404);
    const crossFamilyGroup = await getTree(
      ownerCookie,
      familyAId,
      `rootContext=group&groupContext=${groupBId}`,
    );
    expect(crossFamilyGroup.response.status).toBe(404);
    expect(crossFamilyGroup.envelope.error?.code).toBe("NOT_FOUND_OR_NO_ACCESS");
    const cursorQuery = await getTree(viewerCookie, familyAId, "cursor=opaque");
    expect(cursorQuery.response.status).toBe(422);
    expect(cursorQuery.envelope.error?.fieldErrors).toEqual(
      expect.arrayContaining([{ field: "cursor", code: "UNKNOWN_FIELD" }]),
    );
    const anonymous = await getTree(null, familyAId);
    expect(anonymous.response.status).toBe(401);
    expect(anonymous.envelope.error?.code).toBe("UNAUTHENTICATED");
  }, 180_000);
});
