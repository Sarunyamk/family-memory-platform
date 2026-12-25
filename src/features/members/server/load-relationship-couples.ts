import type { PrismaClient } from "@/generated/prisma/client";
import type { PartnerSubtype } from "@/domain/constants/relationships";
import type { MemberRelationshipCandidate, MemberRelationshipCouple } from "../types";

const PARTNER_SUBTYPES: readonly PartnerSubtype[] = ["married", "partnered", "former"];

function isPartnerSubtype(value: string): value is PartnerSubtype {
  return (PARTNER_SUBTYPES as readonly string[]).includes(value);
}

function toCandidate(member: {
  id: string;
  nickname: string;
  alias: string | null;
}): MemberRelationshipCandidate {
  return { memberId: member.id, nickname: member.nickname, alias: member.alias };
}

function sortCoupleMembers(
  first: MemberRelationshipCandidate,
  second: MemberRelationshipCandidate,
): readonly [MemberRelationshipCandidate, MemberRelationshipCandidate] {
  const sorted = [first, second].sort((a, b) => {
    const byName = a.nickname.localeCompare(b.nickname, "th");
    return byName !== 0 ? byName : a.memberId.localeCompare(b.memberId);
  });
  return [sorted[0] ?? first, sorted[1] ?? second];
}

/**
 * Loads active spouse/partner/former-partner pairs from the Family graph so
 * "member is child of couple" can create both parent-child edges. Pairs that
 * involve the excluded member are omitted for profile relationship add.
 */
export async function loadActivePartnerCouples(params: {
  db: PrismaClient;
  familyId: string;
  excludeMemberId?: string;
}): Promise<MemberRelationshipCouple[]> {
  const rows = await params.db.relationship.findMany({
    where: {
      familyId: params.familyId,
      deletedAt: null,
      kind: "partner",
      fromMember: { deletedAt: null },
      toMember: { deletedAt: null },
    },
    select: {
      id: true,
      subtype: true,
      fromMemberId: true,
      toMemberId: true,
      fromMember: { select: { id: true, nickname: true, alias: true } },
      toMember: { select: { id: true, nickname: true, alias: true } },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  const couples: MemberRelationshipCouple[] = [];
  for (const row of rows) {
    if (!isPartnerSubtype(row.subtype)) continue;
    if (
      params.excludeMemberId &&
      (row.fromMemberId === params.excludeMemberId || row.toMemberId === params.excludeMemberId)
    ) {
      continue;
    }
    couples.push({
      coupleId: row.id,
      subtype: row.subtype,
      members: sortCoupleMembers(toCandidate(row.fromMember), toCandidate(row.toMember)),
    });
  }
  return couples.sort((a, b) => {
    const aLabel = `${a.members[0].nickname} ${a.members[1].nickname}`;
    const bLabel = `${b.members[0].nickname} ${b.members[1].nickname}`;
    return aLabel.localeCompare(bLabel, "th");
  });
}
