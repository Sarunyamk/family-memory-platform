"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { BOARD_EDIT_SESSION_RENEW_INTERVAL_MS } from "@/domain/constants/board-realtime";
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
  BoardImageObjectView,
  BoardObjectReactionStateView,
  BoardObjectTransform,
  BoardObjectView,
  BoardReactionValue,
  BoardView,
} from "../types";
import { isBoardRevisionConflict } from "../utils/board-errors";
import { canManageBoardObjectForViewer } from "../utils/board-permissions";
import {
  BOARD_HISTORY_MAX_ENTRIES,
  boardSheetSnapshotsEqual,
  createBoardHistoryStore,
  pushBoardHistoryEntry,
  type BoardHistoryEntry,
  type BoardObjectHistoryEntry,
  type BoardObjectHistoryKind,
  type BoardHistoryStore,
  type BoardSheetSnapshot,
} from "../utils/board-history-store";
import { buildBoardObjectCreateInputFromView } from "../utils/build-board-object-create-input-from-view";
import {
  buildBoardObjectUndoPatch,
  type BoardObjectUndoKind,
} from "../utils/build-board-object-undo-patch";
import { requestAcquireBoardEditSession } from "../utils/request-acquire-board-edit-session";
import { requestCreateBoardObject } from "../utils/request-create-board-object";
import { requestDeleteBoardObject } from "../utils/request-delete-board-object";
import { requestReleaseBoardEditSession } from "../utils/request-release-board-edit-session";
import { requestRenewBoardEditSession } from "../utils/request-renew-board-edit-session";
import { requestReplaceBoardMedia } from "../utils/request-replace-board-media";
import { requestRestoreBoardObject } from "../utils/request-restore-board-object";
import { requestSetBoardObjectLayer } from "../utils/request-set-board-object-layer";
import {
  requestClearBoardObjectReaction,
  requestSetBoardObjectReaction,
} from "../utils/request-set-board-object-reaction";
import { requestUpdateBoardObject } from "../utils/request-update-board-object";
import { requestUpdateBoardSheetLayout } from "../utils/request-update-board-sheet-layout";

export type BoardEditorGestureMode = "move" | "resize" | "rotate";

type BoardEditorPoint = { x: number; y: number };
type DraftTransform = { objectId: string; transform: BoardObjectTransform };
type EditorReleaseState = { objectId: string; mode: BoardEditorGestureMode; nonce: number };

type ClientEditSession = {
  objectId: string;
  editSessionId: string;
  expiresAtMs: number;
  renewTimer: number | null;
  renewing: boolean;
};

type GestureSession = {
  mode: BoardEditorGestureMode;
  pointerId: number;
  object: BoardObjectView;
  captureElement: Element;
  startTransform: BoardObjectTransform;
  startPointer: BoardEditorPoint;
  preserveAspect: boolean;
  acquireStarted: boolean;
  ready: boolean;
  lastPointer: BoardEditorPoint | null;
  pendingCommit: boolean | null;
  editSession: ClientEditSession | null;
};

type HistoryActionResult =
  | {
      ok: true;
      entryPatch?: Partial<BoardObjectHistoryEntry>;
      updatedObject?: BoardObjectView;
      addedObject?: BoardObjectView;
      deletedObjectId?: string;
    }
  | { ok: false; drop: boolean; handled: boolean; error?: ApiErrorPayload };

const RELEASE_ANIMATION_MS = 340;
const MAX_HISTORY_ENTRIES = BOARD_HISTORY_MAX_ENTRIES;
const SHEET_HISTORY_PENDING_ID = "sheet-history";

function currentTimeMs(): number {
  return Date.now();
}

function transformsEqual(a: BoardObjectTransform, b: BoardObjectTransform): boolean {
  return (
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height &&
    a.rotation === b.rotation
  );
}

function isEditSessionError(error: ApiErrorPayload): boolean {
  return (
    error.code === API_ERROR_CODES.activeEditBusy ||
    error.code === API_ERROR_CODES.editSessionExpired
  );
}

function computeGestureTransform(
  session: GestureSession,
  sheet: { width: number; height: number },
  current: BoardEditorPoint,
): BoardObjectTransform | null {
  if (session.mode === "move") {
    return moveBoardObjectBy({
      transform: session.startTransform,
      sheet,
      deltaX: current.x - session.startPointer.x,
      deltaY: current.y - session.startPointer.y,
    });
  }
  if (session.mode === "resize") {
    return resizeBoardObjectFromPointer({
      transform: session.startTransform,
      sheet,
      pointerStart: session.startPointer,
      pointerCurrent: current,
      preserveAspect: session.preserveAspect,
    });
  }
  return rotateBoardObjectFromPointer({
    transform: session.startTransform,
    sheet,
    pointerStart: session.startPointer,
    pointerCurrent: current,
  });
}

/**
 * Interactive board editor state: selection, active edit sessions, optimistic
 * pointer gestures, accessible step controls, payload/lock/layer/delete
 * mutations, per-page undo/redo, and reaction toggles.
 */
export function useBoardObjectEditor(params: {
  familyId: string;
  board: BoardDetailView;
  currentUserId: string;
  canManageAllBoards: boolean;
  stageRef: RefObject<HTMLDivElement | null>;
  realtimeConnectionId?: string | null;
  historyStore?: BoardHistoryStore;
  onSheetUpdated: (view: BoardView) => void;
  onObjectAdded: (object: BoardObjectView, notice: string) => void;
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
    realtimeConnectionId = null,
    historyStore,
    onSheetUpdated,
    onObjectAdded,
    onObjectUpdated,
    onObjectDeleted,
    onReactionUpdated,
    onReloadBoard,
  } = params;
  const [localHistoryStore] = useState(createBoardHistoryStore);
  const historyStoreInstance = historyStore ?? localHistoryStore;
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
  const [, setHistoryTick] = useState(0);
  const gestureRef = useRef<GestureSession | null>(null);
  const draftRef = useRef<DraftTransform | null>(null);
  const pendingObjectIdRef = useRef<string | null>(null);
  const releaseTimerRef = useRef<number | null>(null);
  const bloomNonceRef = useRef(0);
  const boardRef = useRef(board);
  const mountedRef = useRef(true);
  const clientInstanceIdRef = useRef<string | null>(null);
  const realtimeConnectionIdRef = useRef<string | null>(realtimeConnectionId);
  const editSessionRef = useRef<ClientEditSession | null>(null);
  const acquireRef = useRef<{
    objectId: string;
    promise: Promise<ClientEditSession | null>;
  } | null>(null);
  const undoRef = useRef<() => Promise<void>>(async () => undefined);
  const redoRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    boardRef.current = board;
  }, [board]);

  useEffect(() => {
    realtimeConnectionIdRef.current = realtimeConnectionId;
  }, [realtimeConnectionId]);

  function getHistoryState() {
    return historyStoreInstance.get(boardRef.current.boardId);
  }

  function getClientInstanceId(): string {
    clientInstanceIdRef.current ??= globalThis.crypto.randomUUID();
    return clientInstanceIdRef.current;
  }

  function bumpHistory(): void {
    setHistoryTick((value) => value + 1);
  }

  function clearHistory(): void {
    historyStoreInstance.clear(boardRef.current.boardId);
    bumpHistory();
  }

  function clearReleaseTimer(): void {
    if (releaseTimerRef.current !== null) {
      window.clearTimeout(releaseTimerRef.current);
      releaseTimerRef.current = null;
    }
  }

  function clearSessionTimer(session: ClientEditSession): void {
    if (session.renewTimer !== null) {
      window.clearInterval(session.renewTimer);
      session.renewTimer = null;
    }
  }

  function forgetSession(session: ClientEditSession): void {
    clearSessionTimer(session);
    if (editSessionRef.current === session) editSessionRef.current = null;
  }

  function releaseSessionLocalAndServer(session: ClientEditSession, reason = "released"): void {
    forgetSession(session);
    void requestReleaseBoardEditSession({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: session.objectId,
      editSessionId: session.editSessionId,
      clientInstanceId: getClientInstanceId(),
    });
    void reason;
  }

  function releaseCurrentSessionNow(): void {
    const session = editSessionRef.current;
    if (!session) return;
    releaseSessionLocalAndServer(session);
  }

  async function handleSessionRenew(session: ClientEditSession): Promise<void> {
    if (editSessionRef.current !== session || session.renewing) return;
    session.renewing = true;
    const connectionId = realtimeConnectionIdRef.current ?? undefined;
    const envelope = await requestRenewBoardEditSession({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: session.objectId,
      editSessionId: session.editSessionId,
      clientInstanceId: getClientInstanceId(),
      ...(connectionId ? { connectionId } : {}),
    });
    session.renewing = false;
    if (editSessionRef.current !== session) return;
    if (!envelope.ok) {
      forgetSession(session);
      if (pendingObjectIdRef.current === null && mountedRef.current) {
        setConflict(false);
        setErrorMessage(
          `${BOARDS_CONTENT.objectEditSessionStartErrorPrefix}${formatApiErrorNotice(envelope.error)}`,
        );
      }
      return;
    }
    session.expiresAtMs = new Date(envelope.data.expiresAt).getTime();
  }

  async function ensureEditSession(object: BoardObjectView): Promise<ClientEditSession | null> {
    if (boardRef.current.archived) return null;
    const existing = editSessionRef.current;
    if (
      existing &&
      existing.objectId === object.objectId &&
      existing.expiresAtMs > currentTimeMs() + 1000
    ) {
      return existing;
    }
    if (existing) releaseSessionLocalAndServer(existing, "switch_object");
    const pendingAcquire = acquireRef.current;
    if (pendingAcquire && pendingAcquire.objectId === object.objectId) {
      return pendingAcquire.promise;
    }
    const promise = (async (): Promise<ClientEditSession | null> => {
      const connectionId = realtimeConnectionIdRef.current ?? undefined;
      const envelope = await requestAcquireBoardEditSession({
        familyId,
        boardId: boardRef.current.boardId,
        objectId: object.objectId,
        clientInstanceId: getClientInstanceId(),
        ...(connectionId ? { connectionId } : {}),
      });
      if (!envelope.ok) {
        if (mountedRef.current) {
          setConflict(false);
          setErrorMessage(
            `${BOARDS_CONTENT.objectEditSessionStartErrorPrefix}${formatApiErrorNotice(envelope.error)}`,
          );
        }
        return null;
      }
      if (!mountedRef.current || boardRef.current.archived) {
        void requestReleaseBoardEditSession({
          familyId,
          boardId: boardRef.current.boardId,
          objectId: object.objectId,
          editSessionId: envelope.data.editSessionId,
          clientInstanceId: getClientInstanceId(),
        });
        return null;
      }
      const session: ClientEditSession = {
        objectId: object.objectId,
        editSessionId: envelope.data.editSessionId,
        expiresAtMs: new Date(envelope.data.expiresAt).getTime(),
        renewTimer: null,
        renewing: false,
      };
      session.renewTimer = window.setInterval(() => {
        void handleSessionRenew(session);
      }, BOARD_EDIT_SESSION_RENEW_INTERVAL_MS);
      editSessionRef.current = session;
      return session;
    })();
    acquireRef.current = { objectId: object.objectId, promise };
    try {
      return await promise;
    } finally {
      if (acquireRef.current?.promise === promise) acquireRef.current = null;
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    function releaseOnExit(): void {
      const session = editSessionRef.current;
      if (!session) return;
      clearSessionTimer(session);
      editSessionRef.current = null;
      void requestReleaseBoardEditSession({
        familyId,
        boardId: boardRef.current.boardId,
        objectId: session.objectId,
        editSessionId: session.editSessionId,
        clientInstanceId: clientInstanceIdRef.current ?? "",
      });
    }
    window.addEventListener("pagehide", releaseOnExit);
    return () => {
      mountedRef.current = false;
      window.removeEventListener("pagehide", releaseOnExit);
      releaseOnExit();
      if (releaseTimerRef.current !== null) {
        window.clearTimeout(releaseTimerRef.current);
        releaseTimerRef.current = null;
      }
    };
  }, [familyId]);

  useEffect(() => {
    if (gestureRef.current || pendingObjectIdRef.current !== null) return;
    const session = editSessionRef.current;
    if (!session) return;
    // The room releases sessions bound to a disconnected connection id; drop
    // the local reference so the next edit acquires a session on the new one.
    releaseSessionLocalAndServer(session, "connection_changed");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [realtimeConnectionId]);

  useEffect(() => {
    function handleUndoKeyDown(event: KeyboardEvent): void {
      if (boardRef.current.archived) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      if (event.key.toLowerCase() !== "z") return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) {
          return;
        }
      }
      if (pendingObjectIdRef.current !== null || gestureRef.current) return;
      event.preventDefault();
      if (event.shiftKey) void redoRef.current();
      else void undoRef.current();
    }
    window.addEventListener("keydown", handleUndoKeyDown);
    return () => window.removeEventListener("keydown", handleUndoKeyDown);
  }, []);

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

  function handleFailedMutation(
    error: ApiErrorPayload,
    session: ClientEditSession,
    prefix: string,
  ): void {
    if (isEditSessionError(error)) forgetSession(session);
    else releaseSessionLocalAndServer(session);
    handleMutationError(error, prefix);
  }

  function pushHistory(
    kind: BoardObjectHistoryKind,
    before: BoardObjectView | null,
    after: BoardObjectView | null,
  ): BoardObjectHistoryEntry {
    const objectId = before?.objectId ?? after?.objectId ?? "";
    const entry: BoardObjectHistoryEntry = {
      id: globalThis.crypto.randomUUID(),
      objectId,
      kind,
      before,
      after,
    };
    pushBoardHistoryEntry(getHistoryState(), entry, MAX_HISTORY_ENTRIES);
    bumpHistory();
    return entry;
  }

  function recordObjectCreated(object: BoardObjectView): void {
    pushHistory("create", null, object);
  }

  function clientToSheet(clientX: number, clientY: number): BoardEditorPoint | null {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * boardRef.current.sheet.width,
      y: ((clientY - rect.top) / rect.height) * boardRef.current.sheet.height,
    };
  }

  function selectObject(objectId: string): void {
    if (gestureRef.current) return;
    if (selectedObjectId !== objectId) {
      releaseCurrentSessionNow();
      clearFeedback();
      setSelectedObjectId(objectId);
    }
  }

  function clearSelection(): void {
    if (gestureRef.current) return;
    releaseCurrentSessionNow();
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
    if (boardRef.current.archived || pendingObjectIdRef.current !== null) return false;
    if (!canManageObject(object) || object.locked) return false;
    return true;
  }

  function releasePointerCapture(session: GestureSession): void {
    if (session.captureElement.hasPointerCapture?.(session.pointerId)) {
      try {
        session.captureElement.releasePointerCapture(session.pointerId);
      } catch {
        // Ignore capture release failures during cancel/unmount.
      }
    }
  }

  function finalizeGesture(session: GestureSession, commit: boolean): void {
    if (gestureRef.current === session) gestureRef.current = null;
    releasePointerCapture(session);
    setDragging(null);
    const currentPoint = session.lastPointer;
    const computed =
      commit && currentPoint
        ? computeGestureTransform(session, boardRef.current.sheet, currentPoint)
        : null;
    if (!commit || !computed || transformsEqual(computed, session.startTransform)) {
      applyDraft(null);
      if (session.editSession) releaseSessionLocalAndServer(session.editSession);
      return;
    }
    showRelease(session.object.objectId, session.mode);
    void commitTransform(session.object, computed);
  }

  function beginGesture(
    event: ReactPointerEvent<HTMLElement>,
    object: BoardObjectView,
    mode: BoardEditorGestureMode,
  ): void {
    if (!canStartGesture(object) || gestureRef.current) return;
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
    const session: GestureSession = {
      mode,
      pointerId: event.pointerId,
      object,
      captureElement,
      startTransform: object.transform,
      startPointer: pointer,
      preserveAspect: object.type === "image" || object.type === "sticker",
      acquireStarted: false,
      ready: false,
      lastPointer: pointer,
      pendingCommit: null,
      editSession: null,
    };
    gestureRef.current = session;
  }

  function startGestureAcquire(session: GestureSession): void {
    if (session.acquireStarted) return;
    session.acquireStarted = true;
    void ensureEditSession(session.object).then((editSession) => {
      if (gestureRef.current !== session) {
        if (editSession) releaseSessionLocalAndServer(editSession);
        return;
      }
      if (!editSession) {
        finalizeGesture(session, false);
        return;
      }
      session.ready = true;
      session.editSession = editSession;
      if (session.pendingCommit !== null) {
        finalizeGesture(session, session.pendingCommit);
        return;
      }
      setDragging({ objectId: session.object.objectId, mode: session.mode });
      if (session.lastPointer) {
        const candidate = computeGestureTransform(
          session,
          boardRef.current.sheet,
          session.lastPointer,
        );
        if (candidate) applyDraft({ objectId: session.object.objectId, transform: candidate });
      }
    });
  }

  function startMove(event: ReactPointerEvent<HTMLElement>, object: BoardObjectView): void {
    if (!boardRef.current.archived) {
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
    session.lastPointer = current;
    if (!session.ready) {
      startGestureAcquire(session);
      return;
    }
    const candidate = computeGestureTransform(session, boardRef.current.sheet, current);
    if (candidate) {
      applyDraft({ objectId: session.object.objectId, transform: candidate });
    }
  }

  function finishGesture(event: ReactPointerEvent<HTMLElement>, commit: boolean): void {
    const session = gestureRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    if (!session.ready) {
      if (!session.acquireStarted) {
        finalizeGesture(session, false);
        return;
      }
      session.pendingCommit = commit;
      return;
    }
    finalizeGesture(session, commit);
  }

  async function commitTransform(
    object: BoardObjectView,
    transform: BoardObjectTransform,
  ): Promise<void> {
    if (pendingObjectIdRef.current !== null) return;
    const session = await ensureEditSession(object);
    if (!session) return;
    if (pendingObjectIdRef.current !== null) return;
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestUpdateBoardObject({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: object.objectId,
      input: {
        expectedObjectRevision: object.revision,
        transform,
        editSessionId: session.editSessionId,
        clientInstanceId: getClientInstanceId(),
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      applyDraft(null);
      handleFailedMutation(envelope.error, session, BOARDS_CONTENT.objectMutationErrorPrefix);
      return;
    }
    forgetSession(session);
    applyDraft(null);
    onObjectUpdated(envelope.data);
    pushHistory("transform", object, envelope.data);
    setSavedNotice(BOARDS_CONTENT.transformSavedNotice);
  }

  function nudgeObject(object: BoardObjectView, deltaX: number, deltaY: number): void {
    if (!canStartGesture(object)) return;
    const candidate = moveBoardObjectBy({
      transform: object.transform,
      sheet: boardRef.current.sheet,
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
      sheet: boardRef.current.sheet,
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
      sheet: boardRef.current.sheet,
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
    const session = await ensureEditSession(object);
    if (!session) return false;
    if (pendingObjectIdRef.current !== null) return false;
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestUpdateBoardObject({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: object.objectId,
      input: {
        expectedObjectRevision: object.revision,
        payload,
        editSessionId: session.editSessionId,
        clientInstanceId: getClientInstanceId(),
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      handleFailedMutation(envelope.error, session, BOARDS_CONTENT.objectMutationErrorPrefix);
      return false;
    }
    forgetSession(session);
    onObjectUpdated(envelope.data);
    pushHistory("payload", object, envelope.data);
    setSavedNotice(BOARDS_CONTENT.payloadSavedNotice);
    return true;
  }

  async function replaceMedia(object: BoardImageObjectView, mediaId: string): Promise<boolean> {
    if (pendingObjectIdRef.current !== null || !canManageObject(object) || object.locked) {
      return false;
    }
    const session = await ensureEditSession(object);
    if (!session) return false;
    if (pendingObjectIdRef.current !== null) return false;
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestReplaceBoardMedia({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: object.objectId,
      mediaId,
      expectedObjectRevision: object.revision,
      editSessionId: session.editSessionId,
      clientInstanceId: getClientInstanceId(),
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      handleFailedMutation(envelope.error, session, BOARDS_CONTENT.replaceMediaErrorPrefix);
      return false;
    }
    forgetSession(session);
    onObjectUpdated(envelope.data);
    setSavedNotice(BOARDS_CONTENT.replaceMediaSuccess);
    return true;
  }

  async function toggleLock(object: BoardObjectView): Promise<void> {
    if (pendingObjectIdRef.current !== null || !canManageObject(object)) return;
    const session = await ensureEditSession(object);
    if (!session) return;
    if (pendingObjectIdRef.current !== null) return;
    const nextLocked = !object.locked;
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestUpdateBoardObject({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: object.objectId,
      input: {
        expectedObjectRevision: object.revision,
        locked: nextLocked,
        editSessionId: session.editSessionId,
        clientInstanceId: getClientInstanceId(),
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      handleFailedMutation(envelope.error, session, BOARDS_CONTENT.objectMutationErrorPrefix);
      return;
    }
    forgetSession(session);
    onObjectUpdated(envelope.data);
    pushHistory("lock", object, envelope.data);
    setSavedNotice(nextLocked ? BOARDS_CONTENT.lockSuccess : BOARDS_CONTENT.unlockSuccess);
  }

  async function sendLayer(object: BoardObjectView, position: "front" | "back"): Promise<void> {
    if (pendingObjectIdRef.current !== null || !canManageObject(object) || object.locked) {
      return;
    }
    const session = await ensureEditSession(object);
    if (!session) return;
    if (pendingObjectIdRef.current !== null) return;
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestSetBoardObjectLayer({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: object.objectId,
      position,
      expectedObjectRevision: object.revision,
      editSessionId: session.editSessionId,
      clientInstanceId: getClientInstanceId(),
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      handleFailedMutation(envelope.error, session, BOARDS_CONTENT.objectMutationErrorPrefix);
      return;
    }
    forgetSession(session);
    onObjectUpdated(envelope.data);
    pushHistory("layer", object, envelope.data);
    setSavedNotice(
      position === "front" ? BOARDS_CONTENT.layerFrontSuccess : BOARDS_CONTENT.layerBackSuccess,
    );
  }

  async function deleteObject(object: BoardObjectView): Promise<boolean> {
    if (pendingObjectIdRef.current !== null || !canManageObject(object) || object.locked) {
      return false;
    }
    const session = await ensureEditSession(object);
    if (!session) return false;
    if (pendingObjectIdRef.current !== null) return false;
    setPendingId(object.objectId);
    clearFeedback();
    const envelope = await requestDeleteBoardObject({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: object.objectId,
      expectedObjectRevision: object.revision,
      editSessionId: session.editSessionId,
      clientInstanceId: getClientInstanceId(),
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      handleFailedMutation(envelope.error, session, BOARDS_CONTENT.objectMutationErrorPrefix);
      return false;
    }
    forgetSession(session);
    if (selectedObjectId === object.objectId) setSelectedObjectId(null);
    applyDraft(null);
    onObjectDeleted(object.objectId);
    pushHistory("delete", object, null);
    setSavedNotice(BOARDS_CONTENT.deleteObjectSuccess);
    return true;
  }

  async function deleteHistoryObject(
    current: BoardObjectView,
  ): Promise<
    { ok: true } | { ok: false; drop: boolean; handled: boolean; error?: ApiErrorPayload }
  > {
    const session = await ensureEditSession(current);
    if (!session) return { ok: false, drop: false, handled: true };
    if (pendingObjectIdRef.current !== null) return { ok: false, drop: false, handled: true };
    setPendingId(current.objectId);
    clearFeedback();
    const envelope = await requestDeleteBoardObject({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: current.objectId,
      expectedObjectRevision: current.revision,
      editSessionId: session.editSessionId,
      clientInstanceId: getClientInstanceId(),
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      if (isBoardRevisionConflict(envelope.error)) {
        releaseSessionLocalAndServer(session);
        return { ok: false, drop: true, handled: false, error: envelope.error };
      }
      if (isEditSessionError(envelope.error)) forgetSession(session);
      else releaseSessionLocalAndServer(session);
      return { ok: false, drop: false, handled: false, error: envelope.error };
    }
    forgetSession(session);
    return { ok: true };
  }

  async function applyHistoryPatch(
    kind: BoardObjectUndoKind,
    target: BoardObjectView,
    current: BoardObjectView,
  ): Promise<HistoryActionResult> {
    const patch = buildBoardObjectUndoPatch(kind, target);
    if (!patch) return { ok: false, drop: true, handled: false };
    const session = await ensureEditSession(current);
    if (!session) return { ok: false, drop: false, handled: true };
    if (pendingObjectIdRef.current !== null) return { ok: false, drop: false, handled: true };
    setPendingId(current.objectId);
    clearFeedback();
    const envelope = await requestUpdateBoardObject({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: current.objectId,
      input: {
        expectedObjectRevision: current.revision,
        ...patch,
        editSessionId: session.editSessionId,
        clientInstanceId: getClientInstanceId(),
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      if (isBoardRevisionConflict(envelope.error)) {
        releaseSessionLocalAndServer(session);
        return { ok: false, drop: true, handled: false, error: envelope.error };
      }
      if (isEditSessionError(envelope.error)) forgetSession(session);
      else releaseSessionLocalAndServer(session);
      return { ok: false, drop: false, handled: false, error: envelope.error };
    }
    forgetSession(session);
    return { ok: true, updatedObject: envelope.data };
  }

  function knownRevisionMatches(
    entry: BoardObjectHistoryEntry,
    current: BoardObjectView | undefined,
  ): current is BoardObjectView {
    if (!current) return false;
    const knownRevision = getHistoryState().latestRevisions.get(entry.objectId);
    return knownRevision === current.revision && canManageObject(current);
  }

  async function applyUndoCreate(entry: BoardObjectHistoryEntry): Promise<HistoryActionResult> {
    const current = boardRef.current.objects.find((object) => object.objectId === entry.objectId);
    if (!knownRevisionMatches(entry, current) || current.locked) {
      return { ok: false, drop: true, handled: false };
    }
    const deleted = await deleteHistoryObject(current);
    if (!deleted.ok) return deleted;
    return { ok: true, entryPatch: { after: current }, deletedObjectId: current.objectId };
  }

  async function applyRedoDelete(entry: BoardObjectHistoryEntry): Promise<HistoryActionResult> {
    const current = boardRef.current.objects.find((object) => object.objectId === entry.objectId);
    if (!knownRevisionMatches(entry, current) || current.locked) {
      return { ok: false, drop: true, handled: false };
    }
    const deleted = await deleteHistoryObject(current);
    if (!deleted.ok) return deleted;
    return {
      ok: true,
      entryPatch: { before: current, after: null },
      deletedObjectId: current.objectId,
    };
  }

  async function applyUndoDelete(entry: BoardObjectHistoryEntry): Promise<HistoryActionResult> {
    if (boardRef.current.objects.some((object) => object.objectId === entry.objectId)) {
      return { ok: false, drop: true, handled: false };
    }
    setPendingId(entry.objectId);
    clearFeedback();
    const envelope = await requestRestoreBoardObject({
      familyId,
      boardId: boardRef.current.boardId,
      objectId: entry.objectId,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      if (isBoardRevisionConflict(envelope.error)) {
        return { ok: false, drop: true, handled: false, error: envelope.error };
      }
      return { ok: false, drop: false, handled: false, error: envelope.error };
    }
    return {
      ok: true,
      entryPatch: { before: envelope.data, after: null },
      addedObject: envelope.data,
    };
  }

  async function applyRedoCreate(entry: BoardObjectHistoryEntry): Promise<HistoryActionResult> {
    const snapshot = entry.after;
    if (!snapshot) return { ok: false, drop: true, handled: false };
    if (boardRef.current.objects.some((object) => object.objectId === entry.objectId)) {
      return { ok: false, drop: true, handled: false };
    }
    const input = buildBoardObjectCreateInputFromView(snapshot);
    if (!input) return { ok: false, drop: true, handled: false };
    setPendingId(entry.objectId);
    clearFeedback();
    const envelope = await requestCreateBoardObject({
      familyId,
      boardId: boardRef.current.boardId,
      input,
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      return { ok: false, drop: false, handled: false, error: envelope.error };
    }
    return {
      ok: true,
      entryPatch: { objectId: envelope.data.objectId, before: null, after: envelope.data },
      addedObject: envelope.data,
    };
  }

  async function applySheetHistory(
    target: BoardSheetSnapshot,
    expectedCurrent: BoardSheetSnapshot,
  ): Promise<HistoryActionResult> {
    if (boardRef.current.archived) return { ok: false, drop: false, handled: true };
    if (!boardSheetSnapshotsEqual(boardRef.current.sheet, expectedCurrent)) {
      return { ok: false, drop: true, handled: false };
    }
    setPendingId(SHEET_HISTORY_PENDING_ID);
    clearFeedback();
    const envelope = await requestUpdateBoardSheetLayout({
      familyId,
      boardId: boardRef.current.boardId,
      input: {
        ...target,
        expectedSpaceRevision: boardRef.current.spaceRevision,
      },
      idempotencyKey: globalThis.crypto.randomUUID(),
    });
    setPendingId(null);
    if (!envelope.ok) {
      if (isBoardRevisionConflict(envelope.error)) {
        return { ok: false, drop: true, handled: false, error: envelope.error };
      }
      return { ok: false, drop: false, handled: false, error: envelope.error };
    }
    onSheetUpdated(envelope.data);
    return { ok: true };
  }

  function finishHistoryAction(
    direction: "undo" | "redo",
    entry: BoardHistoryEntry,
    result: HistoryActionResult,
  ): void {
    const state = getHistoryState();
    const conflictNotice =
      direction === "undo" ? BOARDS_CONTENT.undoConflictNotice : BOARDS_CONTENT.redoConflictNotice;
    if (!result.ok) {
      if (result.drop) {
        if (direction === "undo") state.undo = state.undo.slice(0, -1);
        else state.redo = state.redo.slice(0, -1);
        bumpHistory();
        setConflict(false);
        setErrorMessage(conflictNotice);
      } else if (!result.handled && result.error) {
        if (isBoardRevisionConflict(result.error)) {
          setConflict(false);
          setErrorMessage(conflictNotice);
        } else {
          handleMutationError(result.error, BOARDS_CONTENT.objectMutationErrorPrefix);
        }
      }
      return;
    }
    const updatedEntry: BoardHistoryEntry =
      entry.kind === "sheet" ? entry : { ...entry, ...(result.entryPatch ?? {}) };
    if (direction === "undo") {
      state.undo = state.undo.slice(0, -1);
      state.redo = [...state.redo.slice(-(MAX_HISTORY_ENTRIES - 1)), updatedEntry];
    } else {
      state.redo = state.redo.slice(0, -1);
      state.undo = [...state.undo.slice(-(MAX_HISTORY_ENTRIES - 1)), updatedEntry];
    }
    if (
      updatedEntry.kind !== "sheet" &&
      entry.kind !== "sheet" &&
      updatedEntry.objectId !== entry.objectId
    ) {
      state.latestRevisions.delete(entry.objectId);
    }
    if (result.updatedObject) {
      state.latestRevisions.set(result.updatedObject.objectId, result.updatedObject.revision);
      onObjectUpdated(result.updatedObject);
    }
    if (result.deletedObjectId) {
      state.latestRevisions.delete(result.deletedObjectId);
      if (selectedObjectId === result.deletedObjectId) setSelectedObjectId(null);
      applyDraft(null);
      onObjectDeleted(result.deletedObjectId);
    }
    if (result.addedObject) {
      state.latestRevisions.set(result.addedObject.objectId, result.addedObject.revision);
      onObjectAdded(result.addedObject, "");
      setSelectedObjectId(result.addedObject.objectId);
    }
    bumpHistory();
    setConflict(false);
    setErrorMessage(null);
    setSavedNotice(
      direction === "undo" ? BOARDS_CONTENT.undoSuccessNotice : BOARDS_CONTENT.redoSuccessNotice,
    );
  }

  async function undo(): Promise<void> {
    if (pendingObjectIdRef.current !== null || gestureRef.current) return;
    const state = getHistoryState();
    const entry = state.undo[state.undo.length - 1];
    if (!entry) return;
    let result: HistoryActionResult;
    if (entry.kind === "sheet") {
      result = await applySheetHistory(entry.before, entry.after);
    } else if (entry.kind === "create") {
      result = await applyUndoCreate(entry);
    } else if (entry.kind === "delete") {
      result = await applyUndoDelete(entry);
    } else {
      const current = boardRef.current.objects.find((object) => object.objectId === entry.objectId);
      const knownRevision = state.latestRevisions.get(entry.objectId);
      if (!current || knownRevision !== current.revision || !entry.before) {
        result = { ok: false, drop: true, handled: false };
      } else {
        result = await applyHistoryPatch(entry.kind, entry.before, current);
      }
    }
    finishHistoryAction("undo", entry, result);
  }

  async function redo(): Promise<void> {
    if (pendingObjectIdRef.current !== null || gestureRef.current) return;
    const state = getHistoryState();
    const entry = state.redo[state.redo.length - 1];
    if (!entry) return;
    let result: HistoryActionResult;
    if (entry.kind === "sheet") {
      result = await applySheetHistory(entry.after, entry.before);
    } else if (entry.kind === "create") {
      result = await applyRedoCreate(entry);
    } else if (entry.kind === "delete") {
      result = await applyRedoDelete(entry);
    } else {
      const current = boardRef.current.objects.find((object) => object.objectId === entry.objectId);
      const knownRevision = state.latestRevisions.get(entry.objectId);
      if (!current || knownRevision !== current.revision || !entry.after) {
        result = { ok: false, drop: true, handled: false };
      } else {
        result = await applyHistoryPatch(entry.kind, entry.after, current);
      }
    }
    finishHistoryAction("redo", entry, result);
  }

  useEffect(() => {
    undoRef.current = undo;
    redoRef.current = redo;
  });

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
    releaseCurrentSessionNow();
    clearHistory();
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
    canUndo: !board.archived && historyStoreInstance.get(board.boardId).undo.length > 0,
    canRedo: !board.archived && historyStoreInstance.get(board.boardId).redo.length > 0,
    recordObjectCreated,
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
    replaceMedia: (object: BoardImageObjectView, mediaId: string) => replaceMedia(object, mediaId),
    toggleLock: (object: BoardObjectView) => {
      void toggleLock(object);
    },
    sendLayer: (object: BoardObjectView, position: "front" | "back") => {
      void sendLayer(object, position);
    },
    deleteObject: (object: BoardObjectView) => deleteObject(object),
    undo: () => {
      void undo();
    },
    redo: () => {
      void redo();
    },
    react: (object: BoardObjectView, reaction: BoardReactionValue) => {
      void react(object, reaction);
    },
    reloadBoard,
  };
}

export type BoardObjectEditor = ReturnType<typeof useBoardObjectEditor>;
