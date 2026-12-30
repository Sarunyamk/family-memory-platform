import type { BoardObjectView } from "../types";
import type { BoardObjectUndoKind } from "./build-board-object-undo-patch";

export const BOARD_HISTORY_MAX_ENTRIES = 50;

export type BoardObjectHistoryKind = BoardObjectUndoKind | "create" | "delete";
export type BoardHistoryEntryKind = BoardObjectHistoryKind | "sheet";

export type BoardObjectHistoryEntry = {
  id: string;
  objectId: string;
  kind: BoardObjectHistoryKind;
  before: BoardObjectView | null;
  after: BoardObjectView | null;
};

export type BoardSheetSnapshot = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type BoardSheetHistoryEntry = {
  id: string;
  kind: "sheet";
  before: BoardSheetSnapshot;
  after: BoardSheetSnapshot;
};

export type BoardHistoryEntry = BoardObjectHistoryEntry | BoardSheetHistoryEntry;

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

export function boardSheetSnapshotsEqual(a: BoardSheetSnapshot, b: BoardSheetSnapshot): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export function pushBoardHistoryEntry(
  state: BoardHistoryState,
  entry: BoardHistoryEntry,
  maxEntries: number,
): void {
  state.undo = [...state.undo.slice(-(maxEntries - 1)), entry];
  state.redo = [];
  if (entry.kind === "sheet") return;
  if (entry.after) state.latestRevisions.set(entry.objectId, entry.after.revision);
  else state.latestRevisions.delete(entry.objectId);
}

export function pushBoardSheetHistoryEntry(params: {
  state: BoardHistoryState;
  before: BoardSheetSnapshot;
  after: BoardSheetSnapshot;
  maxEntries: number;
}): BoardSheetHistoryEntry {
  const entry: BoardSheetHistoryEntry = {
    id: globalThis.crypto.randomUUID(),
    kind: "sheet",
    before: { ...params.before },
    after: { ...params.after },
  };
  pushBoardHistoryEntry(params.state, entry, params.maxEntries);
  return entry;
}
