"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import type {
  BoardActiveEditSummaryView,
  BoardRoomEventEnvelope,
  BoardStateView,
} from "@/domain/schemas/board-realtime";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type {
  BoardDetailView,
  BoardObjectReactionStateView,
  BoardObjectView,
  BoardView,
} from "../types";
import { applyBoardRoomEvent } from "../utils/apply-board-room-event";
import { appendBoardObjectToDetail, mergeBoardViewIntoDetail } from "../utils/board-list-state";
import { sortBoardObjectsByLayer } from "../utils/board-object-order";
import { requestGetBoard } from "../utils/request-get-board";
import { requestGetBoardState } from "../utils/request-get-board-state";
import { useBoardRealtime, type BoardRealtimeEventOutcome } from "./use-board-realtime";

function stateToDetail(state: BoardStateView): BoardDetailView {
  const objects = sortBoardObjectsByLayer(state.objects);
  return {
    ...state.board,
    objects,
    counts: {
      objects: objects.length,
      images: objects.filter((object) => object.type === "image").length,
    },
  };
}

export function useBoardDetail(params: {
  familyId: string;
  boardId: string;
  onBoardSynced: (detail: BoardDetailView) => void;
  onBoardDeleted: () => void;
}) {
  const { familyId, boardId, onBoardSynced, onBoardDeleted } = params;
  const [detail, setDetail] = useState<BoardDetailView | null>(null);
  const [activeEdits, setActiveEdits] = useState<BoardActiveEditSummaryView[]>([]);
  const [stateCursor, setStateCursor] = useState<string | null>(null);
  const [phase, setPhase] = useState<"loading" | "idle" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestSequence = useRef(0);
  const onSyncedRef = useRef(onBoardSynced);
  const onBoardDeletedRef = useRef(onBoardDeleted);
  const detailRef = useRef<BoardDetailView | null>(null);
  const activeEditsRef = useRef<BoardActiveEditSummaryView[]>([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    onSyncedRef.current = onBoardSynced;
  }, [onBoardSynced]);
  useEffect(() => {
    onBoardDeletedRef.current = onBoardDeleted;
  }, [onBoardDeleted]);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  function commitDetail(next: BoardDetailView): void {
    detailRef.current = next;
    setDetail(next);
    onSyncedRef.current(next);
  }

  function commitActiveEdits(next: BoardActiveEditSummaryView[]): void {
    activeEditsRef.current = next;
    setActiveEdits(next);
  }

  useEffect(() => {
    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    let active = true;
    const timeout = setTimeout(() => {
      if (!active || requestSequence.current !== sequence) return;
      setPhase("loading");
      setErrorMessage(null);
      setNoticeMessage(null);
      setStateCursor(null);
      void (async () => {
        const stateEnvelope = await requestGetBoardState({ familyId, boardId });
        if (!active || requestSequence.current !== sequence) return;
        if (stateEnvelope.ok) {
          const nextDetail = stateToDetail(stateEnvelope.data);
          commitDetail(nextDetail);
          commitActiveEdits(stateEnvelope.data.activeEditSummary);
          setStateCursor(stateEnvelope.data.stateCursor);
          setPhase("idle");
          return;
        }
        if (stateEnvelope.error.code === API_ERROR_CODES.serviceUnavailable) {
          const boardEnvelope = await requestGetBoard({ familyId, boardId });
          if (!active || requestSequence.current !== sequence) return;
          if (boardEnvelope.ok) {
            commitDetail(boardEnvelope.data);
            commitActiveEdits([]);
            setPhase("idle");
            return;
          }
          setDetail(null);
          detailRef.current = null;
          setPhase("error");
          setErrorMessage(formatApiErrorNotice(boardEnvelope.error));
          return;
        }
        setDetail(null);
        detailRef.current = null;
        setPhase("error");
        setErrorMessage(formatApiErrorNotice(stateEnvelope.error));
      })();
    }, 0);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [familyId, boardId, reloadToken]);

  function reload(): void {
    setNoticeMessage(null);
    setDetail(null);
    detailRef.current = null;
    setActiveEdits([]);
    activeEditsRef.current = [];
    setStateCursor(null);
    setReloadToken((value) => value + 1);
  }

  async function refreshSnapshot(): Promise<string | null> {
    const envelope = await requestGetBoardState({ familyId, boardId });
    if (!mountedRef.current) return null;
    if (!envelope.ok) return null;
    const nextDetail = stateToDetail(envelope.data);
    commitDetail(nextDetail);
    commitActiveEdits(envelope.data.activeEditSummary);
    return envelope.data.stateCursor;
  }

  function handleRealtimeEvent(event: BoardRoomEventEnvelope): BoardRealtimeEventOutcome {
    const current = detailRef.current;
    if (!current) return "ok";
    const result = applyBoardRoomEvent({
      detail: current,
      activeEdits: activeEditsRef.current,
      event,
    });
    if (result.kind === "applied") {
      const detailChanged = result.detail !== current;
      if (detailChanged) commitDetail(result.detail);
      if (result.activeEdits !== activeEditsRef.current) commitActiveEdits(result.activeEdits);
      return "ok";
    }
    if (result.kind === "deleted") {
      onBoardDeletedRef.current();
      return "deleted";
    }
    return "resync";
  }

  function handleAccessLost(): void {
    if (!mountedRef.current) return;
    reload();
  }

  const realtime = useBoardRealtime({
    familyId,
    boardId,
    cursor: stateCursor,
    onEvent: handleRealtimeEvent,
    refreshSnapshot,
    onAccessLost: handleAccessLost,
  });

  function applyBoardUpdate(view: BoardView, notice: string): void {
    const current = detailRef.current;
    if (!current) return;
    const next = mergeBoardViewIntoDetail(current, view);
    commitDetail(next);
    setNoticeMessage(notice);
  }

  function applyObjectAdded(object: BoardObjectView, notice: string): void {
    const current = detailRef.current;
    if (!current) return;
    const next = appendBoardObjectToDetail(current, object);
    commitDetail(next);
    setNoticeMessage(notice);
  }

  function applyObjectUpdated(object: BoardObjectView): void {
    const current = detailRef.current;
    if (!current) return;
    const objects = sortBoardObjectsByLayer(
      current.objects.map((existing) =>
        existing.objectId === object.objectId ? object : existing,
      ),
    );
    const next: BoardDetailView = {
      ...current,
      objects,
      counts: {
        objects: objects.length,
        images: objects.filter((item) => item.type === "image").length,
      },
    };
    commitDetail(next);
  }

  function applyObjectDeleted(objectId: string): void {
    const current = detailRef.current;
    if (!current) return;
    const objects = current.objects.filter((item) => item.objectId !== objectId);
    commitDetail({
      ...current,
      objects,
      counts: {
        objects: objects.length,
        images: objects.filter((item) => item.type === "image").length,
      },
    });
    commitActiveEdits(activeEditsRef.current.filter((item) => item.objectId !== objectId));
  }

  function applyObjectReaction(objectId: string, reactions: BoardObjectReactionStateView): void {
    const current = detailRef.current;
    if (!current) return;
    commitDetail({
      ...current,
      objects: current.objects.map((object) =>
        object.objectId === objectId && object.type !== "sticker"
          ? { ...object, reactions }
          : object,
      ),
    });
  }

  const realtimeController = useMemo(
    () => ({
      status: realtime.status,
      connectionId: realtime.connectionId,
      presences: realtime.presences,
      updatePresenceSelection: realtime.updatePresenceSelection,
      updatePresenceCursor: realtime.updatePresenceCursor,
    }),
    [
      realtime.status,
      realtime.connectionId,
      realtime.presences,
      realtime.updatePresenceSelection,
      realtime.updatePresenceCursor,
    ],
  );

  return {
    detail,
    phase,
    errorMessage,
    noticeMessage,
    activeEdits,
    realtime: realtimeController,
    reload,
    applyBoardUpdate,
    applyObjectAdded,
    applyObjectUpdated,
    applyObjectDeleted,
    applyObjectReaction,
  };
}
