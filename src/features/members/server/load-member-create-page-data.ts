import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api-error";
import { requireGraphManagerAccess } from "@/server/members/member-access";
import type { MemberCreatePageData, MemberRelationshipCandidate } from "../types";
import { loadActivePartnerCouples } from "./load-relationship-couples";

/**
 * Loads graph.manage access and active members for the required
 * initial-relationship section on member creation. Missing or unauthorized
 * access collapses to the generic 404.
 */
export async function loadMemberCreatePageData(params: {
  actor: User;
  familyId: string;
}): Promise<MemberCreatePageData> {
  const db = getPrisma();
  try {
    const access = await requireGraphManagerAccess(db, params.actor, params.familyId);
    const [members, couples] = await Promise.all([
      db.member.findMany({
        where: { familyId: params.familyId, deletedAt: null },
        select: { id: true, nickname: true, alias: true },
      }),
      loadActivePartnerCouples({ db, familyId: params.familyId }),
    ]);
    const relationshipCandidates: MemberRelationshipCandidate[] = members
      .map((member) => ({
        memberId: member.id,
        nickname: member.nickname,
        alias: member.alias,
      }))
      .sort((a, b) => a.nickname.localeCompare(b.nickname, "th"));
    return {
      relationshipCandidates,
      couples,
      // The creator becomes the new member's custodian only with an active
      // Family membership, which is required by the member-scoped upload APIs.
      canUploadProfileImages: access.membership !== null,
    };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
