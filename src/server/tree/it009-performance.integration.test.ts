import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import type { PrismaClient, User } from "@/generated/prisma/client";
import { buildParentSetKey } from "@/domain/tree/sibling-order";
import {
  buildSyntheticTreeDataset,
  syntheticTreeLayoutInput,
} from "@/domain/tree/tree-performance-dataset";
import { computeTreeLayout } from "@/domain/tree/tree-layout";
import { getPrisma } from "@/server/db/prisma";
import { readFamilyTree } from "@/server/tree/tree-read";

const runPerfTests =
  process.env.RUN_DB_TESTS === "1" &&
  Boolean(process.env.DATABASE_URL) &&
  process.env.RUN_TREE_PERF_TESTS === "1";
const RUN_ID = Date.now().toString(36).slice(-6);
const PREFIX = `it09pf${RUN_ID}`;
const METRIC_ITERATIONS = 12;

function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

function percentile(sortedMs: readonly number[], ratio: number): number {
  if (sortedMs.length === 0) return 0;
  const index = Math.min(sortedMs.length - 1, Math.ceil(sortedMs.length * ratio) - 1);
  return sortedMs[Math.max(0, index)] ?? 0;
}

function roundMs(value: number): number {
  return Math.round(value * 100) / 100;
}

describe.runIf(runPerfTests)("tree read performance dataset (IT-009 performance)", () => {
  let prisma: PrismaClient;

  async function cleanupTestData(): Promise<void> {
    const families = await prisma.family.findMany({
      where: { name: { startsWith: PREFIX } },
      select: { id: true },
    });
    const familyIds = families.map((family) => family.id);
    const users = await prisma.user.findMany({
      where: { username: { startsWith: PREFIX } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);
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
  }

  async function seedSyntheticFamily(memberCount: number): Promise<{
    familyId: string;
    owner: User;
    relationshipCount: number;
    domainComputeMs: number;
  }> {
    const ownerId = randomUUID();
    const username = `${PREFIX}_${memberCount}`;
    await prisma.user.create({
      data: {
        id: ownerId,
        name: username,
        email: `${username}@local.invalid`,
        emailVerified: false,
        username,
        displayUsername: username,
        status: "active",
        accountRevision: 1,
      },
    });
    const owner = await prisma.user.findUniqueOrThrow({ where: { id: ownerId } });
    const family = await prisma.family.create({
      data: { name: `${PREFIX}_${memberCount}`, timezone: "Asia/Bangkok" },
    });
    await prisma.membership.create({
      data: { familyId: family.id, userId: ownerId, roles: ["family_owner"] },
    });
    const dataset = buildSyntheticTreeDataset({
      memberCount,
      generationCount: 10,
      createId: () => randomUUID(),
    });
    const domainStart = performance.now();
    const layoutInput = syntheticTreeLayoutInput(dataset);
    computeTreeLayout(layoutInput);
    const domainComputeMs = performance.now() - domainStart;

    for (const batch of chunk(dataset.members, 400)) {
      await prisma.member.createMany({
        data: batch.map((member, index) => ({
          id: member.id,
          familyId: family.id,
          nickname: `สมาชิก${String(index + 1).padStart(4, "0")}`,
          birthYear: 2500,
          birthYearUnknown: false,
          lifeStatus: "living",
          profileRevision: 1,
          custodyRevision: 1,
          createdAt: member.createdAt,
          updatedAt: member.createdAt,
        })),
      });
    }

    for (const batch of chunk(dataset.relationships, 400)) {
      await prisma.relationship.createMany({
        data: batch.map((relationship) => ({
          id: relationship.id,
          familyId: family.id,
          kind: relationship.kind,
          fromMemberId: relationship.fromMemberId,
          toMemberId: relationship.toMemberId,
          subtype: relationship.subtype,
          activeKey:
            relationship.kind === "partner"
              ? `partner:${relationship.fromMemberId}:${relationship.toMemberId}`
              : `parent_child:${relationship.fromMemberId}:${relationship.toMemberId}`,
          createdAt: relationship.createdAt,
          updatedAt: relationship.createdAt,
        })),
      });
    }

    const siblingOrderRows = dataset.siblingGroups.map((group) => ({
      id: randomUUID(),
      familyId: family.id,
      parentSetKey: buildParentSetKey(group.parentMemberIds),
      orderedChildMemberIds: group.orderedChildMemberIds,
      revision: 1,
    }));
    for (const batch of chunk(siblingOrderRows, 300)) {
      await prisma.siblingOrder.createMany({ data: batch });
    }
    await prisma.treeRoot.create({
      data: {
        familyId: family.id,
        groupId: null,
        scopeKey: "family",
        rootMemberIds: dataset.rootMemberIds,
        updatedByUserId: ownerId,
      },
    });
    return {
      familyId: family.id,
      owner,
      relationshipCount: dataset.relationships.length,
      domainComputeMs,
    };
  }

  it("measures 300- and 1,000-member, 10-generation branch snapshots on the dev DB", async () => {
    prisma = getPrisma();
    await cleanupTestData();
    const recordedMetrics: Array<Record<string, number>> = [];
    try {
      for (const memberCount of [300, 1_000]) {
        const seeded = await seedSyntheticFamily(memberCount);
        const startedCold = performance.now();
        const first = await readFamilyTree({
          db: prisma,
          actor: seeded.owner,
          familyId: seeded.familyId,
          query: { rootContext: "family" },
        });
        const coldMs = performance.now() - startedCold;
        expect(first.context.rootState).toBe("configured");
        expect(first.summary).toMatchObject({
          activeMemberCount: memberCount,
          visibleMemberCount: memberCount,
          hiddenMemberCount: 0,
          relationshipCount: seeded.relationshipCount,
          generationCount: 10,
        });
        expect(first.members).toHaveLength(memberCount);
        expect(first.summary.layout.rowCount).toBe(10);
        expect(new Set(first.members.map((member) => member.memberId)).size).toBe(memberCount);

        const durationsMs: number[] = [];
        let last = first;
        for (let iteration = 0; iteration < METRIC_ITERATIONS; iteration += 1) {
          const started = performance.now();
          last = await readFamilyTree({
            db: prisma,
            actor: seeded.owner,
            familyId: seeded.familyId,
            query: { rootContext: "family" },
          });
          durationsMs.push(performance.now() - started);
        }
        const sorted = [...durationsMs].sort((a, b) => a - b);
        const p50Ms = percentile(sorted, 0.5);
        const p95Ms = percentile(sorted, 0.95);
        const maxMs = sorted[sorted.length - 1] ?? 0;
        const jsonBytes = Buffer.byteLength(JSON.stringify(last), "utf8");
        const metric = {
          memberCount,
          generationCount: last.summary.generationCount,
          visibleMemberCount: last.summary.visibleMemberCount,
          relationshipCount: last.summary.relationshipCount,
          rowCount: last.summary.layout.rowCount,
          layoutWidth: last.summary.layout.width,
          layoutHeight: last.summary.layout.height,
          domainComputeMs: roundMs(seeded.domainComputeMs),
          coldMs: roundMs(coldMs),
          p50Ms: roundMs(p50Ms),
          p95Ms: roundMs(p95Ms),
          maxMs: roundMs(maxMs),
          iterations: METRIC_ITERATIONS,
          jsonBytes,
        };
        console.log(`TREE_PERF_RESULT ${JSON.stringify(metric)}`);
        recordedMetrics.push(metric);
        expect(last.context.rootMemberIds).toHaveLength(2);
      }
      const artifactPath = process.env.TREE_PERF_ARTIFACT_PATH;
      if (artifactPath) {
        fs.mkdirSync(path.dirname(artifactPath), { recursive: true });
        fs.writeFileSync(
          artifactPath,
          `${JSON.stringify(
            {
              measuredAt: new Date().toISOString(),
              environment: "local/dev foundation_dev (Neon)",
              iterationsPerSize: METRIC_ITERATIONS,
              metrics: recordedMetrics,
            },
            null,
            2,
          )}\n`,
          "utf8",
        );
      }
    } finally {
      await cleanupTestData();
      await prisma.$disconnect();
    }
  }, 900_000);
});
