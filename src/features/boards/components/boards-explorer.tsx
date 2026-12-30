"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { useBoardsWall } from "../hooks/use-boards-wall";
import type { BoardListView, BoardMemberOption } from "../types";
import { createBoardHistoryStore } from "../utils/board-history-store";
import { BoardCreatePanel } from "./board-create-panel";
import { BoardDetailOverlay } from "./board-detail-overlay";
import { BoardsCanvas } from "./boards-canvas";

export type BoardsExplorerProps = {
  familyId: string;
  timezone: string;
  currentUserId: string;
  canManageAllBoards: boolean;
  initialItems: readonly BoardListView[];
  initialPageInfo: {
    nextCursor: string | null;
    hasMore: boolean;
  };
  members: readonly BoardMemberOption[];
};

/** Client Family board space: create panel, freeform canvas, and detail overlay. */
export function BoardsExplorer({
  familyId,
  timezone,
  currentUserId,
  canManageAllBoards,
  initialItems,
  initialPageInfo,
  members,
}: BoardsExplorerProps) {
  const wall = useBoardsWall({ familyId, initialItems, initialPageInfo });
  const [historyStore] = useState(createBoardHistoryStore);
  const createButtonLabel = wall.createOpen
    ? BOARDS_CONTENT.createClosePanel
    : BOARDS_CONTENT.createCta;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="font-serif text-h2 font-semibold text-foreground">
            {BOARDS_CONTENT.familyBoardsHeading}
          </h2>
          <p className="text-meta text-muted">
            {`${wall.items.length} ${BOARDS_CONTENT.countSuffix}`}
          </p>
        </div>
        <Button
          type="button"
          variant={wall.createOpen ? "secondary" : "primary"}
          aria-expanded={wall.createOpen}
          onClick={wall.createOpen ? wall.closeCreatePanel : wall.openCreatePanel}
        >
          {createButtonLabel}
        </Button>
      </div>
      {wall.noticeMessage ? (
        <p
          role="status"
          className="our-notice-reveal rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5 text-meta font-medium text-success"
        >
          {wall.noticeMessage}
        </p>
      ) : null}
      {wall.createOpen ? (
        <BoardCreatePanel
          familyId={familyId}
          onCreated={wall.handleBoardCreated}
          onClose={wall.closeCreatePanel}
        />
      ) : null}
      <BoardsCanvas
        familyId={familyId}
        boards={wall.items}
        currentUserId={currentUserId}
        canManageAllBoards={canManageAllBoards}
        historyStore={historyStore}
        fitSignal={wall.fitSignal}
        onBoardOpen={wall.openBoard}
        onBoardUpdated={wall.handleBoardUpdated}
        onReloadBoards={wall.refresh}
      />
      {wall.loadMoreError ? (
        <p role="alert" className="our-notice-reveal text-center text-meta font-medium text-danger">
          {`${BOARDS_CONTENT.loadMoreErrorPrefix}${wall.loadMoreError}`}
        </p>
      ) : null}
      {wall.pageInfo.hasMore ? (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="secondary"
            disabled={wall.loadingMore}
            onClick={() => {
              void wall.loadMore();
            }}
          >
            {wall.loadingMore ? BOARDS_CONTENT.loadingMore : BOARDS_CONTENT.loadMore}
          </Button>
        </div>
      ) : null}
      {wall.selectedBoardId ? (
        <BoardDetailOverlay
          key={wall.selectedBoardId}
          familyId={familyId}
          boardId={wall.selectedBoardId}
          initialBoard={wall.selectedBoard}
          timezone={timezone}
          currentUserId={currentUserId}
          canManageAllBoards={canManageAllBoards}
          members={members}
          historyStore={historyStore}
          onClose={wall.closeBoard}
          onBoardSynced={wall.syncBoardDetail}
          onBoardDeleted={(boardId) => {
            historyStore.remove(boardId);
            wall.handleBoardDeleted(boardId);
          }}
        />
      ) : null}
    </div>
  );
}
