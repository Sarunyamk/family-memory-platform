"use client";

import type { PointerEvent } from "react";
import { useMotionValue, useReducedMotion, useSpring } from "motion/react";
import {
  MOTION_ENTRANCE_MAX_INDEX,
  MOTION_SPRINGS,
  MOTION_STAGGER_SECONDS,
} from "@/lib/constants/ui/motion";

const TILT_MAX_DEGREES = 8;
const ENTRANCE_Y = 22;
const ENTRANCE_SCALE = 0.92;
const ENTRANCE_OPACITY_DURATION = 0.22;
const SELECTED_SCALE = 1.04;
const HOVER_SCALE = 1.035;
const HOVER_SELECTED_SCALE = 1.06;
const HOVER_LIFT_Y = -5;

/**
 * Card-level motion: spring entrance with a short stagger, pointer tilt on
 * fine pointers, hover lift, and selected-scale spring. Every motion is
 * disabled when the user prefers reduced motion.
 */
export function useTreeCardMotion(params: { entranceIndex: number; selected: boolean }) {
  const reduceMotion = useReducedMotion();
  const rotateXTarget = useMotionValue(0);
  const rotateYTarget = useMotionValue(0);
  const rotateX = useSpring(rotateXTarget, MOTION_SPRINGS.cardTilt);
  const rotateY = useSpring(rotateYTarget, MOTION_SPRINGS.cardTilt);
  const reduce = Boolean(reduceMotion);
  const delay = reduce
    ? 0
    : Math.min(params.entranceIndex, MOTION_ENTRANCE_MAX_INDEX) * MOTION_STAGGER_SECONDS;

  function handlePointerMove(event: PointerEvent<HTMLElement>): void {
    if (reduce || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normalizedX = (event.clientX - rect.left) / rect.width - 0.5;
    const normalizedY = (event.clientY - rect.top) / rect.height - 0.5;
    rotateXTarget.set(-normalizedY * TILT_MAX_DEGREES);
    rotateYTarget.set(normalizedX * TILT_MAX_DEGREES);
  }

  function handlePointerLeave(): void {
    rotateXTarget.set(0);
    rotateYTarget.set(0);
  }

  return {
    reduceMotion: reduce,
    outerInitial: reduce ? false : { opacity: 0, y: ENTRANCE_Y, scale: ENTRANCE_SCALE },
    outerAnimate: { opacity: 1, y: 0, scale: 1 },
    outerTransition: reduce
      ? { duration: 0 }
      : {
          type: "spring" as const,
          stiffness: MOTION_SPRINGS.card.stiffness,
          damping: MOTION_SPRINGS.card.damping,
          mass: MOTION_SPRINGS.card.mass,
          delay,
          opacity: { duration: ENTRANCE_OPACITY_DURATION, delay },
        },
    innerAnimate: { scale: reduce ? 1 : params.selected ? SELECTED_SCALE : 1 },
    innerWhileHover: reduce
      ? undefined
      : {
          y: HOVER_LIFT_Y,
          scale: params.selected ? HOVER_SELECTED_SCALE : HOVER_SCALE,
        },
    innerTransition: reduce
      ? { duration: 0 }
      : {
          type: "spring" as const,
          stiffness: MOTION_SPRINGS.card.stiffness,
          damping: MOTION_SPRINGS.card.damping,
          mass: MOTION_SPRINGS.card.mass,
        },
    tiltStyle: reduce
      ? undefined
      : {
          rotateX,
          rotateY,
          transformPerspective: 900,
        },
    onPointerMove: reduce ? undefined : handlePointerMove,
    onPointerLeave: reduce ? undefined : handlePointerLeave,
  };
}
