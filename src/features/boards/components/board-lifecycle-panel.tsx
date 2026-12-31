"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { useBoardLifecycle } from "../hooks/use-board-lifecycle";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import type { BoardDetailView, BoardView } from "../types";
import { BoardConflictNotice } from "./board-conflict-notice";

export type BoardLifecyclePanelProps = {
  familyId: string;
  board: BoardDetailView;
  onUpdated: (view: BoardView, notice: string) => void;
  onDeleted: () => void;
  onReload: () => void;
};

/** Manager-only archive/unarchive and confirmed permanent delete controls. */
export function BoardLifecyclePanel({
  familyId,
  board,
  onUpdated,
  onDeleted,
  onReload,
}: BoardLifecyclePanelProps) {
  const lifecycle = useBoardLifecycle({
    familyId,
    board,
    onUpdated,
    onDeleted,
    onReload,
  });
  const working = lifecycle.pendingAction !== null;
  const deleteWorking = lifecycle.pendingAction === "delete";
  const deleteTriggerRef = useRef<HTMLButtonElement>(null);
  const deleteConfirmRef = useRef<HTMLDivElement>(null);
  const deleteCancelRef = useRef<HTMLButtonElement>(null);
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: lifecycle.confirmDeleteOpen,
    busy: working,
    onCancel: lifecycle.cancelDelete,
    triggerRef: deleteTriggerRef,
    containerRef: deleteConfirmRef,
    cancelRef: deleteCancelRef,
  });
  return (
    <section aria-labelledby="board-lifecycle-title" className="our-board-detail-card">
      <div className="flex flex-col gap-1">
        <h3 id="board-lifecycle-title" className="font-serif text-h3 font-semibold text-foreground">
          {BOARDS_CONTENT.editSectionTitle}
        </h3>
        <p className="text-meta text-ink-2">{BOARDS_CONTENT.editSectionDescription}</p>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {lifecycle.conflict ? <BoardConflictNotice onReload={lifecycle.reload} /> : null}
        {lifecycle.errorMessage ? (
          <div
            role="alert"
            className="our-notice-reveal flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2 text-meta font-medium text-danger"
          >
            <span>{lifecycle.errorMessage}</span>
            <Button type="button" variant="secondary" onClick={lifecycle.reload}>
              {BOARDS_CONTENT.mutationRefresh}
            </Button>
          </div>
        ) : null}
        {lifecycle.confirmDeleteOpen ? (
          <div
            ref={deleteConfirmRef}
            role="alertdialog"
            aria-labelledby="board-delete-confirm-title"
            className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
            onKeyDown={confirmDialogKeyDown}
          >
            <div className="flex flex-col gap-1">
              <p
                id="board-delete-confirm-title"
                className="font-serif text-label font-semibold text-foreground"
              >
                {BOARDS_CONTENT.deleteConfirmTitle}
              </p>
              <p className="text-meta text-ink-2">{BOARDS_CONTENT.deleteConfirmDescription}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="danger"
                disabled={working}
                onClick={lifecycle.confirmDelete}
              >
                {deleteWorking ? BOARDS_CONTENT.deleteWorking : BOARDS_CONTENT.deleteConfirmAction}
              </Button>
              <Button
                ref={deleteCancelRef}
                type="button"
                variant="secondary"
                disabled={working}
                onClick={lifecycle.cancelDelete}
              >
                {BOARDS_CONTENT.deleteCancel}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            {board.archived ? (
              <Button
                type="button"
                variant="primary"
                disabled={working}
                onClick={lifecycle.unarchive}
              >
                {lifecycle.pendingAction === "unarchive"
                  ? BOARDS_CONTENT.unarchiveWorking
                  : BOARDS_CONTENT.unarchiveAction}
              </Button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                disabled={working}
                onClick={lifecycle.archive}
              >
                {lifecycle.pendingAction === "archive"
                  ? BOARDS_CONTENT.archiveWorking
                  : BOARDS_CONTENT.archiveAction}
              </Button>
            )}
            <Button
              ref={deleteTriggerRef}
              type="button"
              variant="danger"
              disabled={working}
              onClick={lifecycle.requestDelete}
            >
              {BOARDS_CONTENT.deleteAction}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
