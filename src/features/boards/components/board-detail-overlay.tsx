"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { useBoardDetail } from "../hooks/use-board-detail";
import { useBoardDialog } from "../hooks/use-board-dialog";
import type { BoardDetailView, BoardListView } from "../types";
import { canManageBoardForViewer } from "../utils/board-permissions";
import { buildBoardReactionSummaryLines } from "../utils/board-reaction-summary";
import { BoardDetailStage } from "./board-detail-stage";
import { BoardDetailSummary } from "./board-detail-summary";
import { BoardLifecyclePanel } from "./board-lifecycle-panel";
import { BoardMediaPanel } from "./board-media-panel";
import { BoardSettingsForm } from "./board-settings-form";

export type BoardDetailOverlayProps = {
  familyId: string;
  boardId: string;
  initialBoard: BoardListView | null;
  timezone: string;
  currentUserId: string;
  canManageAllBoards: boolean;
  onClose: () => void;
  onBoardSynced: (detail: BoardDetailView) => void;
  onBoardDeleted: (boardId: string) => void;
};

/**
 * Full-screen read-only sheet preview plus create-image, metadata edit,
 * archive/unarchive, and confirmed permanent delete controls.
 */
export function BoardDetailOverlay({
  familyId,
  boardId,
  initialBoard,
  timezone,
  currentUserId,
  canManageAllBoards,
  onClose,
  onBoardSynced,
  onBoardDeleted,
}: BoardDetailOverlayProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  useBoardDialog({ onClose, dialogRef, closeButtonRef });
  const state = useBoardDetail({ familyId, boardId, onBoardSynced });
  const detail = state.detail;
  const title = detail?.name ?? initialBoard?.name ?? BOARDS_CONTENT.title;
  const canManage = detail
    ? canManageBoardForViewer({
        creatorUserId: detail.creatorUserId,
        currentUserId,
        canManageAllBoards,
      })
    : false;
  const reactionLines = detail ? buildBoardReactionSummaryLines(detail.objects) : [];
  const showEmptySheet = detail !== null && detail.objects.length === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="board-detail-title"
      className="our-board-overlay"
      ref={dialogRef}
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
          <div className="our-board-detail-layout">
            <div className="our-board-detail-main">
              <BoardDetailStage familyId={familyId} board={detail} />
              {state.noticeMessage ? (
                <p role="status" className="our-board-notice our-notice-reveal">
                  {state.noticeMessage}
                </p>
              ) : null}
              {showEmptySheet ? (
                <div className="our-board-detail-card">
                  <h3 className="font-serif text-h3 font-semibold text-foreground">
                    {BOARDS_CONTENT.detailSheetEmptyTitle}
                  </h3>
                  <p className="mt-1 text-meta text-ink-2">
                    {BOARDS_CONTENT.detailSheetEmptyDescription}
                  </p>
                </div>
              ) : null}
              {reactionLines.length > 0 ? (
                <section
                  aria-labelledby="board-reaction-summary-title"
                  className="our-board-detail-card"
                >
                  <h3
                    id="board-reaction-summary-title"
                    className="font-serif text-h3 font-semibold text-foreground"
                  >
                    {BOARDS_CONTENT.reactionSummaryTitle}
                  </h3>
                  <ul className="our-board-reaction-summary mt-2">
                    {reactionLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
            <aside className="our-board-detail-side">
              <BoardDetailSummary board={detail} timezone={timezone} />
              {detail.archived ? (
                <p className="our-board-readonly-note">{BOARDS_CONTENT.mediaReadOnlyNote}</p>
              ) : null}
              {!detail.archived ? (
                <BoardMediaPanel
                  familyId={familyId}
                  board={detail}
                  onObjectAdded={state.applyObjectAdded}
                />
              ) : null}
              {canManage && !detail.archived ? (
                <BoardSettingsForm
                  key={`settings-${detail.boardId}-${detail.boardRevision}`}
                  familyId={familyId}
                  board={detail}
                  onUpdated={state.applyBoardUpdate}
                  onReload={state.reload}
                />
              ) : null}
              {canManage ? (
                <BoardLifecyclePanel
                  key={`lifecycle-${detail.boardId}-${detail.boardRevision}`}
                  familyId={familyId}
                  board={detail}
                  onUpdated={state.applyBoardUpdate}
                  onDeleted={() => onBoardDeleted(boardId)}
                  onReload={state.reload}
                />
              ) : null}
              {!canManage ? (
                <p className="our-board-readonly-note">
                  {detail.archived
                    ? BOARDS_CONTENT.mediaReadOnlyNote
                    : BOARDS_CONTENT.readOnlyMemberNote}
                </p>
              ) : null}
            </aside>
          </div>
        ) : null}
      </div>
    </div>
  );
}
