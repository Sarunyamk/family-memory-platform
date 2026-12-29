"use client";

import { useEffect, useRef, useState } from "react";
import { TREE_LIVING } from "../constants/tree-living";
import type { TreeLivingLeafBurst } from "../types";
import { buildTreeLeafBurst } from "../utils/build-tree-leaf-burst";

const MAX_ACTIVE_BURSTS = 3;

/**
 * Spawns short-lived falling leaf bursts when the tree canvas is tapped.
 * Reduced motion never spawns leaves; timers are cleared on unmount.
 */
export function useTreeLeafFall(reduceMotion: boolean) {
  const [bursts, setBursts] = useState<TreeLivingLeafBurst[]>([]);
  const sequenceRef = useRef(0);
  const timersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);

  function triggerLeafFall(x: number, y: number): void {
    if (reduceMotion) return;
    sequenceRef.current += 1;
    const id = `leaf-burst-${sequenceRef.current}`;
    const burst = buildTreeLeafBurst({ id, x, y });
    setBursts((current) => [...current.slice(-(MAX_ACTIVE_BURSTS - 1)), burst]);
    const timer = window.setTimeout(() => {
      setBursts((current) => current.filter((entry) => entry.id !== id));
      timersRef.current.delete(id);
    }, TREE_LIVING.leafFallDurationMs + 420);
    timersRef.current.set(id, timer);
  }

  return { bursts, triggerLeafFall };
}
