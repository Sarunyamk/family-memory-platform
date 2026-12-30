"use client";

import { useEffect, useRef, useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { BOARD_WALL_PAGE_SIZE, BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardDetailView, BoardListView, BoardView } from "../types";
import {
  mergeBoardDetailIntoListItem,
  mergeBoardViewIntoListItem,
  toBoardListItem,
  upsertBoardListItem,
} from "../utils/board-list-state";
import { findOpenBoardSheetPosition } from "../utils/find-open-board-sheet-position";
import { requestListBoards } from "../utils/request-list-boards";
import { requestUpdateBoardSheetLayout } from "../utils/request-update-board-sheet-layout";

export type BoardPageInfo = {
  nextCursor: string | null;
  hasMore: boolean;
};

export type UseBoardsWallParams = {
  familyId: string;
  initialItems: readonly BoardListView[];
  initialPageInfo: BoardPageInfo;
};

/**
 * Family board canvas state: cursor pagination, create panel visibility,
 * selected overlay board, canvas refit signal, and local list synchronization
 * after detail mutations, sheet placement saves, and deletes.
 */
export function useBoardsWall({ familyId, initialItems, initialPageInfo }: UseBoardsWallParams) {
  const [items, setItems] = useState<readonly BoardListView[]>(initialItems);
  const [pageInfo, setPageInfo] = useState<BoardPageInfo>(initialPageInfo);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [fitSignal, setFitSignal] = useState(0);
  const requestSequence = useRef(0);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  async function loadMore(): Promise<void> {
    if (loadingMore || !pageInfo.nextCursor) return;
    const sequence = requestSequence.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    const envelope = await requestListBoards({
      familyId,
      cursor: pageInfo.nextCursor,
      limit: BOARD_WALL_PAGE_SIZE,
    });
    if (requestSequence.current !== sequence) {
      setLoadingMore(false);
      return;
    }
    setLoadingMore(false);
    if (!envelope.ok) {
      setLoadMoreError(formatApiErrorNotice(envelope.error));
      return;
    }
    setItems((current) =>
      envelope.data.items.reduce<readonly BoardListView[]>(
        (accumulated, item) => upsertBoardListItem(accumulated, item),
        current,
      ),
    );
    setPageInfo(envelope.data.pageInfo);
  }

  async function refresh(): Promise<void> {
    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    setLoadMoreError(null);
    const envelope = await requestListBoards({ familyId, limit: BOARD_WALL_PAGE_SIZE });
    if (requestSequence.current !== sequence) return;
    if (!envelope.ok) {
      setLoadMoreError(formatApiErrorNotice(envelope.error));
      return;
    }
    setItems(envelope.data.items);
    setPageInfo(envelope.data.pageInfo);
  }

  function openCreatePanel(): void {
    setCreateOpen(true);
    setNoticeMessage(null);
    setLoadMoreError(null);
  }

  function closeCreatePanel(): void {
    setCreateOpen(false);
  }

  async function handleBoardCreated(created: BoardView): Promise<void> {
    const slot = findOpenBoardSheetPosition({
      sheets: itemsRef.current.map((item) => item.sheet),
      width: created.sheet.width,
      height: created.sheet.height,
    });
    let view = created;
    let placementFailed = false;
    if (slot.x !== created.sheet.x || slot.y !== created.sheet.y) {
      const placed = await requestUpdateBoardSheetLayout({
        familyId,
        boardId: created.boardId,
        input: {
          x: slot.x,
          y: slot.y,
          width: created.sheet.width,
          height: created.sheet.height,
          expectedSpaceRevision: created.spaceRevision,
        },
        idempotencyKey: globalThis.crypto.randomUUID(),
      });
      if (placed.ok) {
        view = placed.data;
      } else {
        placementFailed = true;
      }
    }
    setItems((current) => upsertBoardListItem(current, toBoardListItem(view)));
    setCreateOpen(false);
    setNoticeMessage(
      placementFailed ? BOARDS_CONTENT.placementFallbackNotice : BOARDS_CONTENT.createSuccess,
    );
    setFitSignal((value) => value + 1);
  }

  function syncBoardDetail(detail: BoardDetailView): void {
    setItems((current) =>
      current.map((item) =>
        item.boardId === detail.boardId ? mergeBoardDetailIntoListItem(item, detail) : item,
      ),
    );
  }

  function handleBoardUpdated(view: BoardView): void {
    setItems((current) =>
      current.map((item) =>
        item.boardId === view.boardId ? mergeBoardViewIntoListItem(item, view) : item,
      ),
    );
  }

  function handleBoardDeleted(boardId: string): void {
    setItems((current) => current.filter((item) => item.boardId !== boardId));
    setSelectedBoardId(null);
    setNoticeMessage(BOARDS_CONTENT.deleteSuccess);
  }

  function openBoard(boardId: string): void {
    setSelectedBoardId(boardId);
    setCreateOpen(false);
    setNoticeMessage(null);
  }

  function closeBoard(): void {
    setSelectedBoardId(null);
  }

  const selectedBoard = items.find((item) => item.boardId === selectedBoardId) ?? null;

  return {
    items,
    pageInfo,
    loadingMore,
    loadMoreError,
    createOpen,
    selectedBoardId,
    selectedBoard,
    noticeMessage,
    fitSignal,
    loadMore,
    refresh,
    openCreatePanel,
    closeCreatePanel,
    handleBoardCreated,
    syncBoardDetail,
    handleBoardUpdated,
    handleBoardDeleted,
    openBoard,
    closeBoard,
  };
}
