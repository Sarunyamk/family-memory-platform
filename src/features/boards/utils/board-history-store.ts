import type { BoardObjectView } from "../types";
import type { BoardObjectUndoKind } from "./build-board-object-undo-patch";

export type BoardHistoryEntryKind = BoardObjectUndoKind | "create" | "delete";

export type BoardHistoryEntry = {
  id: string;
  objectId: string;
  kind: BoardHistoryEntryKind;
  before: BoardObjectView | null;
  after: BoardObjectView | null;
};

export type BoardHistoryState = {
  undo: BoardHistoryEntry[];
  redo: BoardHistoryEntry[];
  latestRevisions: Map<string, number>;
};

export type BoardHistoryStore = {
  get: (boardId: string) => BoardHistoryState;
  clear: (boardId: string) => void;
  remove: (boardId: string) => void;
};

function emptyBoardHistoryState(): BoardHistoryState {
  return { undo: [], redo: [], latestRevisions: new Map() };
}

/**
 * In-memory per-board undo/redo history for one open Boards page. The store
 * is owned by the Boards explorer so history survives opening/closing a board
 * or switching boards, and resets when the Boards page unmounts or refreshes.
 */
export function createBoardHistoryStore(): BoardHistoryStore {
  const boards = new Map<string, BoardHistoryState>();
  return {
    get(boardId) {
      let state = boards.get(boardId);
      if (!state) {
        state = emptyBoardHistoryState();
        boards.set(boardId, state);
      }
      return state;
    },
    clear(boardId) {
      boards.set(boardId, emptyBoardHistoryState());
    },
    remove(boardId) {
      boards.delete(boardId);
    },
  };
}

export function pushBoardHistoryEntry(
  state: BoardHistoryState,
  entry: BoardHistoryEntry,
  maxEntries: number,
): void {
  state.undo = [...state.undo.slice(-(maxEntries - 1)), entry];
  state.redo = [];
  if (entry.after) state.latestRevisions.set(entry.objectId, entry.after.revision);
  else state.latestRevisions.delete(entry.objectId);
}
