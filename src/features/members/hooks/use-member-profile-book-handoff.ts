"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import {
  BOOK_HANDOFF_DURATION_MS,
  BOOK_HANDOFF_SCROLL_SETTLE_MAX_MS,
  buildBookHandoffFrame,
  clampBookHandoffProgress,
  resolveBookHandoffMode,
  toBookHandoffRect,
  type BookHandoffRect,
} from "../utils/book-handoff";
import type { MemberProfileBookHandoffController } from "./member-profile-book-context";

const READER_SELECTOR = '[data-member-life-book-reader="true"]';
const COVER_SELECTOR = '[data-life-book-cover="true"]';
const BOOK_SELECTOR = "[data-life-book-open]";
const TOGGLE_SELECTOR = "button[aria-expanded]";

type Handoff = {
  sourceRect: BookHandoffRect;
  nonce: number;
};

function findReader(): HTMLElement | null {
  return document.querySelector<HTMLElement>(READER_SELECTOR);
}

function findCover(reader: HTMLElement): HTMLElement | null {
  return reader.querySelector<HTMLElement>(COVER_SELECTOR);
}

function findToggle(reader: HTMLElement): HTMLElement | null {
  return reader.querySelector<HTMLElement>(TOGGLE_SELECTOR);
}

function scrollReaderIntoView(reader: HTMLElement, reduceMotion: boolean): void {
  reader.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
}

function focusReaderToggle(reader: HTMLElement): void {
  findToggle(reader)?.focus({ preventScroll: true });
}

/**
 * Coordinates the profile member card → Life Book cover handoff. The source
 * card surface flies to the live cover rect while the page scrolls, then the
 * reader opens on the first story. Reduced motion and missing rects fall back
 * to an instant/smooth open with the existing reader cover transition.
 */
export function useMemberProfileBookHandoff(params: { reduceMotion: boolean }): {
  controller: MemberProfileBookHandoffController;
  flying: boolean;
  overlayRef: RefObject<HTMLDivElement | null>;
  overlayStyle: CSSProperties | undefined;
} {
  const { reduceMotion } = params;
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const handoffActiveRef = useRef(false);
  const nonceRef = useRef(0);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const openHandlerRef = useRef<(() => void) | null>(null);

  const registerLifeBookOpen = useCallback((openLifeBook: (() => void) | null): void => {
    openHandlerRef.current = openLifeBook;
  }, []);

  const openLifeBook = useCallback((): void => {
    openHandlerRef.current?.();
  }, []);

  const requestLifeBookOpen = useCallback(
    (sourceElement: HTMLElement | null): boolean => {
      if (typeof document === "undefined") return false;
      const reader = findReader();
      const book = reader?.querySelector<HTMLElement>(BOOK_SELECTOR) ?? null;
      const cover = reader ? findCover(reader) : null;
      const sourceRect = toBookHandoffRect(sourceElement?.getBoundingClientRect() ?? null);
      const mode = resolveBookHandoffMode({
        reduceMotion,
        isBookOpen: book?.getAttribute("data-life-book-open") === "true",
        hasValidSource: Boolean(sourceRect),
        hasReader: Boolean(reader),
        hasCover: Boolean(cover),
      });
      if (!reader || mode === "unhandled") return false;
      if (mode === "focus-scroll") {
        scrollReaderIntoView(reader, reduceMotion);
        focusReaderToggle(reader);
        return true;
      }
      if (mode === "open-scroll" || !sourceRect) {
        scrollReaderIntoView(reader, reduceMotion);
        openLifeBook();
        focusReaderToggle(reader);
        return true;
      }
      if (handoffActiveRef.current) return true;
      handoffActiveRef.current = true;
      nonceRef.current += 1;
      setHandoff({ sourceRect, nonce: nonceRef.current });
      return true;
    },
    [openLifeBook, reduceMotion],
  );

  useEffect(() => {
    if (!handoff) return;
    const reader = findReader();
    const cover = reader ? findCover(reader) : null;
    const overlay = overlayRef.current;
    const startedAt = performance.now();
    let frameId = 0;
    let lastScrollY = window.scrollY;
    let stableFrames = 0;
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      handoffActiveRef.current = false;
      setHandoff(null);
      openLifeBook();
      if (reader) focusReaderToggle(reader);
    };

    if (reader && cover) scrollReaderIntoView(reader, false);

    const tick = (now: number) => {
      if (!reader || !cover) {
        finish();
        return;
      }
      const targetRect = toBookHandoffRect(cover.getBoundingClientRect());
      const elapsed = now - startedAt;
      const frame = targetRect
        ? buildBookHandoffFrame({
            sourceRect: handoff.sourceRect,
            targetRect,
            progress: clampBookHandoffProgress(elapsed),
          })
        : null;
      if (overlay && frame) {
        overlay.style.transform = `translate3d(${frame.x}px, ${frame.y}px, 0) scale(${frame.scaleX}, ${frame.scaleY})`;
      }
      const scrollY = window.scrollY;
      const stable = Math.abs(scrollY - lastScrollY) < 0.5;
      stableFrames = stable ? stableFrames + 1 : 0;
      lastScrollY = scrollY;
      const arrived = elapsed >= BOOK_HANDOFF_DURATION_MS && stableFrames >= 2;
      const timedOut = elapsed >= BOOK_HANDOFF_DURATION_MS + BOOK_HANDOFF_SCROLL_SETTLE_MAX_MS;
      if (!targetRect || arrived || timedOut) {
        finish();
        return;
      }
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      finished = true;
      window.cancelAnimationFrame(frameId);
      handoffActiveRef.current = false;
    };
  }, [handoff, openLifeBook]);

  const controller = useMemo<MemberProfileBookHandoffController>(
    () => ({ requestLifeBookOpen, registerLifeBookOpen }),
    [requestLifeBookOpen, registerLifeBookOpen],
  );

  const overlayStyle: CSSProperties | undefined = handoff
    ? {
        width: handoff.sourceRect.width,
        height: handoff.sourceRect.height,
        transform: `translate3d(${handoff.sourceRect.left}px, ${handoff.sourceRect.top}px, 0) scale(1, 1)`,
      }
    : undefined;

  return {
    controller,
    flying: handoff !== null,
    overlayRef,
    overlayStyle,
  };
}
