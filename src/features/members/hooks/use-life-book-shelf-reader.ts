"use client";

import { useEffect, useRef, useState } from "react";
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { LIFE_BOOK_SHELF_CONTENT } from "../constants/life-book-shelf-content";
import type { LifeBookMemoryView, LifeBookShelfBook } from "../types";

const LEAF_TURN_MS = 680;
const SNAP_BACK_MS = 240;
const SWIPE_THRESHOLD_PX = 48;
const DRAG_ACTIVATION_PX = 8;
const DRAG_COMMIT_RATIO = 0.3;

export type ShelfLeafDirection = "next" | "prev";

export type ShelfLeafState = {
  direction: ShelfLeafDirection;
  progress: number;
  animating: boolean;
  durationMs: number;
};

type DragMode = ShelfLeafDirection | "close" | "close-end";

type DragState = {
  x: number;
  pointerId: number;
  mode: DragMode | null;
  width: number;
  active: boolean;
  progress: number;
};

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

function playShelfSound(
  audioRef: { current: AudioContext | null },
  kind: "open" | "close" | "flip",
): void {
  try {
    const Context = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
    if (!Context) return;
    const context = audioRef.current ?? new Context();
    audioRef.current = context;
    if (context.state === "suspended") void context.resume();
    const duration = kind === "open" ? 0.42 : kind === "close" ? 0.34 : 0.24;
    const buffer = context.createBuffer(
      1,
      Math.floor(context.sampleRate * duration),
      context.sampleRate,
    );
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < channel.length; index += 1) {
      const progress = index / channel.length;
      const envelope = Math.pow(1 - progress, 1.7) * (kind === "open" ? 0.75 : 0.5);
      channel[index] =
        (Math.random() * 2 - 1) *
        envelope *
        (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, progress * 1.1)));
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(
      kind === "open" ? 480 : kind === "close" ? 300 : 1250,
      context.currentTime,
    );
    filter.frequency.exponentialRampToValueAtTime(
      kind === "open" ? 1500 : kind === "close" ? 1200 : 3000,
      context.currentTime + duration,
    );
    filter.Q.value = 0.8;
    const gain = context.createGain();
    gain.gain.value = kind === "open" ? 0.55 : 0.34;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
    if (kind !== "flip") {
      const oscillator = context.createOscillator();
      const oscillatorGain = context.createGain();
      oscillator.frequency.value = kind === "open" ? 92 : 70;
      oscillatorGain.gain.setValueAtTime(kind === "open" ? 0.12 : 0.08, context.currentTime);
      oscillatorGain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.28);
      oscillator.connect(oscillatorGain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.3);
    }
  } catch {
    // Audio is optional; ignore unsupported or blocked contexts.
  }
}

export function buildShelfLeafStyle(leaf: ShelfLeafState | null): CSSProperties {
  if (!leaf) return {};
  const clamped = Math.max(0, Math.min(1, leaf.progress));
  const lift = Math.sin(Math.PI * clamped) * 14;
  const angle = leaf.direction === "next" ? -180 * clamped : -180 + 180 * clamped;
  const style: CSSProperties = {
    transform: `translateZ(${lift.toFixed(2)}px) rotateY(${angle.toFixed(2)}deg)`,
  };
  if (leaf.animating) style.transitionDuration = `${leaf.durationMs}ms`;
  return style;
}

export function useLifeBookShelfReader(params: {
  book: LifeBookShelfBook;
  reduceMotion: boolean;
  onClose: () => void;
}) {
  const { book, reduceMotion, onClose } = params;
  const [coverOpen, setCoverOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [leaf, setLeaf] = useState<ShelfLeafState | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const raf2Ref = useRef<number | null>(null);
  const lastCloseAtRef = useRef(0);
  const suppressClickRef = useRef(false);
  const dragRef = useRef<DragState | null>(null);
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (raf2Ref.current !== null) window.cancelAnimationFrame(raf2Ref.current);
      timerRef.current = null;
      rafRef.current = null;
      raf2Ref.current = null;
    };
  }, []);

  const memories: readonly LifeBookMemoryView[] = book.memories;
  const memoryCount = memories.length;
  const hasMemories = memoryCount > 0;
  const safePageIndex = hasMemories ? Math.min(pageIndex, memoryCount - 1) : 0;
  const isFirst = !hasMemories || safePageIndex <= 0;
  const isLast = !hasMemories || safePageIndex >= memoryCount - 1;
  const forwardIndex = Math.min(safePageIndex + 1, Math.max(0, memoryCount - 1));
  const backwardIndex = Math.max(safePageIndex - 1, 0);

  const turningNext = leaf?.direction === "next";
  const turningPrev = leaf?.direction === "prev";
  const baseLeftIndex = turningPrev ? backwardIndex : safePageIndex;
  const baseRightIndex = turningNext ? forwardIndex : safePageIndex;
  const leafFrontIndex = turningPrev ? backwardIndex : safePageIndex;
  const leafBackIndex = turningNext ? forwardIndex : safePageIndex;

  function clearTimer(): void {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }

  function clearFrames(): void {
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    if (raf2Ref.current !== null) window.cancelAnimationFrame(raf2Ref.current);
    rafRef.current = null;
    raf2Ref.current = null;
  }

  function sound(kind: "open" | "close" | "flip"): void {
    if (soundOn) playShelfSound(audioRef, kind);
  }

  function completeTurn(direction: ShelfLeafDirection): void {
    clearTimer();
    clearFrames();
    setPageIndex((current) =>
      direction === "next"
        ? Math.min(current + 1, Math.max(0, memoryCount - 1))
        : Math.max(current - 1, 0),
    );
    setLeaf(null);
  }

  function startTurn(direction: ShelfLeafDirection): void {
    if (!coverOpen || !hasMemories || leaf) return;
    if (direction === "next" && isLast) return;
    if (direction === "prev" && isFirst) return;
    if (reduceMotion) {
      completeTurn(direction);
      return;
    }
    clearTimer();
    clearFrames();
    sound("flip");
    setLeaf({ direction, progress: 0, animating: false, durationMs: LEAF_TURN_MS });
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      setLeaf((current) =>
        current && current.direction === direction
          ? { ...current, animating: true, durationMs: LEAF_TURN_MS }
          : current,
      );
      raf2Ref.current = window.requestAnimationFrame(() => {
        raf2Ref.current = null;
        setLeaf((current) =>
          current && current.direction === direction ? { ...current, progress: 1 } : current,
        );
        timerRef.current = window.setTimeout(() => completeTurn(direction), LEAF_TURN_MS + 20);
      });
    });
  }

  function openBook(): void {
    if (coverOpen) return;
    setCoverOpen(true);
    setPageIndex(0);
    setLeaf(null);
    sound("open");
  }

  function closeBook(): void {
    clearTimer();
    clearFrames();
    setCoverOpen(false);
    setPageIndex(0);
    setLeaf(null);
    dragRef.current = null;
    lastCloseAtRef.current = performance.now();
    sound("close");
  }

  function handleCoverClick(): void {
    // A touch tap that closes the book can be followed by a synthesized click
    // on the cover as it moves back into place; ignore that ghost click.
    if (performance.now() - lastCloseAtRef.current < 450) return;
    openBook();
  }

  function toggleSound(): void {
    setSoundOn((current) => {
      const next = !current;
      if (next) playShelfSound(audioRef, "flip");
      return next;
    });
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>): void {
    if (!coverOpen || leaf || dragRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const leftSide = event.clientX <= rect.left + rect.width / 2;
    const mode: DragMode | null = leftSide
      ? isFirst
        ? "close"
        : "prev"
      : isLast
        ? "close-end"
        : "next";
    dragRef.current = {
      x: event.clientX,
      pointerId: event.pointerId,
      mode,
      width: Math.max(120, rect.width / 2),
      active: false,
      progress: 0,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // ignore unsupported pointer capture
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>): void {
    const drag = dragRef.current;
    if (!drag || !drag.mode) return;
    const deltaX = event.clientX - drag.x;
    if (!drag.active && Math.abs(deltaX) >= DRAG_ACTIVATION_PX) {
      drag.active = true;
    }
    if (!drag.active) return;
    const direction = drag.mode;
    const rawProgress =
      direction === "close"
        ? deltaX / drag.width
        : direction === "next" || direction === "close-end"
          ? -deltaX / drag.width
          : deltaX / drag.width;
    drag.progress = Math.max(0, Math.min(1, rawProgress));
    if (reduceMotion || direction === "close" || direction === "close-end") return;
    setLeaf({ direction, progress: drag.progress, animating: false, durationMs: 0 });
  }

  function finishDrag(event: ReactPointerEvent<HTMLDivElement>): void {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    try {
      event.currentTarget.releasePointerCapture(drag.pointerId);
    } catch {
      // ignore unsupported pointer capture
    }
    const deltaX = event.clientX - drag.x;

    if (!drag.active) {
      if (drag.mode === "close" || drag.mode === "prev") closeBook();
      return;
    }

    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 80);

    if (drag.mode === "close") {
      if (deltaX >= SWIPE_THRESHOLD_PX) closeBook();
      return;
    }
    if (drag.mode === "close-end") {
      if (deltaX <= -SWIPE_THRESHOLD_PX) closeBook();
      return;
    }
    if (!drag.mode) return;

    const direction = drag.mode;
    const shouldComplete = drag.progress >= DRAG_COMMIT_RATIO;
    if (reduceMotion) {
      if (shouldComplete) completeTurn(direction);
      return;
    }

    clearTimer();
    if (shouldComplete) {
      sound("flip");
      const durationMs = Math.max(160, Math.round(LEAF_TURN_MS * (1 - drag.progress)));
      setLeaf({ direction, progress: 1, animating: true, durationMs });
      timerRef.current = window.setTimeout(() => completeTurn(direction), durationMs + 20);
      return;
    }
    setLeaf({ direction, progress: 0, animating: true, durationMs: SNAP_BACK_MS });
    timerRef.current = window.setTimeout(() => {
      setLeaf(null);
      timerRef.current = null;
    }, SNAP_BACK_MS + 20);
  }

  function handlePointerCancel(): void {
    dragRef.current = null;
    setLeaf((current) => (current && !current.animating ? null : current));
  }

  function handleSpreadClick(event: ReactMouseEvent<HTMLDivElement>): void {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (!coverOpen) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        startTurn("next");
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        startTurn("prev");
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const totalBookPages = Math.max(0, memoryCount * 2);
  const pageStatus = !coverOpen
    ? LIFE_BOOK_SHELF_CONTENT.coverStatus
    : hasMemories
      ? `${LIFE_BOOK_SHELF_CONTENT.pageStatusPrefix} ${safePageIndex * 2 + 1}–${safePageIndex * 2 + 2} ${LIFE_BOOK_SHELF_CONTENT.pageStatusMiddle} ${totalBookPages}`
      : LIFE_BOOK_SHELF_CONTENT.emptyBookTitle;

  return {
    coverOpen,
    pageIndex: safePageIndex,
    memoryCount,
    hasMemories,
    memories,
    isFirst,
    isLast,
    baseLeftIndex,
    baseRightIndex,
    leafFrontIndex,
    leafBackIndex,
    leaf,
    leafStyle: buildShelfLeafStyle(leaf),
    soundOn,
    pageStatus,
    openBook,
    handleCoverClick,
    closeBook,
    goNext: () => startTurn("next"),
    goPrev: () => startTurn("prev"),
    toggleSound,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp: finishDrag,
    handlePointerCancel,
    handleSpreadClick,
  };
}
