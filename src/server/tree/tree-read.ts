import type { MemberLifeStatus } from "@/domain/constants/members";
import type { RelationshipKind, RelationshipSubtype } from "@/domain/constants/relationships";
import {
  TREE_ROOT_SCOPE_KEY_FAMILY,
  treeRootScopeKeyForGroup,
  type TreeRootState,
} from "@/domain/constants/tree";
import type { ReadTreeQuery, TreeReadRootContext } from "@/domain/schemas/tree";
import { computeTreeLayout, type TreeLayoutMetrics } from "@/domain/tree/tree-layout";
import { isUuid } from "@/lib/validation/is-uuid";
import type { PrismaClient, User } from "@/generated/prisma/client";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { requireFamilyReadAccess } from "@/server/members/member-access";
import { generationForMember, loadActiveFamilyGraph } from "@/server/members/member-graph";
import {
  loadMediaStateMap,
  projectMemberImage,
  resolveMemberDisplayImage,
  type MemberImageView,
} from "@/server/members/member-projection";

export type TreeMemberCardView = {
  memberId: string;
  nickname: string;
  alias: string | null;
  birthYear: number | null;
  birthYearUnknown: boolean;
  deathYear: number | null;
  lifeStatus: MemberLifeStatus;
  portrait: MemberImageView | null;
  cardImage: MemberImageView | null;
  displayImage: {
    source: "cardImage" | "portrait" | "placeholder";
    mediaId: string | null;
  };
  effectiveGeneration: number;
  computedGeneration: number;
  hasOverride: boolean;
  generationConflict: boolean;
  profileRevision: number;
  position: { x: number; y: number };
};

export type TreeRelationshipView = {
  relationshipId: string;
  kind: RelationshipKind;
  fromMemberId: string;
  toMemberId: string;
  subtype: RelationshipSubtype;
  roleLabel: string | null;
  startedYear: number | null;
  endedYear: number | null;
};

export type TreeReadResult = {
  familyId: string;
  treeRevision: number;
  context: {
    rootContext: TreeReadRootContext;
    groupContext: string | null;
    groupName: string | null;
    rootState: TreeRootState;
    rootMemberIds: string[];
  };
  summary: {
    activeMemberCount: number;
    visibleMemberCount: number;
    hiddenMemberCount: number;
    relationshipCount: number;
    generationCount: number;
    layout: TreeLayoutMetrics;
  };
  members: TreeMemberCardView[];
  relationships: TreeRelationshipView[];
};

/**
 * Reads a canonical branch snapshot for the requested Family or Group tree
 * root. Positions are shared, deterministic layout coordinates; personal
 * zoom/pan/fold state stays on the client. The whole branch is returned in
 * one response so no active graph rows are silently truncated.
 *
 * A RepeatableRead transaction keeps members, relationships, roots, sibling
 * order snapshots, and treeRevision from one database snapshot.
 */
export async function readFamilyTree(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  query: ReadTreeQuery;
}): Promise<TreeReadResult> {
  const { db, actor, familyId, query } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const rootContext: TreeReadRootContext = query.rootContext ?? "family";

  return db.$transaction(
    async (tx) => {
      const access = await requireFamilyReadAccess(tx, actor, familyId);

      let group: { id: string; name: string } | null = null;
      if (rootContext === "group") {
        if (!query.groupContext || !isUuid(query.groupContext)) {
          throw notFoundOrNoAccessError();
        }
        group = await tx.group.findFirst({
          where: { id: query.groupContext, familyId },
          select: { id: true, name: true },
        });
        if (!group) throw notFoundOrNoAccessError();
      }

      const scopeKey = group ? treeRootScopeKeyForGroup(group.id) : TREE_ROOT_SCOPE_KEY_FAMILY;
      const rootRow = await tx.treeRoot.findUnique({
        where: { familyId_scopeKey: { familyId, scopeKey } },
        select: { rootMemberIds: true },
      });
      const siblingRows = await tx.siblingOrder.findMany({
        where: { familyId },
        select: { parentSetKey: true, orderedChildMemberIds: true },
      });
      const graph = await loadActiveFamilyGraph(tx, familyId);

      const rootMemberIds = [
        ...new Set((rootRow?.rootMemberIds ?? []).filter((id) => graph.membersById.has(id))),
      ];
      const rootState: TreeRootState = rootMemberIds.length > 0 ? "configured" : "unset";

      const layout = computeTreeLayout({
        members: graph.members.map((member) => ({
          memberId: member.id,
          createdAt: member.createdAt,
          effectiveGeneration: generationForMember(graph, member.id).effectiveGeneration,
        })),
        relationships: graph.relationships.map((row) => ({
          relationshipId: row.id,
          kind: row.kind as RelationshipKind,
          fromMemberId: row.fromMemberId,
          toMemberId: row.toMemberId,
          subtype: row.subtype as RelationshipSubtype,
        })),
        siblingOrders: siblingRows,
        rootMemberIds,
      });

      const visibleMembers = layout.nodes.flatMap((node) => {
        const member = graph.membersById.get(node.memberId);
        return member ? [member] : [];
      });
      const mediaMap = await loadMediaStateMap(
        tx,
        visibleMembers.flatMap((member) => [member.portraitMediaId, member.cardImageMediaId]),
      );
      const members: TreeMemberCardView[] = layout.nodes.flatMap((node) => {
        const member = graph.membersById.get(node.memberId);
        if (!member) return [];
        const generation = generationForMember(graph, member.id);
        const portrait = projectMemberImage(member.portraitMediaId, mediaMap);
        const cardImage = projectMemberImage(member.cardImageMediaId, mediaMap);
        return [
          {
            memberId: member.id,
            nickname: member.nickname,
            alias: member.alias,
            birthYear: member.birthYear,
            birthYearUnknown: member.birthYearUnknown,
            deathYear: member.deathYear,
            lifeStatus: member.lifeStatus as MemberLifeStatus,
            portrait,
            cardImage,
            displayImage: resolveMemberDisplayImage(portrait, cardImage),
            effectiveGeneration: generation.effectiveGeneration,
            computedGeneration: generation.computedGeneration,
            hasOverride: generation.hasOverride,
            generationConflict: generation.conflict,
            profileRevision: member.profileRevision,
            position: { x: node.x, y: node.y },
          },
        ];
      });

      const relationshipById = new Map(graph.relationships.map((row) => [row.id, row]));
      const relationships: TreeRelationshipView[] = layout.relationships.flatMap((edge) => {
        const row = relationshipById.get(edge.relationshipId);
        if (!row) return [];
        return [
          {
            relationshipId: row.id,
            kind: row.kind as RelationshipKind,
            fromMemberId: row.fromMemberId,
            toMemberId: row.toMemberId,
            subtype: row.subtype as RelationshipSubtype,
            roleLabel: row.roleLabel,
            startedYear: row.startedYear,
            endedYear: row.endedYear,
          },
        ];
      });

      return {
        familyId,
        treeRevision: access.family.treeRevision,
        context: {
          rootContext,
          groupContext: group?.id ?? null,
          groupName: group?.name ?? null,
          rootState,
          rootMemberIds,
        },
        summary: {
          activeMemberCount: layout.activeMemberCount,
          visibleMemberCount: layout.visibleMemberCount,
          hiddenMemberCount: layout.hiddenMemberCount,
          relationshipCount: relationships.length,
          generationCount: layout.generationCount,
          layout: layout.layout,
        },
        members,
        relationships,
      };
    },
    { ...DB_TRANSACTION_OPTIONS, isolationLevel: "RepeatableRead" },
  );
}
