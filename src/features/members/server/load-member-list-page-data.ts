import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import { MEMBER_RESTORE_WINDOW_DAYS } from "@/domain/constants/members";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api-error";
import { listMemberGenerationOptions, listMembers } from "@/server/members/members";
import type { DeletedMemberRestoreItem, MemberListResponseData } from "../types";

export type MemberListPageData = {
  list: MemberListResponseData;
  generations: number[];
  deletedMembers: DeletedMemberRestoreItem[];
  treeRevision: number;
};

const RESTORE_WINDOW_MS = MEMBER_RESTORE_WINDOW_DAYS * 24 * 60 * 60 * 1000;

function formatDeletedAtLabel(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace("T", " ");
  }
}

/**
 * Loads the active member directory plus blind deleted-member metadata the
 * actor may restore (Family Owner/SA see all; other actors only own linked
 * profiles). Never selects nickname, media, or content for deleted rows.
 */
export async function loadMemberListPageData(params: {
  actor: User;
  familyId: string;
}): Promise<MemberListPageData> {
  const db = getPrisma();
  try {
    const [list, generations, family] = await Promise.all([
      listMembers({ db, actor: params.actor, familyId: params.familyId, query: {} }),
      listMemberGenerationOptions({
        db,
        actor: params.actor,
        familyId: params.familyId,
      }),
      db.family.findUnique({
        where: { id: params.familyId },
        select: { treeRevision: true, timezone: true },
      }),
    ]);
    const membership = await db.membership.findUnique({
      where: { familyId_userId: { familyId: params.familyId, userId: params.actor.id } },
      select: { roles: true },
    });
    const isSuperAdmin =
      params.actor.status === "active" && params.actor.platformRole === "platform_super_admin";
    const canRestoreAll = isSuperAdmin || Boolean(membership?.roles.includes("family_owner"));
    const cutoff = new Date(Date.now() - RESTORE_WINDOW_MS);
    const deletedRows = await db.member.findMany({
      where: {
        familyId: params.familyId,
        deletedAt: { not: null, gte: cutoff },
        ...(canRestoreAll ? {} : { ownerUserId: params.actor.id }),
      },
      select: { id: true, deletedAt: true },
      orderBy: [{ deletedAt: "desc" }, { id: "asc" }],
    });
    const timeZone = family?.timezone ?? "Asia/Bangkok";
    const deletedMembers: DeletedMemberRestoreItem[] = deletedRows.flatMap((row) =>
      row.deletedAt
        ? [{ memberId: row.id, deletedAtLabel: formatDeletedAtLabel(row.deletedAt, timeZone) }]
        : [],
    );
    return {
      list,
      generations,
      deletedMembers,
      treeRevision: family?.treeRevision ?? 1,
    };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
