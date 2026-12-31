"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "a[href]",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

export type UnsavedChangesGuardParams = {
  active: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  cancelRef: RefObject<HTMLButtonElement | null>;
};

export type UnsavedChangesGuard = {
  pendingPath: string | null;
  stay: () => void;
  leave: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
};

function isPlainLeftClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function resolveInternalNavigation(anchor: HTMLAnchorElement): string | null {
  if (anchor.hasAttribute("download")) return null;
  const anchorTarget = anchor.getAttribute("target");
  if (anchorTarget && anchorTarget !== "_self") return null;
  if (anchor.closest('[data-unsaved-ignore="true"]')) return null;
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#")) return null;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) {
    return null;
  }
  if (url.href === window.location.href) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Warns before leaving a dirty Member form: native beforeunload for reload or
 * tab close, and a custom keyboard-accessible alertdialog for internal link
 * clicks (including app-shell navigation). Programmatic post-save navigation
 * is not intercepted.
 */
export function useUnsavedChangesGuard(params: UnsavedChangesGuardParams): UnsavedChangesGuard {
  const { active, containerRef, cancelRef } = params;
  const router = useRouter();
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const returnFocusRef = useRef<Element | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!active) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = "";
    };
    const handleDocumentClick = (event: MouseEvent): void => {
      if (event.defaultPrevented || !isPlainLeftClick(event)) return;
      const target = event.target;
      const anchor = target instanceof Element ? target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const nextPath = resolveInternalNavigation(anchor);
      if (!nextPath) return;
      event.preventDefault();
      event.stopPropagation();
      returnFocusRef.current = anchor;
      setPendingPath(nextPath);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [active]);

  useEffect(() => {
    if (pendingPath) {
      wasOpenRef.current = true;
      cancelRef.current?.focus();
      return;
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const previous = returnFocusRef.current;
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    }
  }, [cancelRef, pendingPath]);

  useEffect(() => {
    if (active || pendingPath === null) return;
    const timer = window.setTimeout(() => setPendingPath(null), 0);
    return () => window.clearTimeout(timer);
  }, [active, pendingPath]);

  function stay(): void {
    setPendingPath(null);
  }

  function leave(): void {
    if (!pendingPath) return;
    const target = pendingPath;
    setPendingPath(null);
    router.push(target);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setPendingPath(null);
      return;
    }
    if (event.key !== "Tab") return;
    const root = containerRef.current;
    if (!root) return;
    const focusable = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return { pendingPath: active ? pendingPath : null, stay, leave, onKeyDown };
}
