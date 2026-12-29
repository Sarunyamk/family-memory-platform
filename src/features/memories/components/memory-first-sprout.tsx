"use client";

import { useEffect, useState } from "react";
import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { claimOneShotStorage } from "@/lib/motion/one-shot-storage";
import { MEMORY_MOMENT_CONTENT } from "../constants/memory-moment-content";

export type MemoryFirstSproutProps = {
  familyId: string;
  memoryId: string;
  isFirstPublished: boolean;
};

/**
 * First-memory Easter egg: when the family's first published memory is shown,
 * a sprout grows once (one-time per family/memory) with Attee's memoryFound
 * celebration. Reduced motion keeps the sprout static.
 */
export function MemoryFirstSprout({
  familyId,
  memoryId,
  isFirstPublished,
}: MemoryFirstSproutProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const storageKey = `ourroots:first-memory-sprout:${familyId}:${memoryId}`;
    const shouldShow = isFirstPublished ? claimOneShotStorage(storageKey) : false;
    const frame = shouldShow ? window.requestAnimationFrame(() => setVisible(true)) : null;
    return () => {
      const cancel = frame !== null ? () => window.cancelAnimationFrame(frame) : () => undefined;
      cancel();
    };
  }, [familyId, memoryId, isFirstPublished]);

  return visible ? (
    <aside
      role="status"
      aria-live="polite"
      className="our-first-memory-sprout"
      data-first-memory-sprout="true"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        className="our-first-memory-sprout__art"
        fill="none"
      >
        <path className="our-first-memory-sprout__soil" d="M18 58 H46" />
        <path className="our-first-memory-sprout__stem" d="M32 58 V30" />
        <path
          className="our-first-memory-sprout__leaf our-first-memory-sprout__leaf--left"
          d="M32 38 C20 38 12 30 10 20 C21 20 30 27 32 38 Z"
        />
        <path
          className="our-first-memory-sprout__leaf our-first-memory-sprout__leaf--right"
          d="M32 34 C44 34 52 26 54 16 C43 16 34 23 32 34 Z"
        />
      </svg>
      <div className="min-w-0 flex-1">
        <p className="our-first-memory-sprout__badge">{MEMORY_MOMENT_CONTENT.firstSproutBadge}</p>
        <h2 className="our-first-memory-sprout__title">{MEMORY_MOMENT_CONTENT.firstSproutTitle}</h2>
        <p className="our-first-memory-sprout__description">
          {MEMORY_MOMENT_CONTENT.firstSproutDescription}
        </p>
      </div>
      <AtteeMascot
        size="sm"
        state="memoryFound"
        className="our-first-memory-sprout__mascot h-20 w-auto"
      />
    </aside>
  ) : null;
}
