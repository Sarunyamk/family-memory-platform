"use client";

import { useEffect, useRef, useState } from "react";
import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { useBoardSheetPlacement } from "../hooks/use-board-sheet-placement";
import { useBoardViewport } from "../hooks/use-board-viewport";
import type { BoardListView, BoardView } from "../types";
import type { BoardHistoryStore } from "../utils/board-history-store";
import { boardMoodDurationMs, buildBoardMoodStyle } from "../utils/board-motion";
import { buildBoardSheetStyle } from "../utils/board-object-preview-style";
import { BoardCanvasSheet } from "./board-canvas-sheet";

export type BoardsCanvasProps = {
  familyId: string;
  boards: readonly BoardListView[];
  currentUserId: string;
  canManageAllBoards: boolean;
  historyStore: BoardHistoryStore;
  fitSignal: number;
  onBoardOpen: (boardId: string) => void;
  onBoardUpdated: (view: BoardView) => void;
  onReloadBoards: () => Promise<void> | void;
};

/**
 * Freeform Family board canvas: board sheets sit at their saved sheet x/y and
 * size, pan/zoom like a collaborative whiteboard, and managers can drag the
 * corner handle (or use arrow keys) to move sheets.
 */
export function BoardsCanvas({
  familyId,
  boards,
  currentUserId,
  canManageAllBoards,
  historyStore,
  fitSignal,
  onBoardOpen,
  onBoardUpdated,
  onReloadBoards,
}: BoardsCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const sheets = boards.map((board) => board.sheet);
  const viewport = useBoardViewport({ viewportRef, sheets, fitSignal });
  const placement = useBoardSheetPlacement({
    familyId,
    currentUserId,
    canManageAllBoards,
    zoom: viewport.view.zoom,
    historyStore,
    onBoardUpdated,
    onReloadBoards,
  });
  const hasBoards = boards.length > 0;
  const anyMovable = boards.some((board) => placement.canMoveBoard(board));
  const [shuffling, setShuffling] = useState(false);
  const shuffleTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      const timer = shuffleTimerRef.current;
      shuffleTimerRef.current = null;
      void (timer !== null ? window.clearTimeout(timer) : undefined);
    },
    [],
  );

  function handleShuffleCards(): void {
    const canShuffle = !shuffling && boards.length > 0 && placement.savingBoardId === null;
    const maxStaggerMs = Math.min(Math.max(boards.length - 1, 0), 8) * 40;
    const durationMs = boardMoodDurationMs("playful") + maxStaggerMs + 160;
    const run = () => {
      setShuffling(true);
      shuffleTimerRef.current = window.setTimeout(() => {
        shuffleTimerRef.current = null;
        setShuffling(false);
      }, durationMs);
    };
    void (canShuffle ? run() : undefined);
  }

  return (
    <div className="flex flex-col gap-2" style={buildBoardMoodStyle("playful")}>
      {placement.errorMessage ? (
        <div
          role="alert"
          className="our-notice-reveal flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2 text-meta font-medium text-danger"
        >
          <span>{placement.errorMessage}</span>
          <Button type="button" variant="secondary" onClick={placement.reload}>
            {BOARDS_CONTENT.placementReload}
          </Button>
        </div>
      ) : null}
      <div
        ref={viewportRef}
        className="our-board-canvas-viewport"
        style={viewport.canvasStyle}
        role="group"
        aria-label={BOARDS_CONTENT.canvasAriaLabel}
        data-panning={viewport.isPanning ? "true" : "false"}
        {...viewport.pointerHandlers}
      >
        <div className="our-board-canvas-world" style={viewport.worldStyle}>
          {boards.map((board, index) => {
            const sheet = placement.sheetForBoard(board);
            const canMove = placement.canMoveBoard(board);
            const canUndoSheet = placement.canUndoSheet(board);
            const canRedoSheet = placement.canRedoSheet(board);
            return (
              <div
                key={board.boardId}
                className="our-board-canvas-sheet-wrap"
                data-dragging={placement.previewBoardId === board.boardId ? "true" : "false"}
                data-shuffling={shuffling ? "true" : "false"}
                data-sheet-x={sheet.x}
                data-sheet-y={sheet.y}
                style={{
                  ...buildBoardSheetStyle(index),
                  left: `${sheet.x}px`,
                  top: `${sheet.y}px`,
                  width: `${sheet.width}px`,
                  height: `${sheet.height}px`,
                }}
              >
                <BoardCanvasSheet board={board} onOpen={onBoardOpen} />
                {canUndoSheet || canRedoSheet ? (
                  <div
                    className="our-board-sheet-history"
                    role="group"
                    aria-label={`${BOARDS_CONTENT.sheetHistoryControlsLabel}: ${board.name}`}
                  >
                    <button
                      type="button"
                      className="our-board-sheet-history-button"
                      aria-label={`${BOARDS_CONTENT.sheetUndoAction}: ${board.name}`}
                      disabled={!canUndoSheet}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation();
                        placement.undoSheet(board);
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="our-board-sheet-history-icon"
                      >
                        <path
                          d="M9 7 4 12l5 5M4 12h9a5 5 0 0 1 5 5v1"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="our-board-sheet-history-button"
                      aria-label={`${BOARDS_CONTENT.sheetRedoAction}: ${board.name}`}
                      disabled={!canRedoSheet}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation();
                        placement.redoSheet(board);
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="our-board-sheet-history-icon"
                      >
                        <path
                          d="m15 7 5 5-5 5M20 12h-9a5 5 0 0 0-5 5v1"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                ) : null}
                {canMove ? (
                  <>
                    <button
                      type="button"
                      className="our-board-sheet-drag-handle"
                      aria-label={`${BOARDS_CONTENT.placementHandlePrefix}: ${board.name}`}
                      title={BOARDS_CONTENT.placementHandleHint}
                      {...placement.getHandleProps(board)}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="our-board-sheet-drag-icon"
                      >
                        <path
                          d="M12 3.5v17M3.5 12h17M12 3.5 9.5 6M12 3.5 14.5 6M12 20.5 9.5 18M12 20.5l2.5-2.5M3.5 12 6 9.5M3.5 12 6 14.5M20.5 12 18 9.5M20.5 12 18 14.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="our-board-sheet-resize-handle"
                      aria-label={`${BOARDS_CONTENT.resizeHandlePrefix}: ${board.name}`}
                      title={BOARDS_CONTENT.resizeHandleHint}
                      {...placement.getResizeHandleProps(board)}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="our-board-sheet-resize-icon"
                      >
                        <path
                          d="M4 8v12h12M4 12v8h8M4 16v4h4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
        {!hasBoards ? (
          <div className="our-board-canvas-empty">
            <div className="our-board-canvas-empty-card">
              <EmptyState
                illustration={<AtteeMascot size="sm" state="empty" className="mx-auto" />}
                title={BOARDS_CONTENT.wallEmptyTitle}
                description={BOARDS_CONTENT.wallEmptyDescription}
              />
            </div>
          </div>
        ) : null}
        {hasBoards ? (
          <>
            <p className="our-board-canvas-hint" aria-hidden="true">
              <span className="our-board-canvas-hint-desktop">
                {BOARDS_CONTENT.canvasHintDesktop}
              </span>
              <span className="our-board-canvas-hint-mobile">
                {BOARDS_CONTENT.canvasHintMobile}
              </span>
            </p>
            <div
              className="our-board-canvas-controls"
              role="group"
              aria-label={BOARDS_CONTENT.canvasControlsLabel}
            >
              <button
                type="button"
                className="our-board-canvas-zoom-button"
                aria-label={BOARDS_CONTENT.zoomOutAction}
                disabled={!viewport.canZoomOut}
                onClick={viewport.zoomOut}
              >
                −
              </button>
              <span className="our-board-canvas-zoom-value" aria-live="off">
                {`${viewport.zoomPercent}%`}
              </span>
              <button
                type="button"
                className="our-board-canvas-zoom-button"
                aria-label={BOARDS_CONTENT.zoomInAction}
                disabled={!viewport.canZoomIn}
                onClick={viewport.zoomIn}
              >
                +
              </button>
              <button
                type="button"
                className="our-board-canvas-fit-button"
                onClick={viewport.fitView}
              >
                {BOARDS_CONTENT.fitViewAction}
              </button>
              <button
                type="button"
                className="our-board-canvas-shuffle-button"
                aria-label={BOARDS_CONTENT.shuffleCardsLabel}
                title={BOARDS_CONTENT.shuffleCardsHint}
                disabled={shuffling || placement.savingBoardId !== null}
                onClick={handleShuffleCards}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="our-board-canvas-shuffle-icon"
                >
                  <path
                    d="M4 7h3.2c2.4 0 4 1.2 5.4 3.4l2.8 4.2c1.4 2.2 3 3.4 5.4 3.4H20M4 17h3.2c1.5 0 2.7-.5 3.7-1.4M20 7h-3.2c-1.5 0-2.7.5-3.7 1.4M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </>
        ) : null}
        {placement.savingBoardId ? (
          <p role="status" className="our-board-canvas-saving">
            {BOARDS_CONTENT.placementSaving}
          </p>
        ) : null}
      </div>
      {anyMovable ? <p className="text-meta text-muted">{BOARDS_CONTENT.placementHelp}</p> : null}
    </div>
  );
}
