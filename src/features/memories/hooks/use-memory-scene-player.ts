"use client";

import { useState } from "react";

export function useMemoryScenePlayer(sceneCount: number) {
  const [index, setIndex] = useState(0);
  const safeIndex = sceneCount > 0 ? Math.min(index, sceneCount - 1) : 0;
  const isFirst = safeIndex <= 0;
  const isLast = sceneCount <= 1 || safeIndex >= sceneCount - 1;

  function goTo(nextIndex: number): void {
    if (nextIndex < 0 || nextIndex >= sceneCount) return;
    setIndex(nextIndex);
  }

  return {
    currentIndex: safeIndex,
    isFirst,
    isLast,
    goPrevious: () => goTo(safeIndex - 1),
    goNext: () => goTo(safeIndex + 1),
  };
}
