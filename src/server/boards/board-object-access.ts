import type { Board, BoardObject, Membership, PrismaClient, User } from "@/generated/prisma/client";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireActiveFamilyMembership, type DbClient } from "@/server/families/family-access";
import { forbiddenError, notFoundOrNoAccessError } from "@/server/http/api-errors";
import { canManageBoard, loadBoardOrThrow } from "./board-access";

/**
 * Pure object-management decision: the object creator, the board creator, or
 * a holder of board.manage_all may edit/lock/layer/delete the object. A denied
 * capability never removes object-owner or board-creator rights.
 */
export function resolveBoardObjectCanManage(params: {
  isObjectCreator: boolean;
  isBoardCreator: boolean;
  hasBoardManageAll: boolean;
}): boolean {
  return params.isObjectCreator || params.isBoardCreator || params.hasBoardManageAll;
}

export async function canManageBoardObject(params: {
  db: DbClient;
  board: Pick<Board, "familyId" | "creatorUserId">;
  object: Pick<BoardObject, "creatorUserId">;
  actorUserId: string;
}): Promise<boolean> {
  if (params.object.creatorUserId === params.actorUserId) return true;
  return canManageBoard({
    db: params.db,
    board: params.board,
    actorUserId: params.actorUserId,
  });
}

export async function loadBoardObjectOrThrow(
  db: DbClient,
  boardId: string,
  objectId: string,
): Promise<BoardObject> {
  if (!isUuid(boardId) || !isUuid(objectId)) throw notFoundOrNoAccessError();
  const object = await db.boardObject.findFirst({ where: { id: objectId, boardId } });
  if (!object) throw notFoundOrNoAccessError();
  return object;
}

export async function requireManagedBoardObject(params: {
  db: DbClient;
  actor: User;
  familyId: string;
  boardId: string;
  objectId: string;
}): Promise<{
  actor: User;
  membership: Membership;
  board: Board;
  object: BoardObject;
}> {
  const { db, actor, familyId, boardId, objectId } = params;
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const board = await loadBoardOrThrow(db, familyId, boardId);
  const object = await loadBoardObjectOrThrow(db, boardId, objectId);
  const allowed = await canManageBoardObject({
    db,
    board,
    object,
    actorUserId: access.actor.id,
  });
  if (!allowed) throw forbiddenError();
  return {
    actor: access.actor,
    membership: access.membership,
    board,
    object,
  };
}

/**
 * K1 replay guard for object create/update/layer/replace-media: the object
 * must still exist and the actor must still be allowed to manage it. Archived
 * state is not re-checked because replay never executes the mutation again.
 */
export async function assertBoardObjectManageReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
  objectId: string;
}): Promise<void> {
  const { db, actor, familyId, boardId, objectId } = params;
  if (!isUuid(familyId) || !isUuid(boardId) || !isUuid(objectId)) {
    throw notFoundOrNoAccessError();
  }
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const board = await loadBoardOrThrow(db, familyId, boardId);
  const object = await loadBoardObjectOrThrow(db, boardId, objectId);
  const allowed = await canManageBoardObject({
    db,
    board,
    object,
    actorUserId: access.actor.id,
  });
  if (!allowed) throw notFoundOrNoAccessError();
}

/**
 * K1 replay for object delete: the object row is gone, so replay only checks
 * current active membership and that the parent board still exists.
 */
export async function assertBoardObjectDeleteReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
}): Promise<void> {
  const { db, actor, familyId, boardId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  await requireActiveFamilyMembership(db, actor, familyId);
  await loadBoardOrThrow(db, familyId, boardId);
}
