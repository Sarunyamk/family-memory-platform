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

/**
 * Mirrors server object-management rules for UI affordances only: object
 * creator, board creator, or a board.manage_all holder may edit/lock/layer/
 * delete an object. Server authorization remains authoritative.
 */
export function canManageBoardObjectForViewer(params: {
  objectCreatorUserId: string;
  boardCreatorUserId: string;
  currentUserId: string;
  canManageAllBoards: boolean;
}): boolean {
  return (
    params.objectCreatorUserId === params.currentUserId ||
    params.boardCreatorUserId === params.currentUserId ||
    params.canManageAllBoards
  );
}
