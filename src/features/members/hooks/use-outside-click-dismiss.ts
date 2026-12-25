"use client";

import { useEffect, type RefObject } from "react";

/** Calls onDismiss when a pointer down happens outside the container while open. */
export function useOutsideClickDismiss(
  open: boolean,
  containerRef: RefObject<HTMLElement | null>,
  onDismiss: () => void,
): void {
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent): void => {
      if (!containerRef.current?.contains(event.target as Node)) onDismiss();
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open, containerRef, onDismiss]);
}
