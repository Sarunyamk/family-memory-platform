"use client";

import { useCallback, useContext, useEffect, useState } from "react";
import { MemberProfileBookContext } from "./member-profile-book-context";
import {
  resolveLifeBookTurnDirection,
  type LifeBookTurnDirection,
} from "../utils/resolve-life-book-turn-direction";

export const LIFE_BOOK_COVER_CLOSE_MS = 460;

/**
 * Local reader state for the Member Life Book: cover open/close phases,
 * page navigation, directional page-curl nonce, and reduced-motion instant
 * open/close. The close timer is cleared on unmount or when closed early.
 */
export function useMemberLifeBookReader(memoryCount: number, reduceMotion: boolean) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [turnDirection, setTurnDirection] = useState<LifeBookTurnDirection>(null);
  const [turnNonce, setTurnNonce] = useState(0);
  const safeIndex = memoryCount > 0 ? Math.min(pageIndex, memoryCount - 1) : 0;
  const isFirst = safeIndex <= 0;
  const isLast = memoryCount <= 1 || safeIndex >= memoryCount - 1;

  const openBook = useCallback((): void => {
    setPageIndex(0);
    setTurnDirection(null);
    setTurnNonce((value) => value + 1);
    setClosing(false);
    setOpen(true);
  }, []);
  const bookHandoff = useContext(MemberProfileBookContext);

  useEffect(() => {
    if (!bookHandoff) return;
    bookHandoff.registerLifeBookOpen(openBook);
    return () => {
      bookHandoff.registerLifeBookOpen(null);
    };
  }, [bookHandoff, openBook]);

  function closeBook(): void {
    if (!open || closing) return;
    if (reduceMotion) {
      setOpen(false);
      setClosing(false);
      setTurnDirection(null);
      return;
    }
    setClosing(true);
  }

  function goTo(nextIndex: number): void {
    if (!open || closing || nextIndex < 0 || nextIndex >= memoryCount) return;
    setPageIndex(nextIndex);
    setTurnDirection(resolveLifeBookTurnDirection(safeIndex, nextIndex));
    setTurnNonce((value) => value + 1);
  }

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setTurnDirection(null);
    }, LIFE_BOOK_COVER_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [closing]);

  return {
    open,
    closing,
    coverOpen: open && !closing,
    pageIndex: safeIndex,
    turnDirection,
    turnNonce,
    isFirst,
    isLast,
    openBook,
    closeBook,
    goPrevious: () => goTo(safeIndex - 1),
    goNext: () => goTo(safeIndex + 1),
  };
}
