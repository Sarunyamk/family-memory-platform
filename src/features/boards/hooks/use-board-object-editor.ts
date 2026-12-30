"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import {
  moveBoardObjectBy,
  resizeBoardObjectFromPointer,
  rotateBoardObjectBy,
  rotateBoardObjectFromPointer,
  scaleBoardObjectAroundCenter,
} from "@/domain/boards/board-object-editor-geometry";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type {
  BoardDetailView,
  BoardObjectReactionStateView,
  BoardObjectTransform,
  BoardObjectView,
  BoardReactionValue,
} from "../types";
import { isBoardRevisionConflict } from "../utils/board-errors";
import { canManageBoardObjectForViewer } from "../utils/board-permissions";
import { requestDeleteBoardObject } from "../utils/request-delete-board-object";
import { requestSetBoardObjectLayer } from "../utils/request-set-board-object-layer";
import {
  requestClearBoardObjectReaction,
  requestSetBoardObjectReaction,
} from "../utils/request-set-board-object-reaction";
import { requestUpdateBoardObject } from "../utils/request-update-board-object";

export type BoardEditorGestureMode = "move" | "resize" | "rotate";

type BoardEditorPoint = { x: number; y: number };
type DraftTransform = { objectId: string; transform: BoardObjectTransform };
type EditorReleaseState = { objectId: string; mode: BoardEditorGestureMode; nonce: number };
type GestureSession = {
  mode: BoardEditorGestureMode;
  pointerId: number;
  object: BoardObjectView;
  captureElement: Element;
  startTransform: BoardObjectTransform;
  startPointer: BoardEditorPoint;
  preserveAspect: boolean;
};

const RELEASE_ANIMATION_MS = 340;

function transformsEqual(a: BoardObjectTransform, b: BoardObjectTransform): boolean {
  return (
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height &&
    a.rotation === b.rotation
  );
}

/**
 * Interactive board editor state: selection, optimistic pointer gestures
 * (move/resize/rotate), accessible step controls, payload/lock/layer/delete
 * mutations, and reaction toggles with Like heart bloom + release spring.
 */
export function useBoardObjectEditor(params: {
  familyId: string;
  board: BoardDetailView;
  currentUserId: string;
  canManageAllBoards: boolean;
  stageRef: RefObject<HTMLDivElement | null>;
  onObjectUpdated: (object: BoardObjectView) => void;
  onObjectDeleted: (objectId: string) => void;
  onReactionUpdated: (objectId: string, reactions: BoardObjectReactionStateView) => void;
  onReloadBoard: () => void;
}) {
  const {
    familyId,
    board,
    currentUserId,
    canManageAllBoards,
    stageRef,
    onObjectUpdated,
    onObjectDeleted,
    onReactionUpdated,
    onReloadBoard,
  } = params;
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [draftTransform, setDraftTransform] = useState<DraftTransform | null>(null);
  const [dragging, setDragging] = useState<{
    objectId: string;
    mode: BoardEditorGestureMode;
  } | null>(null);
  const [release, setRelease] = useState<EditorReleaseState | null>(null);
  const [pendingObjectId, setPendingObjectId] = useState<string | null>(null);
  const [reactionPendingObjectId, setReactionPendingObjectId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [likeBloom, setLikeBloom] = useState<{ objectId: string; nonce: number } | null>(null);
  const gestureRef = useRef<GestureSession | null>(null);
  const draftRef = useRef<DraftTransform | null>(null);
  const pendingObjectIdRef = useRef<string | null>(null);
  const releaseTimerRef = useRef<number | null>(null);
  const bloomNonceRef = useRef(0);

  useEffect(
    () => () => {
      if (releaseTimerRef.current !== null) window.clearTimeout(releaseTimerRef.current);
    },
    [],
  );

  const selectedObject = selectedObjectId
    ? (board.objects.find((object) => object.objectId === selectedObjectId) ?? null)
    : null;

  function canManageObject(object: BoardObjectView): boolean {
    if (board.archived) return false;
    return canManageBoardObjectForViewer({
      objectCreatorUserId: object.creatorUserId,
      boardCreatorUserId: board.creatorUserId,
      currentUserId,
      canManageAllBoards,
    });
  }

  function setPendingId(value: string | null): void {
    pendingObjectIdRef.current = value;
    setPendingObjectId(value);
  }

  function applyDraft(next: DraftTransform | null): void {
    draftRef.current = next;
    setDraftTransform(next);
  }

  function clearReleaseTimer(): void {
    if (releaseTimerRef.current !== null) {
      window.clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = null;
    }
  }

  function showRelease(objectId: string, mode: BoardEditorGestureMode): void {
    clearReleaseTimer();
    const nonce = bloomNonceRef.current + 1;
    bloomNonceRef.current = nonce;
    setRelease({ objectId, mode, nonce });
    releaseTimerRef.current = window.setTimeout(() => {
      releaseTimerRef.current = null;
      setRelease(null);
    }, RELEASE_ANIMATION_MS);
  }

  function clearFeedback(): void {
    setErrorMessage(null);
    setConflict(false);
    setSavedNotice(null);
  }

  function handleMutationError(error: ApiErrorPayload, prefix: string): void {
    if (isBoardRevisionConflict(error)) {
      setConflict(true);
      setErrorMessage(null);
      return;
    }
    setConflict(false);
    setErrorMessage(`${prefix}${formatApiErrorNotice(error)}`);
  }

  function clientToSheet(clientX: number, clientY: number): BoardEditorPoint | null {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * board.sheet.width,
      y: ((clientY - rect.top) / rect.height) * board.sheet.height,
    };
  }

  function selectObject(objectId: string): void {
    if (gestureRef.current) return;
    if (selectedObjectId !== objectId) {
      clearFeedback();
      setSelectedObjectId(objectId);
    }
  }

  function clearSelection(): void {
    if (gestureRef.current) return;
    setSelectedObjectId(null);
    applyDraft(null);
    clearFeedback();
  }

  function handleObjectKeyDown(
    event: ReactKeyboardEvent<HTMLElement>,
    object: BoardObjectView,
  ): void {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      selectObject(object.objectId);
    }
  }

  function handleStagePointerDown(event: ReactPointerEvent<HTMLDivElement>): void {
    if (gestureRef.current) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target === event.currentTarget || !target.closest("[data-object-id]")) {
      clearSelection();
    }
  }

  function canStartGesture(object: BoardObjectView): boolean {
    if (board.archived || pendingObjectIdRef.current !== null) return false;
    if (!canManageObject(object) || object.locked) return false;
    return true;
  }

  function beginGesture(
    event: ReactPointerEvent<HTMLElement>,
    object: BoardObjectView,
    mode: BoardEditorGestureMode,
  ): void {
    if (!canStartGesture(object)) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const pointer = clientToSheet(event.clientX, event.clientY);
    if (!pointer) return;
    event.preventDefault();
    event.stopPropagation();
    clearFeedback();
    setSelectedObjectId(object.objectId);
    clearReleaseTimer();
    setRelease(null);
    const captureElement = event.currentTarget;
    try {
      captureElement.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture failure still allows dragging while pointer stays inside.
    }
    gestureRef.current = {
      mode,
      pointerId: event.pointerId,
      object,
      captureElement,
      startTransform: object.transform,
      startPointer: pointer,
      preserveAspect: object.type === "image" || object.type === "sticker",
    };
    setDragging({ objectId: object.objectId, mode });
  }

  function startMove(event: ReactPointerEvent<HTMLElement>, object: BoardObjectView): void {
    if (!board.archived) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      selectObject(object.objectId);
      beginGesture(event, object, "move");
    }
  }

  function startResize(event: ReactPointerEvent<HTMLElement>, object: BoardObjectView): void {
    beginGesture(event, object, "resize");
  }

  function startRotate(event: ReactPointerEvent<HTMLElement>, object: BoardObjectView): void {
    beginGesture(event, object, "rotate");
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>): void {
    const session = gestureRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    const current = clientToSheet(event.clientX, event.clientY);
    if (!current) return;
    let candidate: BoardObjectTransform | null = null;
    if (session.mode === "move") {
      candidate = moveBoardObjectBy({
        transform: session.startTransform,
        sheet: board.sheet,
        deltaX: current.x - session.startPointer.x,
        deltaY: current.y - session.startPointer.y,
      });
    } else if (session.mode === "resize") {
      candidate = resizeBoardObjectFromPointer({
        transform: session.startTransform,
        sheet: board.sheet,
        pointerStart: session.startPointer,
        pointerCurrent: current,
        preserveAspect: session.preserveAspect,
      });
    } else {
      candidate = rotateBoardObjectFromPointer({
        transform: session.startTransform,
        sheet: board.sheet,
        pointerStart: session.startPointer,
        pointerCurrent: current,
      });
    }
    if (candidate) {
      applyDraft({ objectId: session.object.objectId, transform: candidate });
    }
  }

  function finishGesture(event: ReactPointerEvent<HTMLElement>, commit: boolean): void {
    const session = gestureRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    gestureRef.current = null;
    if (session.captureElement.hasPointerCapture?.(event.pointerId)) {
      try {
        session.captureElement.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore capture release failures during cancel/unmount.
      }
    }
    setDragging(null);
    const currentDraft = draftRef.current;
    if (!commit || !currentDraft || currentDraft.objectId !== session.object.objectId) {
      applyDraft(null);
      return;
    }
    showRelease(session.object.objectId, session.mode);
    if (transformsEqual(currentDraft.transform, session.startTransform)) {
      applyDraft(null);
      return;
    }
    void commitTransform(session.object, currentDraft.transform);
  }

  async function commitTransform(
    object: BoardObjectView,
    transform: BoardObjectTransform,
  ): Promise<void> {
    if (pendingObjectIdRef.current !== null) return;
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestUpdateBoardObject({
      familyId,
      boardId: board.boardId,
      objectId: object.objectId,
      input: { expectedObjectRevision: object.revision, transform },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      applyDraft(null);
      handleMutationError(envelope.error, BOARDS_CONTENT.objectMutationErrorPrefix);
      return;
    }
    applyDraft(null);
    onObjectUpdated(envelope.data);
    setSavedNotice(BOARDS_CONTENT.transformSavedNotice);
  }

  function nudgeObject(object: BoardObjectView, deltaX: number, deltaY: number): void {
    if (!canStartGesture(object)) return;
    const candidate = moveBoardObjectBy({
      transform: object.transform,
      sheet: board.sheet,
      deltaX,
      deltaY,
    });
    if (transformsEqual(candidate, object.transform)) return;
    showRelease(object.objectId, "move");
    void commitTransform(object, candidate);
  }

  function scaleObject(object: BoardObjectView, factor: number): void {
    if (!canStartGesture(object)) return;
    const candidate = scaleBoardObjectAroundCenter({
      transform: object.transform,
      sheet: board.sheet,
      factor,
    });
    if (!candidate) {
      setErrorMessage(BOARDS_CONTENT.transformOutOfBoundsNotice);
      return;
    }
    showRelease(object.objectId, "resize");
    void commitTransform(object, candidate);
  }

  function rotateObject(object: BoardObjectView, deltaDegrees: number): void {
    if (!canStartGesture(object)) return;
    const candidate = rotateBoardObjectBy({
      transform: object.transform,
      sheet: board.sheet,
      deltaDegrees,
    });
    if (!candidate) {
      setErrorMessage(BOARDS_CONTENT.transformOutOfBoundsNotice);
      return;
    }
    showRelease(object.objectId, "rotate");
    void commitTransform(object, candidate);
  }

  async function savePayload(
    object: BoardObjectView,
    payload: Record<string, unknown>,
  ): Promise<boolean> {
    if (pendingObjectIdRef.current !== null || !canManageObject(object) || object.locked) {
      return false;
    }
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestUpdateBoardObject({
      familyId,
      boardId: board.boardId,
      objectId: object.objectId,
      input: { expectedObjectRevision: object.revision, payload },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      handleMutationError(envelope.error, BOARDS_CONTENT.objectMutationErrorPrefix);
      return false;
    }
    onObjectUpdated(envelope.data);
    setSavedNotice(BOARDS_CONTENT.payloadSavedNotice);
    return true;
  }

  async function toggleLock(object: BoardObjectView): Promise<void> {
    if (pendingObjectIdRef.current !== null || !canManageObject(object)) return;
    const nextLocked = !object.locked;
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestUpdateBoardObject({
      familyId,
      boardId: board.boardId,
      objectId: object.objectId,
      input: { expectedObjectRevision: object.revision, locked: nextLocked },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      handleMutationError(envelope.error, BOARDS_CONTENT.objectMutationErrorPrefix);
      return;
    }
    onObjectUpdated(envelope.data);
    setSavedNotice(nextLocked ? BOARDS_CONTENT.lockSuccess : BOARDS_CONTENT.unlockSuccess);
  }

  async function sendLayer(object: BoardObjectView, position: "front" | "back"): Promise<void> {
    if (pendingObjectIdRef.current !== null || !canManageObject(object) || object.locked) {
      return;
    }
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestSetBoardObjectLayer({
      familyId,
      boardId: board.boardId,
      objectId: object.objectId,
      position,
      expectedObjectRevision: object.revision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      handleMutationError(envelope.error, BOARDS_CONTENT.objectMutationErrorPrefix);
      return;
    }
    onObjectUpdated(envelope.data);
    setSavedNotice(
      position === "front" ? BOARDS_CONTENT.layerFrontSuccess : BOARDS_CONTENT.layerBackSuccess,
    );
  }

  async function deleteObject(object: BoardObjectView): Promise<boolean> {
    if (pendingObjectIdRef.current !== null || !canManageObject(object) || object.locked) {
      return false;
    }
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestDeleteBoardObject({
      familyId,
      boardId: board.boardId,
      objectId: object.objectId,
      expectedObjectRevision: object.revision,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      handleMutationError(envelope.error, BOARDS_CONTENT.objectMutationErrorPrefix);
      return false;
    }
    if (selectedObjectId === object.objectId) setSelectedObjectId(null);
    applyDraft(null);
    onObjectDeleted(object.objectId);
    setSavedNotice(BOARDS_CONTENT.deleteObjectSuccess);
    return true;
  }

  async function react(object: BoardObjectView, reaction: BoardReactionValue): Promise<void> {
    if (board.archived || object.type === "sticker" || reactionPendingObjectId !== null) {
      return;
    }
    const currentReaction = object.reactions.viewerReaction;
    const clearing = currentReaction === reaction;
    setReactionPendingObjectId(object.objectId);
    clearFeedback();
    const envelope = clearing
      ? await requestClearBoardObjectReaction({
          familyId,
          boardId: board.boardId,
          objectId: object.objectId,
        })
      : await requestSetBoardObjectReaction({
          familyId,
          boardId: board.boardId,
          objectId: object.objectId,
          reaction,
        });
    setReactionPendingObjectId(null);
    if (!envelope.ok) {
      handleMutationError(envelope.error, BOARDS_CONTENT.reactionErrorPrefix);
      return;
    }
    onReactionUpdated(object.objectId, envelope.data);
    if (!clearing && reaction === "like" && envelope.data.viewerReaction === "like") {
      bloomNonceRef.current += 1;
      setLikeBloom({ objectId: object.objectId, nonce: bloomNonceRef.current });
    }
  }

  function reloadBoard(): void {
    clearFeedback();
    applyDraft(null);
    onReloadBoard();
  }

  return {
    editableBoard: !board.archived,
    selectedObjectId,
    selectedObject,
    draftTransform,
    dragging,
    release,
    pendingObjectId,
    pending: pendingObjectId !== null,
    reactionPendingObjectId,
    errorMessage,
    conflict,
    savedNotice,
    likeBloom,
    canManageObject,
    selectObject,
    clearSelection,
    startMove,
    startResize,
    startRotate,
    handlePointerMove,
    handlePointerUp: (event: ReactPointerEvent<HTMLElement>) => finishGesture(event, true),
    handlePointerCancel: (event: ReactPointerEvent<HTMLElement>) => finishGesture(event, false),
    handleObjectKeyDown,
    handleStagePointerDown,
    nudgeObject: (object: BoardObjectView, deltaX: number, deltaY: number) => {
      nudgeObject(object, deltaX, deltaY);
    },
    scaleObject: (object: BoardObjectView, factor: number) => {
      scaleObject(object, factor);
    },
    rotateObject: (object: BoardObjectView, deltaDegrees: number) => {
      rotateObject(object, deltaDegrees);
    },
    savePayload: (object: BoardObjectView, payload: Record<string, unknown>) =>
      savePayload(object, payload),
    toggleLock: (object: BoardObjectView) => {
      void toggleLock(object);
    },
    sendLayer: (object: BoardObjectView, position: "front" | "back") => {
      void sendLayer(object, position);
    },
    deleteObject: (object: BoardObjectView) => deleteObject(object),
    react: (object: BoardObjectView, reaction: BoardReactionValue) => {
      void react(object, reaction);
    },
    reloadBoard,
  };
}

export type BoardObjectEditor = ReturnType<typeof useBoardObjectEditor>;
