"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { useBoardDetail } from "../hooks/use-board-detail";
import { useBoardDialog } from "../hooks/use-board-dialog";
import type { BoardDetailView, BoardListView, BoardMemberOption } from "../types";
import type { BoardHistoryStore } from "../utils/board-history-store";
import { BoardDetailWorkspace } from "./board-detail-workspace";

export type BoardDetailOverlayProps = {
  familyId: string;
  boardId: string;
  initialBoard: BoardListView | null;
  timezone: string;
  currentUserId: string;
  canManageAllBoards: boolean;
  members: readonly BoardMemberOption[];
  historyStore: BoardHistoryStore;
  onClose: () => void;
  onBoardSynced: (detail: BoardDetailView) => void;
  onBoardDeleted: (boardId: string) => void;
};

/**
 * Full-screen board dialog shell: dialog focus/Escape handling, fresh detail
 * loading/error, and the interactive board workspace.
 */
export function BoardDetailOverlay({
  familyId,
  boardId,
  initialBoard,
  timezone,
  currentUserId,
  canManageAllBoards,
  members,
  historyStore,
  onClose,
  onBoardSynced,
  onBoardDeleted,
}: BoardDetailOverlayProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialog = useBoardDialog({ onClose, dialogRef, closeButtonRef });
  const state = useBoardDetail({
    familyId,
    boardId,
    onBoardSynced,
    onBoardDeleted: () => onBoardDeleted(boardId),
  });
  const detail = state.detail;
  const title = detail?.name ?? initialBoard?.name ?? BOARDS_CONTENT.title;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="board-detail-title"
      className="our-board-overlay"
      ref={dialogRef}
      onKeyDown={dialog.handleKeyDown}
    >
      <span aria-hidden="true" className="our-board-overlay-glow" />
      <div className="our-board-overlay-bar">
        <button ref={closeButtonRef} type="button" className="our-board-pill" onClick={onClose}>
          {BOARDS_CONTENT.closeOverlay}
        </button>
        <h2 id="board-detail-title" className="our-board-overlay-brand">
          {title}
        </h2>
      </div>
      <div className="our-board-overlay-scroll">
        {state.phase === "loading" ? (
          <div className="our-board-overlay-state">
            <p role="status" className="our-board-overlay-loading">
              {BOARDS_CONTENT.detailLoading}
            </p>
          </div>
        ) : null}
        {state.phase === "error" ? (
          <div role="alert" className="our-board-overlay-error">
            <p className="font-serif text-h3 font-semibold text-foreground">
              {BOARDS_CONTENT.detailErrorTitle}
            </p>
            <p className="text-meta font-medium text-danger">{state.errorMessage}</p>
            <Button type="button" variant="secondary" onClick={state.reload}>
              {BOARDS_CONTENT.detailRetry}
            </Button>
          </div>
        ) : null}
        {detail ? (
          <BoardDetailWorkspace
            familyId={familyId}
            timezone={timezone}
            currentUserId={currentUserId}
            canManageAllBoards={canManageAllBoards}
            detail={detail}
            members={members}
            activeEdits={state.activeEdits}
            realtime={state.realtime}
            noticeMessage={state.noticeMessage}
            historyStore={historyStore}
            onBoardUpdated={state.applyBoardUpdate}
            onReload={state.reload}
            onBoardDeleted={() => onBoardDeleted(boardId)}
            onObjectAdded={state.applyObjectAdded}
            onObjectUpdated={state.applyObjectUpdated}
            onObjectDeleted={state.applyObjectDeleted}
            onReactionUpdated={state.applyObjectReaction}
          />
        ) : null}
      </div>
    </div>
  );
}
