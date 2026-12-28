"use client";

import { useState, type MouseEvent } from "react";
import type { LifeBookShelfBook } from "../types";

export function useLifeBookShelf(books: readonly LifeBookShelfBook[]) {
  const [pulledMemberId, setPulledMemberId] = useState<string | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const selectedBook = books.find((book) => book.memberId === selectedMemberId) ?? null;

  function handleBookClick(memberId: string): void {
    const fineHover =
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fineHover && pulledMemberId !== memberId) {
      setPulledMemberId(memberId);
      return;
    }
    setSelectedMemberId(memberId);
  }

  function openBook(memberId: string): void {
    setPulledMemberId(memberId);
    setSelectedMemberId(memberId);
  }

  function clearPulled(): void {
    setPulledMemberId(null);
  }

  function handleShelfClick(event: MouseEvent<HTMLDivElement>): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest("button, a")) return;
    clearPulled();
  }

  function closeOverlay(): void {
    setSelectedMemberId(null);
  }

  return {
    pulledMemberId,
    selectedBook,
    handleBookClick,
    openBook,
    clearPulled,
    handleShelfClick,
    closeOverlay,
  };
}
