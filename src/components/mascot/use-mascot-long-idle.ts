"use client";

import { useEffect, useState } from "react";
import { ATTEE_MASCOT_LONG_IDLE_MS } from "./mascot-state";

export type UseMascotLongIdleParams = {
  active: boolean;
  enabled: boolean;
  reacting: boolean;
  delayMs?: number;
};

/**
 * Drifts an idle mascot into the sleepy longIdle state after inactivity.
 * Pauses offscreen/hidden (`active`), resets on pointer/keyboard/touch/scroll
 * activity, and lets callers disable it with delayMs <= 0.
 */
export function useMascotLongIdle({
  active,
  enabled,
  reacting,
  delayMs = ATTEE_MASCOT_LONG_IDLE_MS,
}: UseMascotLongIdleParams): boolean {
  const [longIdle, setLongIdle] = useState(false);

  useEffect(() => {
    if (!enabled || reacting || !active || delayMs <= 0) {
      const resetTimer = window.setTimeout(() => setLongIdle(false), 0);
      return () => window.clearTimeout(resetTimer);
    }
    let timer = window.setTimeout(() => setLongIdle(true), delayMs);
    const reset = (): void => {
      window.clearTimeout(timer);
      setLongIdle(false);
      timer = window.setTimeout(() => setLongIdle(true), delayMs);
    };
    document.addEventListener("pointerdown", reset, { passive: true });
    document.addEventListener("keydown", reset);
    document.addEventListener("touchstart", reset, { passive: true });
    document.addEventListener("scroll", reset, { passive: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", reset);
      document.removeEventListener("keydown", reset);
      document.removeEventListener("touchstart", reset);
      document.removeEventListener("scroll", reset);
    };
  }, [active, delayMs, enabled, reacting]);

  return longIdle;
}
