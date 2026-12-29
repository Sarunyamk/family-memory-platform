import type { Board, Membership, PrismaClient, User } from "@/generated/prisma/client";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireActiveFamilyMembership, type DbClient } from "@/server/families/family-access";
import { actorHasCapability } from "@/server/families/evaluate-member-capabilities";
import {
  boardArchivedError,
  forbiddenError,
  notFoundOrNoAccessError,
} from "@/server/http/api-errors";

export function boardActorRoleSummary(membership: Membership): string {
  return membership.roles[0] ?? "family_member";
}

/**
 * Pure decision core: creator rights always survive a denied board.manage_all
 * capability (CAP-OV-13); the capability only grants cross-board management.
 */
export function resolveBoardCanManage(params: {
  isCreator: boolean;
  hasBoardManageAll: boolean;
}): boolean {
  return params.isCreator || params.hasBoardManageAll;
}

export async function canManageBoard(params: {
  db: DbClient;
  board: Pick<Board, "familyId" | "creatorUserId">;
  actorUserId: string;
}): Promise<boolean> {
  if (params.board.creatorUserId === params.actorUserId) return true;
  const hasBoardManageAll = await actorHasCapability({
    db: params.db,
    familyId: params.board.familyId,
    userId: params.actorUserId,
    capability: "board.manage_all",
  });
  return resolveBoardCanManage({
    isCreator: false,
    hasBoardManageAll,
  });
}

export async function loadBoardOrThrow(
  db: DbClient,
  familyId: string,
  boardId: string,
): Promise<Board> {
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  const board = await db.board.findFirst({ where: { id: boardId, familyId } });
  if (!board) throw notFoundOrNoAccessError();
  return board;
}

/**
 * Re-reads membership and authority inside the caller's transaction, then
 * requires the actor to be the creator or hold board.manage_all.
 */
export async function requireManagedBoard(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  boardId: string;
}): Promise<{ actor: User; membership: Membership; board: Board }> {
  const { db, actor, familyId, boardId } = params;
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const board = await loadBoardOrThrow(db, familyId, boardId);
  const allowed = await canManageBoard({
    db,
    board,
    actorUserId: access.actor.id,
  });
  if (!allowed) throw forbiddenError();
  return { actor: access.actor, membership: access.membership, board };
}

export function assertBoardActive(board: Pick<Board, "status">): void {
  if (board.status === "archived") throw boardArchivedError();
}

/**
 * K1 replay guard for board management mutations (metadata, sheet layout,
 * archive, unarchive): hides the stored result when the board is gone or the
 * actor no longer has current management rights. Archived status is allowed
 * because replay never executes the mutation again.
 */
export async function assertBoardManageReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
}): Promise<void> {
  const { db, actor, familyId, boardId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const board = await loadBoardOrThrow(db, familyId, boardId);
  const allowed = await canManageBoard({
    db,
    board,
    actorUserId: access.actor.id,
  });
  if (!allowed) throw notFoundOrNoAccessError();
}
