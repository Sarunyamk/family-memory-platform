import type { PrismaClient, User } from "@/generated/prisma/client";
import type { MemberRelativeKind } from "@/domain/constants/members";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireFamilyReadAccess } from "./member-access";

export type MemberRelativeEntry = {
  memberId: string;
  nickname: string;
};

export type MemberRelativeGroup = {
  kind: MemberRelativeKind;
  members: MemberRelativeEntry[];
};

type RelationshipRow = {
  kind: string;
  fromMemberId: string;
  toMemberId: string;
  fromMember: { id: string; nickname: string; deletedAt: Date | null };
  toMember: { id: string; nickname: string; deletedAt: Date | null };
};

function isActiveCounterpart(member: { id: string; deletedAt: Date | null }): boolean {
  return member.deletedAt === null;
}

/**
 * Groups active relationships around one Member for the profile page. Callers
 * must have already established Family read access for the actor.
 */
export function groupMemberRelatives(
  memberId: string,
  rows: readonly RelationshipRow[],
  siblingRows: readonly RelationshipRow[] = [],
): MemberRelativeGroup[] {
  const parents = new Map<string, MemberRelativeEntry>();
  const children = new Map<string, MemberRelativeEntry>();
  const partners = new Map<string, MemberRelativeEntry>();
  const siblings = new Map<string, MemberRelativeEntry>();

  for (const row of rows) {
    if (
      row.kind === "parent_child" &&
      row.toMemberId === memberId &&
      isActiveCounterpart(row.fromMember)
    ) {
      parents.set(row.fromMember.id, {
        memberId: row.fromMember.id,
        nickname: row.fromMember.nickname,
      });
    }
    if (
      row.kind === "parent_child" &&
      row.fromMemberId === memberId &&
      isActiveCounterpart(row.toMember)
    ) {
      children.set(row.toMember.id, {
        memberId: row.toMember.id,
        nickname: row.toMember.nickname,
      });
    }
    if (row.kind === "partner") {
      if (row.fromMemberId === memberId && isActiveCounterpart(row.toMember)) {
        partners.set(row.toMember.id, {
          memberId: row.toMember.id,
          nickname: row.toMember.nickname,
        });
      }
      if (row.toMemberId === memberId && isActiveCounterpart(row.fromMember)) {
        partners.set(row.fromMember.id, {
          memberId: row.fromMember.id,
          nickname: row.fromMember.nickname,
        });
      }
    }
  }

  for (const row of siblingRows) {
    if (row.toMemberId === memberId) continue;
    if (!isActiveCounterpart(row.toMember)) continue;
    siblings.set(row.toMember.id, {
      memberId: row.toMember.id,
      nickname: row.toMember.nickname,
    });
  }

  const sortEntries = (entries: Map<string, MemberRelativeEntry>) =>
    [...entries.values()].sort((a, b) => a.nickname.localeCompare(b.nickname, "th"));

  return (
    [
      { kind: "parents" as const, members: sortEntries(parents) },
      { kind: "partners" as const, members: sortEntries(partners) },
      { kind: "children" as const, members: sortEntries(children) },
      { kind: "siblings" as const, members: sortEntries(siblings) },
    ] satisfies MemberRelativeGroup[]
  ).filter((group) => group.members.length > 0);
}

export async function readMemberRelatives(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<MemberRelativeGroup[]> {
  const { db, actor, familyId, memberId } = params;
  await requireFamilyReadAccess(db, actor, familyId);
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const member = await db.member.findFirst({
    where: { id: memberId, familyId, deletedAt: null },
    select: { id: true },
  });
  if (!member) throw notFoundOrNoAccessError();

  const select = {
    kind: true,
    fromMemberId: true,
    toMemberId: true,
    fromMember: { select: { id: true, nickname: true, deletedAt: true } },
    toMember: { select: { id: true, nickname: true, deletedAt: true } },
  } as const;

  const rows = await db.relationship.findMany({
    where: {
      familyId,
      deletedAt: null,
      OR: [{ fromMemberId: memberId }, { toMemberId: memberId }],
    },
    select,
  });

  const parentIds = rows
    .filter(
      (row) =>
        row.kind === "parent_child" &&
        row.toMemberId === memberId &&
        isActiveCounterpart(row.fromMember),
    )
    .map((row) => row.fromMemberId);

  const siblingRows =
    parentIds.length === 0
      ? []
      : await db.relationship.findMany({
          where: {
            familyId,
            deletedAt: null,
            kind: "parent_child",
            fromMemberId: { in: parentIds },
            toMemberId: { not: memberId },
          },
          select,
        });

  return groupMemberRelatives(memberId, rows, siblingRows);
}
