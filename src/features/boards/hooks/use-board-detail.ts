"use client";

import { useEffect, useRef, useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type {
  BoardDetailView,
  BoardObjectReactionStateView,
  BoardObjectView,
  BoardView,
} from "../types";
import { appendBoardObjectToDetail, mergeBoardViewIntoDetail } from "../utils/board-list-state";
import { sortBoardObjectsByLayer } from "../utils/board-object-order";
import { requestGetBoard } from "../utils/request-get-board";

export function useBoardDetail(params: {
  familyId: string;
  boardId: string;
  onBoardSynced: (detail: BoardDetailView) => void;
}) {
  const { familyId, boardId, onBoardSynced } = params;
  const [detail, setDetail] = useState<BoardDetailView | null>(null);
  const [phase, setPhase] = useState<"loading" | "idle" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestSequence = useRef(0);
  const onSyncedRef = useRef(onBoardSynced);

  useEffect(() => {
    onSyncedRef.current = onBoardSynced;
  }, [onBoardSynced]);

  useEffect(() => {
    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    let active = true;
    const timeout = setTimeout(() => {
      if (!active || requestSequence.current !== sequence) return;
      setPhase("loading");
      setErrorMessage(null);
      setNoticeMessage(null);
      void requestGetBoard({ familyId, boardId }).then((envelope) => {
        if (!active || requestSequence.current !== sequence) return;
        if (!envelope.ok) {
          setDetail(null);
          setPhase("error");
          setErrorMessage(formatApiErrorNotice(envelope.error));
          return;
        }
        setDetail(envelope.data);
        setPhase("idle");
        onSyncedRef.current(envelope.data);
      });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [familyId, boardId, reloadToken]);

  function reload(): void {
    setNoticeMessage(null);
    setDetail(null);
    setReloadToken((value) => value + 1);
  }

  function applyBoardUpdate(view: BoardView, notice: string): void {
    if (!detail) return;
    const next = mergeBoardViewIntoDetail(detail, view);
    setDetail(next);
    onSyncedRef.current(next);
    setNoticeMessage(notice);
  }

  function applyObjectAdded(object: BoardObjectView, notice: string): void {
    if (!detail) return;
    const next = appendBoardObjectToDetail(detail, object);
    setDetail(next);
    onSyncedRef.current(next);
    setNoticeMessage(notice);
  }

  function applyObjectUpdated(object: BoardObjectView): void {
    if (!detail) return;
    const objects = sortBoardObjectsByLayer(
      detail.objects.map((current) => (current.objectId === object.objectId ? object : current)),
    );
    const next: BoardDetailView = {
      ...detail,
      objects,
      counts: {
        objects: objects.length,
        images: objects.filter((item) => item.type === "image").length,
      },
    };
    setDetail(next);
    onSyncedRef.current(next);
  }

  function applyObjectDeleted(objectId: string): void {
    if (!detail) return;
    const objects = detail.objects.filter((item) => item.objectId !== objectId);
    const next: BoardDetailView = {
      ...detail,
      objects,
      counts: {
        objects: objects.length,
        images: objects.filter((item) => item.type === "image").length,
      },
    };
    setDetail(next);
    onSyncedRef.current(next);
  }

  function applyObjectReaction(objectId: string, reactions: BoardObjectReactionStateView): void {
    if (!detail) return;
    setDetail({
      ...detail,
      objects: detail.objects.map((object) =>
        object.objectId === objectId && object.type !== "sticker"
          ? { ...object, reactions }
          : object,
      ),
    });
  }

  return {
    detail,
    phase,
    errorMessage,
    noticeMessage,
    reload,
    applyBoardUpdate,
    applyObjectAdded,
    applyObjectUpdated,
    applyObjectDeleted,
    applyObjectReaction,
  };
}
