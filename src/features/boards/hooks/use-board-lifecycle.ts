"use client";

import { useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardDetailView, BoardView } from "../types";
import { isBoardRevisionConflict } from "../utils/board-errors";
import { requestBoardLifecycleAction } from "../utils/request-board-lifecycle-action";
import { requestDeleteBoard } from "../utils/request-delete-board";

export type BoardLifecyclePendingAction = "archive" | "unarchive" | "delete" | null;

export function useBoardLifecycle(params: {
  familyId: string;
  board: BoardDetailView;
  onUpdated: (view: BoardView, notice: string) => void;
  onDeleted: () => void;
  onReload: () => void;
}) {
  const { familyId, board, onUpdated, onDeleted, onReload } = params;
  const [pendingAction, setPendingAction] = useState<BoardLifecyclePendingAction>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function executeLifecycle(action: "archive" | "unarchive"): Promise<void> {
    if (pendingAction) return;
    setPendingAction(action);
    setErrorMessage(null);
    setConflict(false);
    const envelope = await requestBoardLifecycleAction({
      familyId,
      boardId: board.boardId,
      action,
      expectedBoardRevision: board.boardRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      if (isBoardRevisionConflict(envelope.error)) {
        setConflict(true);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    onUpdated(
      envelope.data,
      action === "archive" ? BOARDS_CONTENT.archiveSuccess : BOARDS_CONTENT.unarchiveSuccess,
    );
  }

  function requestDelete(): void {
    if (pendingAction) return;
    setConfirmDeleteOpen(true);
    setErrorMessage(null);
    setConflict(false);
  }

  function cancelDelete(): void {
    if (pendingAction === "delete") return;
    setConfirmDeleteOpen(false);
  }

  async function confirmDelete(): Promise<void> {
    if (pendingAction) return;
    setPendingAction("delete");
    setErrorMessage(null);
    setConflict(false);
    const envelope = await requestDeleteBoard({
      familyId,
      boardId: board.boardId,
      expectedBoardRevision: board.boardRevision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingAction(null);
    if (!envelope.ok) {
      if (isBoardRevisionConflict(envelope.error)) {
        setConflict(true);
        return;
      }
      setErrorMessage(formatApiErrorNotice(envelope.error));
      return;
    }
    setConfirmDeleteOpen(false);
    onDeleted();
  }

  return {
    pendingAction,
    confirmDeleteOpen,
    conflict,
    errorMessage,
    archive: () => {
      void executeLifecycle("archive");
    },
    unarchive: () => {
      void executeLifecycle("unarchive");
    },
    requestDelete,
    cancelDelete,
    confirmDelete: () => {
      void confirmDelete();
    },
    reload: onReload,
  };
}
