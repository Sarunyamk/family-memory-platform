"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { BOARD_LIMITS } from "@/domain/constants/boards";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardListView, BoardView } from "../types";
import { isBoardRevisionConflict } from "../utils/board-errors";
import {
  BOARD_HISTORY_MAX_ENTRIES,
  boardSheetSnapshotsEqual,
  pushBoardSheetHistoryEntry,
  type BoardHistoryStore,
  type BoardSheetSnapshot,
} from "../utils/board-history-store";
import { canManageBoardForViewer } from "../utils/board-permissions";
import {
  clampBoardSheetHeight,
  clampBoardSheetWidth,
  resizeBoardSheetByDelta,
  resizeBoardSheetByKeyboard,
} from "../utils/board-sheet-resize";
import type { BoardSheetRect } from "../utils/find-open-board-sheet-position";
import { requestUpdateBoardSheetLayout } from "../utils/request-update-board-sheet-layout";

type SheetPreview = { boardId: string; x: number; y: number; width: number; height: number };

type SheetDragSession = {
  pointerId: number;
  boardId: string;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
  zoom: number;
  moved: boolean;
};

type SheetResizeSession = {
  pointerId: number;
  boardId: string;
  startClientX: number;
  startClientY: number;
  startWidth: number;
  startHeight: number;
  zoom: number;
  moved: boolean;
};

const DRAG_THRESHOLD_PX = 3;
const KEYBOARD_STEP_WORLD = 24;
const KEYBOARD_STEP_LARGE_WORLD = 120;
const KEYBOARD_COMMIT_DELAY_MS = 350;

function clampSheetCoordinate(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/**
 * Manager-only board sheet placement on the family canvas: pointer drag and
 * keyboard movement, bottom-right corner resize, optimistic previews, PUT
 * sheet-layout persistence with expectedSpaceRevision, and shared per-board
 * undo/redo history.
 */
export function useBoardSheetPlacement(params: {
  familyId: string;
  currentUserId: string;
  canManageAllBoards: boolean;
  zoom: number;
  historyStore: BoardHistoryStore;
  onBoardUpdated: (view: BoardView) => void;
  onReloadBoards: () => Promise<void> | void;
}) {
  const {
    familyId,
    currentUserId,
    canManageAllBoards,
    zoom,
    historyStore,
    onBoardUpdated,
    onReloadBoards,
  } = params;
  const [preview, setPreview] = useState<SheetPreview | null>(null);
  const [savingBoardId, setSavingBoardId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [, setHistoryTick] = useState(0);
  const previewRef = useRef<SheetPreview | null>(null);
  const savingBoardIdRef = useRef<string | null>(null);
  const dragSessionRef = useRef<SheetDragSession | null>(null);
  const resizeSessionRef = useRef<SheetResizeSession | null>(null);
  const timersRef = useRef<Map<string, number>>(new Map());

  useEffect(
    () => () => {
      for (const timer of timersRef.current.values()) window.clearTimeout(timer);
      timersRef.current.clear();
    },
    [],
  );

  function updatePreview(next: SheetPreview | null): void {
    previewRef.current = next;
    setPreview(next);
  }

  function setSaving(next: string | null): void {
    savingBoardIdRef.current = next;
    setSavingBoardId(next);
  }

  function clearBoardTimer(boardId: string): void {
    const timer = timersRef.current.get(boardId);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(boardId);
    }
  }

  function canMoveBoard(board: BoardListView): boolean {
    if (board.archived) return false;
    return canManageBoardForViewer({
      creatorUserId: board.creatorUserId,
      currentUserId,
      canManageAllBoards,
    });
  }

  function sheetSnapshot(board: BoardListView): BoardSheetSnapshot {
    return {
      x: board.sheet.x,
      y: board.sheet.y,
      width: board.sheet.width,
      height: board.sheet.height,
    };
  }

  function currentSheet(board: BoardListView): SheetPreview {
    const current = previewRef.current;
    if (current && current.boardId === board.boardId) return current;
    return { boardId: board.boardId, ...sheetSnapshot(board) };
  }

  function bumpHistory(): void {
    setHistoryTick((value) => value + 1);
  }

  function sheetForBoard(board: BoardListView): BoardSheetRect {
    if (preview && preview.boardId === board.boardId) {
      return {
        x: preview.x,
        y: preview.y,
        width: preview.width,
        height: preview.height,
      };
    }
    return board.sheet;
  }

  async function commitSheet(board: BoardListView, target: SheetPreview): Promise<void> {
    const beforeSnapshot = sheetSnapshot(board);
    const x = clampSheetCoordinate(target.x, BOARD_LIMITS.sheetXMin, BOARD_LIMITS.sheetXMax);
    const y = clampSheetCoordinate(target.y, BOARD_LIMITS.sheetYMin, BOARD_LIMITS.sheetYMax);
    const width = clampBoardSheetWidth(target.width);
    const height = clampBoardSheetHeight(target.height);
    if (
      x === board.sheet.x &&
      y === board.sheet.y &&
      width === board.sheet.width &&
      height === board.sheet.height
    ) {
      updatePreview(null);
      return;
    }
    setSaving(board.boardId);
    setErrorMessage(null);
    const envelope = await requestUpdateBoardSheetLayout({
      familyId,
      boardId: board.boardId,
      input: {
        x,
        y,
        width,
        height,
        expectedSpaceRevision: board.spaceRevision,
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setSaving(null);
    if (!envelope.ok) {
      updatePreview(null);
      setErrorMessage(
        `${BOARDS_CONTENT.placementErrorPrefix}${formatApiErrorNotice(envelope.error)}`,
      );
      return;
    }
    const afterSnapshot: BoardSheetSnapshot = {
      x: envelope.data.sheet.x,
      y: envelope.data.sheet.y,
      width: envelope.data.sheet.width,
      height: envelope.data.sheet.height,
    };
    pushBoardSheetHistoryEntry({
      state: historyStore.get(board.boardId),
      before: beforeSnapshot,
      after: afterSnapshot,
      maxEntries: BOARD_HISTORY_MAX_ENTRIES,
    });
    bumpHistory();
    updatePreview(null);
    onBoardUpdated(envelope.data);
  }

  async function applyHistoryMove(board: BoardListView, direction: "undo" | "redo"): Promise<void> {
    if (!canMoveBoard(board) || savingBoardIdRef.current === board.boardId) return;
    const state = historyStore.get(board.boardId);
    const stack = direction === "undo" ? state.undo : state.redo;
    const entry = stack[stack.length - 1];
    if (!entry || entry.kind !== "sheet") return;
    const expectedCurrent = direction === "undo" ? entry.after : entry.before;
    const target = direction === "undo" ? entry.before : entry.after;
    const conflictNotice =
      direction === "undo" ? BOARDS_CONTENT.undoConflictNotice : BOARDS_CONTENT.redoConflictNotice;
    function dropConflictedEntry(): void {
      if (direction === "undo") state.undo = state.undo.slice(0, -1);
      else state.redo = state.redo.slice(0, -1);
      bumpHistory();
      setErrorMessage(conflictNotice);
    }
    if (!boardSheetSnapshotsEqual(sheetSnapshot(board), expectedCurrent)) {
      dropConflictedEntry();
      return;
    }
    setSaving(board.boardId);
    setErrorMessage(null);
    const envelope = await requestUpdateBoardSheetLayout({
      familyId,
      boardId: board.boardId,
      input: {
        ...target,
        expectedSpaceRevision: board.spaceRevision,
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setSaving(null);
    if (!envelope.ok) {
      if (isBoardRevisionConflict(envelope.error)) {
        dropConflictedEntry();
        return;
      }
      setErrorMessage(
        `${BOARDS_CONTENT.placementErrorPrefix}${formatApiErrorNotice(envelope.error)}`,
      );
      return;
    }
    if (direction === "undo") {
      state.undo = state.undo.slice(0, -1);
      state.redo = [...state.redo.slice(-(BOARD_HISTORY_MAX_ENTRIES - 1)), entry];
    } else {
      state.redo = state.redo.slice(0, -1);
      state.undo = [...state.undo.slice(-(BOARD_HISTORY_MAX_ENTRIES - 1)), entry];
    }
    bumpHistory();
    updatePreview(null);
    onBoardUpdated(envelope.data);
  }

  function canUndoSheet(board: BoardListView): boolean {
    if (savingBoardId === board.boardId || !canMoveBoard(board)) return false;
    const stack = historyStore.get(board.boardId).undo;
    return stack[stack.length - 1]?.kind === "sheet";
  }

  function canRedoSheet(board: BoardListView): boolean {
    if (savingBoardId === board.boardId || !canMoveBoard(board)) return false;
    const stack = historyStore.get(board.boardId).redo;
    return stack[stack.length - 1]?.kind === "sheet";
  }

  function scheduleKeyboardCommit(board: BoardListView): void {
    clearBoardTimer(board.boardId);
    const timer = window.setTimeout(() => {
      timersRef.current.delete(board.boardId);
      const currentPreview = previewRef.current;
      if (!currentPreview || currentPreview.boardId !== board.boardId) return;
      void commitSheet(board, currentPreview);
    }, KEYBOARD_COMMIT_DELAY_MS);
    timersRef.current.set(board.boardId, timer);
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>, board: BoardListView): void {
    if (!canMoveBoard(board) || savingBoardIdRef.current === board.boardId) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    clearBoardTimer(board.boardId);
    const current = currentSheet(board);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture failure still allows dragging while the pointer stays on the handle.
    }
    dragSessionRef.current = {
      pointerId: event.pointerId,
      boardId: board.boardId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: current.x,
      startY: current.y,
      zoom: zoom > 0 ? zoom : 1,
      moved: false,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>, board: BoardListView): void {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId || session.boardId !== board.boardId) {
      return;
    }
    const deltaX = event.clientX - session.startClientX;
    const deltaY = event.clientY - session.startClientY;
    if (!session.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD_PX) return;
    session.moved = true;
    const current = currentSheet(board);
    updatePreview({
      boardId: board.boardId,
      x: clampSheetCoordinate(
        session.startX + deltaX / session.zoom,
        BOARD_LIMITS.sheetXMin,
        BOARD_LIMITS.sheetXMax,
      ),
      y: clampSheetCoordinate(
        session.startY + deltaY / session.zoom,
        BOARD_LIMITS.sheetYMin,
        BOARD_LIMITS.sheetYMax,
      ),
      width: current.width,
      height: current.height,
    });
  }

  function finishPointerDrag(
    event: PointerEvent<HTMLButtonElement>,
    board: BoardListView,
    commit: boolean,
  ): void {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId || session.boardId !== board.boardId) {
      return;
    }
    dragSessionRef.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore capture release failures during cancel/unmount.
      }
    }
    const currentPreview = previewRef.current;
    if (commit && session.moved && currentPreview && currentPreview.boardId === board.boardId) {
      void commitSheet(board, currentPreview);
      return;
    }
    updatePreview(null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, board: BoardListView): void {
    const step = event.shiftKey ? KEYBOARD_STEP_LARGE_WORLD : KEYBOARD_STEP_WORLD;
    const deltaX = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
    const deltaY = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
    if (deltaX === 0 && deltaY === 0) return;
    event.preventDefault();
    event.stopPropagation();
    if (!canMoveBoard(board) || savingBoardIdRef.current === board.boardId) return;
    const current = currentSheet(board);
    const nextX = clampSheetCoordinate(
      current.x + deltaX,
      BOARD_LIMITS.sheetXMin,
      BOARD_LIMITS.sheetXMax,
    );
    const nextY = clampSheetCoordinate(
      current.y + deltaY,
      BOARD_LIMITS.sheetYMin,
      BOARD_LIMITS.sheetYMax,
    );
    if (nextX === current.x && nextY === current.y) return;
    updatePreview({
      boardId: board.boardId,
      x: nextX,
      y: nextY,
      width: current.width,
      height: current.height,
    });
    scheduleKeyboardCommit(board);
  }

  function handleResizePointerDown(
    event: PointerEvent<HTMLButtonElement>,
    board: BoardListView,
  ): void {
    if (!canMoveBoard(board) || savingBoardIdRef.current === board.boardId) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    clearBoardTimer(board.boardId);
    const current = currentSheet(board);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture failure still allows resizing while the pointer stays on the handle.
    }
    resizeSessionRef.current = {
      pointerId: event.pointerId,
      boardId: board.boardId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startWidth: current.width,
      startHeight: current.height,
      zoom: zoom > 0 ? zoom : 1,
      moved: false,
    };
  }

  function handleResizePointerMove(
    event: PointerEvent<HTMLButtonElement>,
    board: BoardListView,
  ): void {
    const session = resizeSessionRef.current;
    if (!session || session.pointerId !== event.pointerId || session.boardId !== board.boardId) {
      return;
    }
    const deltaX = event.clientX - session.startClientX;
    const deltaY = event.clientY - session.startClientY;
    if (!session.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD_PX) return;
    session.moved = true;
    const size = resizeBoardSheetByDelta({
      width: session.startWidth,
      height: session.startHeight,
      deltaX,
      deltaY,
      zoom: session.zoom,
    });
    const current = currentSheet(board);
    updatePreview({
      boardId: board.boardId,
      x: current.x,
      y: current.y,
      width: size.width,
      height: size.height,
    });
  }

  function finishResizeDrag(
    event: PointerEvent<HTMLButtonElement>,
    board: BoardListView,
    commit: boolean,
  ): void {
    const session = resizeSessionRef.current;
    if (!session || session.pointerId !== event.pointerId || session.boardId !== board.boardId) {
      return;
    }
    resizeSessionRef.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore capture release failures during cancel/unmount.
      }
    }
    const currentPreview = previewRef.current;
    if (commit && session.moved && currentPreview && currentPreview.boardId === board.boardId) {
      void commitSheet(board, currentPreview);
      return;
    }
    updatePreview(null);
  }

  function handleResizeKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    board: BoardListView,
  ): void {
    const step = event.shiftKey ? KEYBOARD_STEP_LARGE_WORLD : KEYBOARD_STEP_WORLD;
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!canMoveBoard(board) || savingBoardIdRef.current === board.boardId) return;
    const current = currentSheet(board);
    const size = resizeBoardSheetByKeyboard({
      width: current.width,
      height: current.height,
      key: event.key,
      step,
    });
    if (!size) return;
    if (size.width === current.width && size.height === current.height) return;
    updatePreview({
      boardId: board.boardId,
      x: current.x,
      y: current.y,
      width: size.width,
      height: size.height,
    });
    scheduleKeyboardCommit(board);
  }

  function getHandleProps(board: BoardListView) {
    const disabled = savingBoardId === board.boardId;
    return {
      disabled,
      "aria-busy": disabled,
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => handlePointerDown(event, board),
      onPointerMove: (event: PointerEvent<HTMLButtonElement>) => handlePointerMove(event, board),
      onPointerUp: (event: PointerEvent<HTMLButtonElement>) =>
        finishPointerDrag(event, board, true),
      onPointerCancel: (event: PointerEvent<HTMLButtonElement>) =>
        finishPointerDrag(event, board, false),
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => handleKeyDown(event, board),
    };
  }

  function getResizeHandleProps(board: BoardListView) {
    const disabled = savingBoardId === board.boardId;
    return {
      disabled,
      "aria-busy": disabled,
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) =>
        handleResizePointerDown(event, board),
      onPointerMove: (event: PointerEvent<HTMLButtonElement>) =>
        handleResizePointerMove(event, board),
      onPointerUp: (event: PointerEvent<HTMLButtonElement>) => finishResizeDrag(event, board, true),
      onPointerCancel: (event: PointerEvent<HTMLButtonElement>) =>
        finishResizeDrag(event, board, false),
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => handleResizeKeyDown(event, board),
    };
  }

  function reload(): void {
    setErrorMessage(null);
    updatePreview(null);
    void onReloadBoards();
  }

  return {
    previewBoardId: preview?.boardId ?? null,
    savingBoardId,
    errorMessage,
    sheetForBoard,
    canMoveBoard,
    canUndoSheet,
    canRedoSheet,
    undoSheet: (board: BoardListView) => {
      void applyHistoryMove(board, "undo");
    },
    redoSheet: (board: BoardListView) => {
      void applyHistoryMove(board, "redo");
    },
    getHandleProps,
    getResizeHandleProps,
    reload,
  };
}
