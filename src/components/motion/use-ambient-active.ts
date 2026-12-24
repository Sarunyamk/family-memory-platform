"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

export type AmbientActiveState<T extends HTMLElement> = {
  ref: RefObject<T | null>;
  active: boolean;
};

/**
 * Tracks viewport visibility + tab visibility so continuous ambient motion can
 * pause when the element is offscreen or the page is hidden.
 */
export function useAmbientActive<T extends HTMLElement>(): AmbientActiveState<T> {
  const ref = useRef<T | null>(null);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let inView = true;
    const update = (): void => {
      setActive(inView && document.visibilityState === "visible");
    };
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              inView = entries[0]?.isIntersecting ?? true;
              update();
            },
            { threshold: 0.05 },
          )
        : null;
    observer?.observe(node);
    document.addEventListener("visibilitychange", update);
    const timer = window.setTimeout(update, 0);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.clearTimeout(timer);
    };
  }, []);

  return { ref, active };
}
