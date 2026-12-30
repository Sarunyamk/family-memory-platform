/**
 * Mirrors the server board-management rule for UI affordances only: the
 * creator or a holder of board.manage_all may manage metadata/lifecycle.
 * Server authorization remains authoritative for every request.
 */
export function canManageBoardForViewer(params: {
  creatorUserId: string;
  currentUserId: string;
  canManageAllBoards: boolean;
}): boolean {
  return params.creatorUserId === params.currentUserId || params.canManageAllBoards;
}
