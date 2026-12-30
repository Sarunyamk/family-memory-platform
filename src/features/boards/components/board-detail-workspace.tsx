"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { BoardActiveEditSummaryView } from "@/domain/schemas/board-realtime";
import { BOARDS_CONTENT } from "../constants/boards-content";
import { useBoardObjectEditor } from "../hooks/use-board-object-editor";
import type { BoardRealtimeController } from "../hooks/use-board-realtime";
import type {
  BoardDetailView,
  BoardMemberOption,
  BoardObjectReactionStateView,
  BoardObjectView,
  BoardView,
} from "../types";
import { canManageBoardForViewer } from "../utils/board-permissions";
import type { BoardHistoryStore } from "../utils/board-history-store";
import { boardMoodDurationMs, buildBoardMoodStyle } from "../utils/board-motion";
import { buildBoardReactionSummaryLines } from "../utils/board-reaction-summary";
import { BoardAddObjectBar } from "./board-add-object-bar";
import { BoardDetailStage } from "./board-detail-stage";
import { BoardDetailSummary } from "./board-detail-summary";
import { BoardHistoryControls } from "./board-history-controls";
import { BoardLifecyclePanel } from "./board-lifecycle-panel";
import { BoardMediaPanel } from "./board-media-panel";
import { BoardObjectInspector } from "./board-object-inspector";
import { BoardRealtimeStatus } from "./board-realtime-status";
import { BoardSettingsForm } from "./board-settings-form";

export type BoardDetailWorkspaceProps = {
  familyId: string;
  timezone: string;
  currentUserId: string;
  canManageAllBoards: boolean;
  detail: BoardDetailView;
  members: readonly BoardMemberOption[];
  activeEdits: readonly BoardActiveEditSummaryView[];
  realtime: BoardRealtimeController;
  noticeMessage: string | null;
  historyStore: BoardHistoryStore;
  onBoardUpdated: (view: BoardView, notice: string) => void;
  onReload: () => void;
  onBoardDeleted: () => void;
  onObjectAdded: (object: BoardObjectView, notice: string) => void;
  onObjectUpdated: (object: BoardObjectView) => void;
  onObjectDeleted: (objectId: string) => void;
  onReactionUpdated: (objectId: string, reactions: BoardObjectReactionStateView) => void;
};

/**
 * Loaded board workspace: toolbar + interactive stage + selected-object
 * inspector + media/settings/lifecycle panels.
 */
export function BoardDetailWorkspace({
  familyId,
  timezone,
  currentUserId,
  canManageAllBoards,
  detail,
  members,
  activeEdits,
  realtime,
  noticeMessage,
  historyStore,
  onBoardUpdated,
  onReload,
  onBoardDeleted,
  onObjectAdded,
  onObjectUpdated,
  onObjectDeleted,
  onReactionUpdated,
}: BoardDetailWorkspaceProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const editor = useBoardObjectEditor({
    familyId,
    board: detail,
    currentUserId,
    canManageAllBoards,
    stageRef,
    realtimeConnectionId: realtime.connectionId,
    historyStore,
    onSheetUpdated: (view) => onBoardUpdated(view, ""),
    onObjectAdded,
    onObjectUpdated,
    onObjectDeleted,
    onReactionUpdated,
    onReloadBoard: onReload,
  });
  const [enteringObjectId, setEnteringObjectId] = useState<string | null>(null);
  const enteringTimerRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      const timer = enteringTimerRef.current;
      enteringTimerRef.current = null;
      void (timer !== null ? window.clearTimeout(timer) : undefined);
    },
    [],
  );
  function markObjectEntering(objectId: string): void {
    const previousTimer = enteringTimerRef.current;
    enteringTimerRef.current = null;
    void (previousTimer !== null ? window.clearTimeout(previousTimer) : undefined);
    setEnteringObjectId(objectId);
    enteringTimerRef.current = window.setTimeout(
      () => {
        enteringTimerRef.current = null;
        setEnteringObjectId(null);
      },
      boardMoodDurationMs("playful") + 160,
    );
  }
  const updatePresenceSelection = realtime.updatePresenceSelection;
  useEffect(() => {
    updatePresenceSelection(editor.selectedObjectId ?? null);
  }, [updatePresenceSelection, editor.selectedObjectId]);
  const updatePresenceCursor = realtime.updatePresenceCursor;
  function handleStagePointerMove(event: ReactPointerEvent<HTMLDivElement>): void {
    const rect = stageRef.current?.getBoundingClientRect();
    const cursor =
      rect && rect.width > 0 && rect.height > 0
        ? {
            x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
            y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
          }
        : null;
    updatePresenceCursor(cursor);
  }
  function handleStagePointerLeave(): void {
    updatePresenceCursor(null);
  }
  const remoteCursors = realtime.presences.flatMap((presence) =>
    presence.cid !== realtime.connectionId && presence.cursor
      ? [
          {
            cid: presence.cid,
            actorDisplayName: presence.actorDisplayName,
            actorAvatarUrl: presence.actorAvatarUrl,
            cursor: presence.cursor,
          },
        ]
      : [],
  );
  const selectedEdit = editor.selectedObjectId
    ? activeEdits.find(
        (item) => item.objectId === editor.selectedObjectId && item.actorUserId !== currentUserId,
      )
    : undefined;
  const selectedEditingActorName = selectedEdit?.actorDisplayName ?? null;
  const canManageBoard = canManageBoardForViewer({
    creatorUserId: detail.creatorUserId,
    currentUserId,
    canManageAllBoards,
  });
  const reactionLines = buildBoardReactionSummaryLines(detail.objects);
  const showEmptySheet = detail.objects.length === 0;

  function handleObjectCreated(object: BoardObjectView): void {
    editor.recordObjectCreated(object);
    markObjectEntering(object.objectId);
    onObjectAdded(object, BOARDS_CONTENT.objectAddedNotice);
    editor.selectObject(object.objectId);
  }

  function handleMediaObjectAdded(object: BoardObjectView, notice: string): void {
    editor.recordObjectCreated(object);
    markObjectEntering(object.objectId);
    onObjectAdded(object, notice);
    editor.selectObject(object.objectId);
  }

  return (
    <div className="our-board-detail-layout" style={buildBoardMoodStyle("playful")}>
      <div className="our-board-detail-main">
        {editor.editableBoard ? (
          <BoardAddObjectBar
            familyId={familyId}
            board={detail}
            members={members}
            onCreated={handleObjectCreated}
          />
        ) : null}
        <BoardRealtimeStatus
          status={realtime.status}
          presences={realtime.presences}
          activeEdits={activeEdits}
        />
        <BoardDetailStage
          familyId={familyId}
          board={detail}
          stageRef={stageRef}
          editor={editor}
          enteringObjectId={enteringObjectId}
          remoteCursors={remoteCursors}
          onStagePointerMove={handleStagePointerMove}
          onStagePointerLeave={handleStagePointerLeave}
        />
        {editor.editableBoard ? <BoardHistoryControls editor={editor} /> : null}
        {editor.editableBoard ? (
          <p className="our-board-editor-hint">{BOARDS_CONTENT.editorHint}</p>
        ) : null}
        {noticeMessage ? (
          <p role="status" className="our-board-notice our-notice-reveal">
            {noticeMessage}
          </p>
        ) : null}
        {!editor.selectedObject && editor.savedNotice ? (
          <p role="status" className="our-board-notice our-notice-reveal">
            {editor.savedNotice}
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
          <section aria-labelledby="board-reaction-summary-title" className="our-board-detail-card">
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
        {editor.editableBoard && editor.selectedObject ? (
          <BoardObjectInspector
            key={`${editor.selectedObject.objectId}-${editor.selectedObject.revision}`}
            familyId={familyId}
            object={editor.selectedObject}
            members={members}
            editor={editor}
            editingActorName={selectedEditingActorName}
          />
        ) : null}
        {!detail.archived ? (
          <BoardMediaPanel
            familyId={familyId}
            board={detail}
            onObjectAdded={handleMediaObjectAdded}
          />
        ) : null}
        {canManageBoard && !detail.archived ? (
          <BoardSettingsForm
            key={`settings-${detail.boardId}-${detail.boardRevision}`}
            familyId={familyId}
            board={detail}
            onUpdated={onBoardUpdated}
            onReload={onReload}
          />
        ) : null}
        {canManageBoard ? (
          <BoardLifecyclePanel
            key={`lifecycle-${detail.boardId}-${detail.boardRevision}`}
            familyId={familyId}
            board={detail}
            onUpdated={onBoardUpdated}
            onDeleted={onBoardDeleted}
            onReload={onReload}
          />
        ) : null}
        {!canManageBoard ? (
          <p className="our-board-readonly-note">
            {detail.archived ? BOARDS_CONTENT.mediaReadOnlyNote : BOARDS_CONTENT.readOnlyMemberNote}
          </p>
        ) : null}
      </aside>
    </div>
  );
}
