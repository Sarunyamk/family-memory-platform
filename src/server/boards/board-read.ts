import type { PrismaClient, User } from "@/generated/prisma/client";
import { BOARD_LIMITS } from "@/domain/constants/boards";
import type { BoardListData, BoardView, ListBoardsQuery } from "@/domain/schemas/board";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { decodeSignedCursor, encodeSignedCursor } from "@/server/http/signed-cursor";
import { z } from "zod";
import { boardCreatorSelect, projectBoard } from "./board-projection";

const boardListCursorSchema = z
  .object({
    createdAt: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
    boardId: z.string().uuid(),
  })
  .strict();

export async function listBoards(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  query: ListBoardsQuery;
}): Promise<BoardListData> {
  const { db, actor, familyId, query } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const limit = query.limit ?? BOARD_LIMITS.listDefaultLimit;
  const cursorScope = `boards-list:${access.actor.id}:${familyId}`;
  const cursor = query.cursor
    ? decodeSignedCursor(cursorScope, query.cursor, boardListCursorSchema)
    : null;
  const cursorDate = cursor ? new Date(cursor.createdAt) : null;

  const rows = await db.board.findMany({
    where: {
      familyId,
      ...(cursor && cursorDate
        ? {
            OR: [
              { createdAt: { gt: cursorDate } },
              { createdAt: cursorDate, id: { gt: cursor.boardId } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: limit + 1,
    include: { creator: { select: boardCreatorSelect } },
  });
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];
  return {
    items: page.map((row) => projectBoard(row, row.creator)),
    pageInfo: {
      nextCursor:
        hasMore && last
          ? encodeSignedCursor(cursorScope, {
              createdAt: last.createdAt.toISOString(),
              boardId: last.id,
            })
          : null,
      hasMore,
    },
  };
}

export async function getBoard(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
}): Promise<BoardView> {
  const { db, actor, familyId, boardId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  await requireActiveFamilyMembership(db, actor, familyId);
  const board = await db.board.findFirst({
    where: { id: boardId, familyId },
    include: { creator: { select: boardCreatorSelect } },
  });
  if (!board) throw notFoundOrNoAccessError();
  return projectBoard(board, board.creator);
}

export async function assertBoardCreateReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  boardId: string;
}): Promise<void> {
  const { db, actor, familyId, boardId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const board = await db.board.findFirst({
    where: { id: boardId, familyId, creatorUserId: access.actor.id },
    select: { id: true },
  });
  if (!board) throw notFoundOrNoAccessError();
}
