"use client";

import { useEffect, useState } from "react";
import { resolveMascotOccasion, type MascotOccasion } from "./mascot-occasion";

const OCCASION_REFRESH_MS = 60_000;

/**
 * Resolves the optional local-time mascot occasion after mount so SSR and
 * hydration stay identical (no server-timezone mismatch). Refreshes once a
 * minute while active/visible and recomputes when the tab becomes active again.
 */
export function useMascotOccasion(active: boolean): MascotOccasion | null {
  const [occasion, setOccasion] = useState<MascotOccasion | null>(null);

  useEffect(() => {
    if (!active) return;
    const update = (): void => setOccasion(resolveMascotOccasion(new Date()));
    update();
    const timer = window.setInterval(update, OCCASION_REFRESH_MS);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [active]);

  return occasion;
}
