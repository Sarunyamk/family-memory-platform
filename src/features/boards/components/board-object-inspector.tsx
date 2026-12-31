"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { BOARD_OBJECT_TYPE_LABELS, BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardObjectEditor } from "../hooks/use-board-object-editor";
import { useInlineConfirmDialog } from "@/components/hooks/use-inline-confirm-dialog";
import type { BoardImageObjectView, BoardMemberOption, BoardObjectView } from "../types";
import { BoardConflictNotice } from "./board-conflict-notice";
import { BoardObjectPayloadEditor } from "./board-object-payload-forms";
import { BoardReactionControls } from "./board-reaction-controls";

export type BoardObjectInspectorProps = {
  familyId: string;
  object: BoardObjectView;
  members: readonly BoardMemberOption[];
  editor: BoardObjectEditor;
  editingActorName?: string | null;
};

/** Selected-object inspector: transform steps, payload form, lock/layer/delete + reactions. */
export function BoardObjectInspector({
  familyId,
  object,
  members,
  editor,
  editingActorName = null,
}: BoardObjectInspectorProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteTriggerRef = useRef<HTMLButtonElement>(null);
  const deleteConfirmRef = useRef<HTMLDivElement>(null);
  const deleteCancelRef = useRef<HTMLButtonElement>(null);
  const canManage = editor.canManageObject(object);
  const locked = object.locked;
  const pending = editor.pendingObjectId === object.objectId;
  const reactionPending = editor.reactionPendingObjectId === object.objectId;
  const editable = canManage && !locked && !pending;
  const bloomNonce = editor.likeBloom?.objectId === object.objectId ? editor.likeBloom.nonce : null;
  const confirmDialogKeyDown = useInlineConfirmDialog({
    open: confirmDelete && editable,
    busy: pending,
    onCancel: () => setConfirmDelete(false),
    triggerRef: deleteTriggerRef,
    containerRef: deleteConfirmRef,
    cancelRef: deleteCancelRef,
  });

  async function handleConfirmDelete(): Promise<void> {
    const deleted = await editor.deleteObject(object);
    setConfirmDelete(!deleted);
  }

  return (
    <section
      aria-labelledby="board-object-inspector-title"
      className="our-board-detail-card"
      data-board-object-inspector="true"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-meta font-medium text-primary">
            {BOARDS_CONTENT.objectInspectorTitle}
          </p>
          <h3
            id="board-object-inspector-title"
            className="font-serif text-h3 font-semibold text-foreground"
          >
            {BOARD_OBJECT_TYPE_LABELS[object.type]}
          </h3>
          <p className="text-meta text-ink-2">
            {`${BOARDS_CONTENT.objectCreatorLabel} ${object.creator.displayName}`}
          </p>
        </div>
        <Button type="button" variant="ghost" onClick={editor.clearSelection}>
          {BOARDS_CONTENT.deselectObjectAction}
        </Button>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {editor.conflict ? (
          <BoardConflictNotice
            title={BOARDS_CONTENT.objectConflictTitle}
            description={BOARDS_CONTENT.objectConflictDescription}
            reloadLabel={BOARDS_CONTENT.objectConflictReload}
            onReload={editor.reloadBoard}
          />
        ) : null}
        {editor.errorMessage ? (
          <p
            role="alert"
            className="our-notice-reveal rounded-xl border border-danger/40 bg-danger-soft/50 px-3 py-2 text-meta font-medium text-danger"
          >
            {editor.errorMessage}
          </p>
        ) : null}
        {editingActorName ? (
          <p role="status" className="our-board-inspector-note">
            {`${BOARDS_CONTENT.objectEditingByPrefix}${editingActorName}${BOARDS_CONTENT.objectEditingBySuffix}`}
          </p>
        ) : null}
        {pending ? (
          <p role="status" className="text-meta font-medium text-primary">
            {BOARDS_CONTENT.objectSavingLabel}
          </p>
        ) : editor.savedNotice ? (
          <p role="status" className="our-notice-reveal text-meta font-medium text-success">
            {editor.savedNotice}
          </p>
        ) : null}
        <BoardReactionControls
          object={object}
          pending={reactionPending}
          bloomNonce={bloomNonce}
          onReact={(reaction) => editor.react(object, reaction)}
        />
        {!canManage ? (
          <p className="our-board-inspector-note">{BOARDS_CONTENT.objectEditReadOnlyNote}</p>
        ) : null}
        {canManage && locked ? (
          <p className="our-board-inspector-note">{BOARDS_CONTENT.objectLockedNote}</p>
        ) : null}
        {editable ? (
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <h4 className="text-label font-medium text-foreground">
              {BOARDS_CONTENT.transformSectionTitle}
            </h4>
            <p className="text-meta text-muted">
              {`${Math.round(object.transform.x)}, ${Math.round(object.transform.y)} · ${Math.round(object.transform.width)} × ${Math.round(object.transform.height)} · ${Math.round(object.transform.rotation)}°`}
            </p>
            <p className="text-meta text-muted">{BOARDS_CONTENT.transformStepHint}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => editor.nudgeObject(object, 0, -24)}
              >
                ↑ {BOARDS_CONTENT.moveUpAction}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => editor.nudgeObject(object, 0, 24)}
              >
                ↓ {BOARDS_CONTENT.moveDownAction}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => editor.nudgeObject(object, -24, 0)}
              >
                ← {BOARDS_CONTENT.moveLeftAction}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => editor.nudgeObject(object, 24, 0)}
              >
                → {BOARDS_CONTENT.moveRightAction}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => editor.scaleObject(object, 0.9)}
              >
                − {BOARDS_CONTENT.scaleDownAction}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => editor.scaleObject(object, 1.1)}
              >
                + {BOARDS_CONTENT.scaleUpAction}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => editor.rotateObject(object, -15)}
              >
                ↺ {BOARDS_CONTENT.rotateLeftAction}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => editor.rotateObject(object, 15)}
              >
                ↻ {BOARDS_CONTENT.rotateRightAction}
              </Button>
            </div>
          </div>
        ) : null}
        {editable ? (
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <h4 className="text-label font-medium text-foreground">
              {BOARDS_CONTENT.payloadSectionTitle}
            </h4>
            <BoardObjectPayloadEditor
              key={`${object.objectId}-${object.revision}-${object.type}`}
              familyId={familyId}
              object={object}
              members={members}
              disabled={pending}
              onSubmit={(payload) => editor.savePayload(object, payload)}
              onReplaceMedia={(target: BoardImageObjectView, mediaId: string) =>
                editor.replaceMedia(target, mediaId)
              }
            />
          </div>
        ) : null}
        {canManage ? (
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => editor.toggleLock(object)}
              >
                {pending
                  ? BOARDS_CONTENT.lockWorking
                  : locked
                    ? BOARDS_CONTENT.unlockObjectAction
                    : BOARDS_CONTENT.lockObjectAction}
              </Button>
              {editable ? (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={pending}
                    onClick={() => editor.sendLayer(object, "front")}
                  >
                    {BOARDS_CONTENT.layerFrontAction}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={pending}
                    onClick={() => editor.sendLayer(object, "back")}
                  >
                    {BOARDS_CONTENT.layerBackAction}
                  </Button>
                  <Button
                    ref={deleteTriggerRef}
                    type="button"
                    variant="danger"
                    disabled={pending}
                    onClick={() => setConfirmDelete(true)}
                  >
                    {BOARDS_CONTENT.deleteObjectAction}
                  </Button>
                </>
              ) : null}
            </div>
            {confirmDelete && editable ? (
              <div
                ref={deleteConfirmRef}
                role="alertdialog"
                aria-labelledby="board-object-delete-title"
                className="flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-soft/50 p-3"
                onKeyDown={confirmDialogKeyDown}
              >
                <p
                  id="board-object-delete-title"
                  className="font-serif text-label font-semibold text-foreground"
                >
                  {BOARDS_CONTENT.deleteObjectConfirmTitle}
                </p>
                <p className="text-meta text-ink-2">
                  {BOARDS_CONTENT.deleteObjectConfirmDescription}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="danger"
                    disabled={pending}
                    onClick={() => {
                      void handleConfirmDelete();
                    }}
                  >
                    {pending
                      ? BOARDS_CONTENT.deleteObjectWorking
                      : BOARDS_CONTENT.deleteObjectConfirmAction}
                  </Button>
                  <Button
                    ref={deleteCancelRef}
                    type="button"
                    variant="secondary"
                    disabled={pending}
                    onClick={() => setConfirmDelete(false)}
                  >
                    {BOARDS_CONTENT.deleteObjectCancel}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
