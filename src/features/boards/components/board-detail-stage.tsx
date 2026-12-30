import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { BoardRoomPresenceCursor } from "@/domain/schemas/board-realtime";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardDetailView } from "../types";
import type { BoardObjectEditor } from "../hooks/use-board-object-editor";
import { buildBoardStageStyle } from "../utils/board-object-preview-style";
import { buildBoardObjectLayerIndices } from "../utils/board-object-order";
import { BoardEditorObject } from "./board-editor-object";
import { BoardThemeArt } from "./board-theme-art";
import { PresenceAvatar } from "./presence-avatar";

export type BoardStageRemoteCursor = {
  cid: string;
  actorDisplayName: string;
  actorAvatarUrl: string | null;
  cursor: BoardRoomPresenceCursor;
};

export type BoardDetailStageProps = {
  familyId: string;
  board: BoardDetailView;
  stageRef: RefObject<HTMLDivElement | null>;
  editor: BoardObjectEditor;
  enteringObjectId?: string | null;
  remoteCursors?: readonly BoardStageRemoteCursor[];
  onStagePointerMove?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onStagePointerLeave?: () => void;
};

/** Interactive board sheet: theme art + selected/editable objects. */
export function BoardDetailStage({
  familyId,
  board,
  stageRef,
  editor,
  enteringObjectId = null,
  remoteCursors = [],
  onStagePointerMove,
  onStagePointerLeave,
}: BoardDetailStageProps) {
  const layerIndices = buildBoardObjectLayerIndices(board.objects);
  const orderedObjects = [...board.objects].sort((a, b) => {
    const layerIndexA = layerIndices.get(a.objectId) ?? 0;
    const layerIndexB = layerIndices.get(b.objectId) ?? 0;
    return layerIndexA - layerIndexB;
  });
  return (
    <div className="our-board-stage-frame">
      <div
        ref={stageRef}
        className="our-board-stage"
        data-editable={editor.editableBoard ? "true" : "false"}
        style={buildBoardStageStyle(board.sheet)}
        data-board-theme={board.theme}
        role="group"
        aria-label={`${BOARDS_CONTENT.sheetAriaPrefix}: ${board.name}`}
        onPointerMove={onStagePointerMove}
        onPointerLeave={onStagePointerLeave}
      >
        <BoardThemeArt theme={board.theme} className="our-board-stage-art" />
        <div
          className="our-board-objects"
          onPointerDown={editor.editableBoard ? editor.handleStagePointerDown : undefined}
        >
          {orderedObjects.map((object) => {
            const isSelected = editor.editableBoard && editor.selectedObjectId === object.objectId;
            const draft =
              editor.draftTransform?.objectId === object.objectId
                ? editor.draftTransform.transform
                : null;
            const canEdit =
              editor.canManageObject(object) && !object.locked && editor.pendingObjectId === null;
            return (
              <BoardEditorObject
                key={object.objectId}
                familyId={familyId}
                boardName={board.name}
                object={object}
                sheetWidth={board.sheet.width}
                sheetHeight={board.sheet.height}
                layerIndex={layerIndices.get(object.objectId) ?? 1}
                transform={draft ?? object.transform}
                interactive={editor.editableBoard}
                entering={object.objectId === enteringObjectId}
                selected={isSelected}
                canEdit={canEdit}
                draggingMode={
                  editor.dragging?.objectId === object.objectId ? editor.dragging.mode : null
                }
                releasingMode={
                  editor.release?.objectId === object.objectId ? editor.release.mode : null
                }
                onBodyPointerDown={editor.startMove}
                onResizePointerDown={editor.startResize}
                onRotatePointerDown={editor.startRotate}
                onPointerMove={editor.handlePointerMove}
                onPointerUp={editor.handlePointerUp}
                onPointerCancel={editor.handlePointerCancel}
                onActivate={(target) => editor.selectObject(target.objectId)}
                onKeyDown={editor.handleObjectKeyDown}
              />
            );
          })}
        </div>
        <div className="our-board-remote-cursors" aria-hidden="true">
          {remoteCursors.map((remote) => (
            <span
              key={remote.cid}
              className="our-board-remote-cursor"
              data-remote-cursor-cid={remote.cid}
              style={{
                left: `${remote.cursor.x * 100}%`,
                top: `${remote.cursor.y * 100}%`,
              }}
            >
              <span className="our-board-remote-cursor-dot" />
              <span className="our-board-remote-cursor-label">
                <PresenceAvatar
                  displayName={remote.actorDisplayName}
                  avatarUrl={remote.actorAvatarUrl}
                  className="our-board-remote-cursor-avatar"
                />
                {remote.actorDisplayName}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
