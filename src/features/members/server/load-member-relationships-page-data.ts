import { notFound } from "next/navigation";
import type { PrismaClient, User } from "@/generated/prisma/client";
import { type RelationshipKind, type RelationshipSubtype } from "@/domain/constants/relationships";
import { MEMBER_RESTORE_WINDOW_DAYS } from "@/domain/constants/members";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api-error";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireGraphManagerAccess } from "@/server/members/member-access";
import type {
  MemberRelationshipCandidate,
  MemberRelationshipsPageData,
  MemberRelationshipRowView,
} from "../types";
import { loadActivePartnerCouples } from "./load-relationship-couples";
import { loadMemberSiblingGroups } from "./load-member-sibling-groups";

const relationshipSelect = {
  id: true,
  kind: true,
  fromMemberId: true,
  toMemberId: true,
  subtype: true,
  roleLabel: true,
  startedYear: true,
  endedYear: true,
  deletedAt: true,
  fromMember: { select: { nickname: true } },
  toMember: { select: { nickname: true } },
} as const;

type RelationshipRowForView = {
  id: string;
  kind: string;
  fromMemberId: string;
  toMemberId: string;
  subtype: string;
  roleLabel: string | null;
  startedYear: number | null;
  endedYear: number | null;
  deletedAt: Date | null;
  fromMember: { nickname: string };
  toMember: { nickname: string };
};

function toRowView(row: RelationshipRowForView): MemberRelationshipRowView {
  return {
    relationshipId: row.id,
    kind: row.kind as RelationshipKind,
    fromMemberId: row.fromMemberId,
    toMemberId: row.toMemberId,
    fromNickname: row.fromMember.nickname,
    toNickname: row.toMember.nickname,
    subtype: row.subtype as RelationshipSubtype,
    roleLabel: row.roleLabel,
    startedYear: row.startedYear,
    endedYear: row.endedYear,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

async function loadDeletedRelationships(params: {
  db: PrismaClient;
  familyId: string;
  memberId: string;
}): Promise<MemberRelationshipRowView[]> {
  const cutoff = new Date(Date.now() - MEMBER_RESTORE_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const rows = await params.db.relationship.findMany({
    where: {
      familyId: params.familyId,
      deletedAt: { not: null, gte: cutoff },
      OR: [{ fromMemberId: params.memberId }, { toMemberId: params.memberId }],
      fromMember: { deletedAt: null },
      toMember: { deletedAt: null },
    },
    select: relationshipSelect,
    orderBy: [{ deletedAt: "desc" }, { id: "asc" }],
  });
  return rows.map(toRowView);
}

/**
 * Loads relationship-management data for the profile relationship page.
 * Only users with `graph.manage` may open the page; deleted relationships are
 * listed only for Family Owners/Super Admins who can actually restore them.
 */
export async function loadMemberRelationshipsPageData(params: {
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<MemberRelationshipsPageData> {
  const db = getPrisma();
  try {
    const access = await requireGraphManagerAccess(db, params.actor, params.familyId);
    if (!isUuid(params.memberId)) throw notFoundOrNoAccessError();
    const member = await db.member.findFirst({
      where: { id: params.memberId, familyId: params.familyId, deletedAt: null },
      select: { id: true, nickname: true },
    });
    if (!member) throw notFoundOrNoAccessError();

    const [members, activeRows, couples, siblingGroups] = await Promise.all([
      db.member.findMany({
        where: { familyId: params.familyId, deletedAt: null },
        select: { id: true, nickname: true, alias: true },
      }),
      db.relationship.findMany({
        where: {
          familyId: params.familyId,
          deletedAt: null,
          OR: [{ fromMemberId: params.memberId }, { toMemberId: params.memberId }],
          fromMember: { deletedAt: null },
          toMember: { deletedAt: null },
        },
        select: relationshipSelect,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      }),
      loadActivePartnerCouples({
        db,
        familyId: params.familyId,
        excludeMemberId: params.memberId,
      }),
      loadMemberSiblingGroups({
        db,
        familyId: params.familyId,
        memberId: params.memberId,
      }),
    ]);

    const canRestore =
      access.isSuperAdmin || Boolean(access.membership?.roles.includes("family_owner"));
    const deletedRows = canRestore
      ? await loadDeletedRelationships({
          db,
          familyId: params.familyId,
          memberId: params.memberId,
        })
      : [];

    const candidates: MemberRelationshipCandidate[] = members
      .filter((option) => option.id !== params.memberId)
      .map((option) => ({
        memberId: option.id,
        nickname: option.nickname,
        alias: option.alias,
      }))
      .sort((a, b) => a.nickname.localeCompare(b.nickname, "th"));

    return {
      member: { memberId: member.id, nickname: member.nickname },
      treeRevision: access.family.treeRevision,
      candidates,
      couples,
      relationships: activeRows.map(toRowView),
      deletedRelationships: deletedRows,
      siblingGroups,
      canRestore,
    };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
