"use client";

import { useState } from "react";
import {
  resolveMemorySceneDirection,
  type MemorySceneTransitionDirection,
} from "../utils/resolve-memory-scene-direction";

type PlayerState = {
  index: number;
  direction: MemorySceneTransitionDirection;
};

export function useMemoryScenePlayer(sceneCount: number) {
  const [state, setState] = useState<PlayerState>({ index: 0, direction: "initial" });
  const safeIndex = sceneCount > 0 ? Math.min(state.index, sceneCount - 1) : 0;
  const isFirst = safeIndex <= 0;
  const isLast = sceneCount <= 1 || safeIndex >= sceneCount - 1;

  function goTo(nextIndex: number): void {
    if (nextIndex < 0 || nextIndex >= sceneCount) return;
    setState((current) => {
      const currentSafe = sceneCount > 0 ? Math.min(current.index, sceneCount - 1) : 0;
      return {
        index: nextIndex,
        direction: resolveMemorySceneDirection(currentSafe, nextIndex),
      };
    });
  }

  return {
    currentIndex: safeIndex,
    direction: state.direction,
    isFirst,
    isLast,
    goPrevious: () => goTo(safeIndex - 1),
    goNext: () => goTo(safeIndex + 1),
  };
}
