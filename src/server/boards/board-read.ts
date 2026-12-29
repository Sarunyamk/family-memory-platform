import type { PrismaClient, User } from "@/generated/prisma/client";
import { BOARD_LIMITS } from "@/domain/constants/boards";
import type {
  BoardDetailView,
  BoardListData,
  BoardListView,
  ListBoardsQuery,
} from "@/domain/schemas/board";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { decodeSignedCursor, encodeSignedCursor } from "@/server/http/signed-cursor";
import { z } from "zod";
import { loadBoardObjectViews } from "./board-object-projection";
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
  const pageIds = page.map((row) => row.id);
  const groupedCounts =
    pageIds.length > 0
      ? await db.boardObject.groupBy({
          by: ["boardId", "type"],
          where: { boardId: { in: pageIds } },
          _count: { _all: true },
        })
      : [];
  const countsByBoard = new Map<string, { objects: number; images: number }>();
  for (const group of groupedCounts) {
    const current = countsByBoard.get(group.boardId) ?? { objects: 0, images: 0 };
    current.objects += group._count._all;
    if (group.type === "image") current.images += group._count._all;
    countsByBoard.set(group.boardId, current);
  }
  const items: BoardListView[] = page.map((row) => ({
    ...projectBoard(row, row.creator),
    counts: countsByBoard.get(row.id) ?? { objects: 0, images: 0 },
  }));
  return {
    items,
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
}): Promise<BoardDetailView> {
  const { db, actor, familyId, boardId } = params;
  if (!isUuid(familyId) || !isUuid(boardId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const board = await db.board.findFirst({
    where: { id: boardId, familyId },
    include: { creator: { select: boardCreatorSelect } },
  });
  if (!board) throw notFoundOrNoAccessError();
  const objects = await loadBoardObjectViews({
    db,
    familyId,
    boardId,
    viewerUserId: access.actor.id,
  });
  return {
    ...projectBoard(board, board.creator),
    counts: {
      objects: objects.length,
      images: objects.filter((object) => object.type === "image").length,
    },
    objects,
  };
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
