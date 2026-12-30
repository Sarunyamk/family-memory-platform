"use client";

import { useEffect, useRef, useState } from "react";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import type { BoardDetailView, BoardObjectView, BoardView } from "../types";
import { appendBoardObjectToDetail, mergeBoardViewIntoDetail } from "../utils/board-list-state";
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

  return {
    detail,
    phase,
    errorMessage,
    noticeMessage,
    reload,
    applyBoardUpdate,
    applyObjectAdded,
  };
}
