"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
  type TransitionEvent,
} from "react";
import {
  buildCardToBookStartStyle,
  consumeTreeCardToBookIntent,
  CARD_TO_BOOK_DURATION_MS,
} from "../utils/card-to-book-intent";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type FlightState = {
  phase: "initial" | "settling";
  style: CSSProperties;
};

/**
 * Shared-element FLIP from the Family Tree card into the profile overview
 * card. A stored source rect is consumed once on mount; reduced motion,
 * expired/absent rects, deep links, and refresh all stay static.
 */
export function useCardToBookFlight(params: { familyId: string; memberId: string }): {
  ref: RefObject<HTMLDivElement | null>;
  flying: boolean;
  phase: "initial" | "settling" | undefined;
  style: CSSProperties | undefined;
  onTransitionEnd: (event: TransitionEvent<HTMLDivElement>) => void;
} {
  const { familyId, memberId } = params;
  const ref = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState<FlightState | null>(null);

  useIsomorphicLayoutEffect(() => {
    const intent = consumeTreeCardToBookIntent({ familyId, memberId });
    if (!intent) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const element = ref.current;
    if (!element) return;
    const target = element.getBoundingClientRect();
    const style = buildCardToBookStartStyle({
      sourceRect: intent.sourceRect,
      targetRect: {
        left: target.left,
        top: target.top,
        width: target.width,
        height: target.height,
      },
    });
    if (!style) return;
    setFlight({ phase: "initial", style });
  }, [familyId, memberId]);

  useEffect(() => {
    if (flight?.phase !== "initial") return;
    let innerFrame = 0;
    const outerFrame = window.requestAnimationFrame(() => {
      innerFrame = window.requestAnimationFrame(() => {
        setFlight({
          phase: "settling",
          style: { transform: "translate(0px, 0px) scale(1, 1)", opacity: 1 },
        });
      });
    });
    return () => {
      window.cancelAnimationFrame(outerFrame);
      window.cancelAnimationFrame(innerFrame);
    };
  }, [flight?.phase]);

  useEffect(() => {
    if (flight?.phase !== "settling") return;
    const timer = window.setTimeout(() => setFlight(null), CARD_TO_BOOK_DURATION_MS + 80);
    return () => window.clearTimeout(timer);
  }, [flight?.phase]);

  function onTransitionEnd(event: TransitionEvent<HTMLDivElement>): void {
    setFlight((current) =>
      current && event.target === event.currentTarget && event.propertyName === "transform"
        ? null
        : current,
    );
  }

  return {
    ref,
    flying: flight !== null,
    phase: flight?.phase,
    style: flight?.style,
    onTransitionEnd,
  };
}
