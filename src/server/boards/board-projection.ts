import type { Board, User } from "@/generated/prisma/client";
import type { BoardView } from "@/domain/schemas/board";

export const boardCreatorSelect = {
  id: true,
  username: true,
  displayUsername: true,
} as const;

export type BoardCreatorRow = Pick<User, "id" | "username" | "displayUsername">;

export function projectBoard(board: Board, creator: BoardCreatorRow): BoardView {
  return {
    boardId: board.id,
    familyId: board.familyId,
    name: board.name,
    description: board.description,
    theme: board.theme,
    status: board.status,
    archived: board.status === "archived",
    sheet: {
      x: board.sheetX,
      y: board.sheetY,
      width: board.sheetWidth,
      height: board.sheetHeight,
    },
    boardRevision: board.boardRevision,
    spaceRevision: board.spaceRevision,
    creatorUserId: board.creatorUserId,
    creator: {
      userId: creator.id,
      displayName: creator.username ?? creator.displayUsername ?? "ผู้ใช้",
    },
    createdAt: board.createdAt.toISOString(),
    updatedAt: board.updatedAt.toISOString(),
    archivedAt: board.archivedAt ? board.archivedAt.toISOString() : null,
  };
}
