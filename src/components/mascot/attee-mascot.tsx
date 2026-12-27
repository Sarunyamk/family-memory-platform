"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useAmbientActive } from "@/components/motion/use-ambient-active";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { AtteeMascotAccessory } from "./attee-mascot-accessory";
import { AtteeMascotOccasionOverlay } from "./attee-mascot-occasion-overlay";
import {
  ATTEE_MASCOT_BEHAVIORS,
  ATTEE_MASCOT_LONG_IDLE_MS,
  type AtteeMascotState,
} from "./mascot-state";
import { useMascotLongIdle } from "./use-mascot-long-idle";
import { useMascotOccasion } from "./use-mascot-occasion";
import { useMascotPointerGaze } from "./use-mascot-pointer-gaze";

function isActivationKey(key: string): boolean {
  return key === "Enter" || key === " ";
}

const MASCOT_SIZE_CLASSES = {
  sm: "h-24 w-auto",
  md: "h-36 w-auto",
  lg: "h-48 w-auto",
} as const;

export type AtteeMascotSize = keyof typeof MASCOT_SIZE_CLASSES;

export type AtteeMascotProps = {
  size?: AtteeMascotSize;
  className?: string;
  label?: string;
  state?: AtteeMascotState;
  interactive?: boolean;
  /** Inactivity delay before an idle mascot drifts into longIdle (0 disables). */
  longIdleAfterMs?: number;
};

/**
 * Original mascot "อาตี๋" (attee) rendered from project-owned SVG paths with
 * a central behavior state machine, ambient breathing/blink, optional tap
 * reaction, and reduced-motion static fallback. Ambient loops pause offscreen
 * or when the tab is hidden via useAmbientActive.
 */
export function AtteeMascot({
  size = "md",
  className,
  label,
  state = "idle",
  interactive = false,
  longIdleAfterMs = ATTEE_MASCOT_LONG_IDLE_MS,
}: AtteeMascotProps) {
  const reduceMotion = useReducedMotion();
  const { ref, active } = useAmbientActive<HTMLDivElement>();
  const [reacting, setReacting] = useState(false);
  const longIdle = useMascotLongIdle({
    active,
    enabled: state === "idle",
    reacting,
    delayMs: longIdleAfterMs,
  });
  const effectiveState = reacting ? "welcome" : longIdle ? "longIdle" : state;
  const motionKey = effectiveState === "longIdle" ? "idle" : effectiveState;
  const pointerGazeEnabled = effectiveState === "idle" || effectiveState === "longIdle";
  const occasion = useMascotOccasion(active);
  useMascotPointerGaze({
    active,
    enabled: pointerGazeEnabled,
    reduceMotion: Boolean(reduceMotion),
    containerRef: ref,
  });
  const behavior = ATTEE_MASCOT_BEHAVIORS[effectiveState];
  const shouldAnimate = active && !reduceMotion;
  const ariaHidden = interactive ? undefined : label ? undefined : true;
  const interactionLabel = label ?? (interactive ? "แตะอาตี๋เพื่อทักทาย" : undefined);
  const handleActivate = (): void => {
    setReacting(true);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const activation = isActivationKey(event.key);
    const preventDefault = activation ? () => event.preventDefault() : () => undefined;
    const activate = activation ? handleActivate : () => undefined;
    preventDefault();
    activate();
  };

  useEffect(() => {
    const timer = reacting ? window.setTimeout(() => setReacting(false), 1100) : null;
    const cancel = timer !== null ? () => window.clearTimeout(timer) : () => undefined;
    return cancel;
  }, [reacting]);

  return (
    <motion.div
      key={motionKey}
      ref={ref}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? interactionLabel : undefined}
      aria-hidden={ariaHidden}
      data-mascot-state={effectiveState}
      data-mascot-active={active ? "true" : "false"}
      data-mascot-occasion={occasion ?? undefined}
      onClick={interactive ? handleActivate : undefined}
      onKeyDown={interactive ? handleKeyDown : undefined}
      className={joinClassNames(
        "select-none",
        interactive
          ? "pointer-events-auto cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
          : "pointer-events-none",
        MASCOT_SIZE_CLASSES[size],
        className,
      )}
      animate={shouldAnimate ? behavior.animate : undefined}
      transition={shouldAnimate ? behavior.transition : undefined}
    >
      <svg
        viewBox="0 0 300 420"
        role={!interactive && label ? "img" : undefined}
        aria-label={!interactive ? label : undefined}
        aria-hidden={interactive || !label ? true : undefined}
        className="h-full w-full overflow-visible"
      >
        <ellipse cx="150" cy="398" rx="78" ry="10" fill="var(--or-attee-ink)" opacity=".13" />
        <rect
          x="137"
          y="202"
          width="26"
          height="26"
          rx="10"
          fill="var(--or-attee-skin)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
        />
        <rect
          x="114"
          y="312"
          width="28"
          height="48"
          rx="12"
          fill="var(--or-attee-skin)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
        />
        <rect
          x="158"
          y="312"
          width="28"
          height="48"
          rx="12"
          fill="var(--or-attee-skin)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
        />
        <rect
          x="112"
          y="342"
          width="32"
          height="20"
          rx="6"
          fill="var(--or-attee-cream)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
        />
        <rect
          x="156"
          y="342"
          width="32"
          height="20"
          rx="6"
          fill="var(--or-attee-cream)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
        />
        <path
          d="M96 357c8-9 29-9 49-5l5 20H88c-4-8 1-12 8-15z"
          fill="var(--or-attee-cream)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
          stroke-linejoin="round"
        />
        <path
          d="M88 372h62v8c0 7-6 11-14 11h-34c-9 0-14-4-14-11z"
          fill="var(--or-attee-shoe)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
          stroke-linejoin="round"
        />
        <path
          d="M112 359c10 1 21 3 31 0"
          fill="none"
          stroke="var(--or-attee-cap)"
          stroke-width="5"
          stroke-linecap="round"
        />
        <path
          d="M150 372l5-20c20-4 41-4 49 5 7 3 12 7 8 15z"
          fill="var(--or-attee-cream)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
          stroke-linejoin="round"
        />
        <path
          d="M150 372h62v8c0 7-5 11-14 11h-34c-8 0-14-4-14-11z"
          fill="var(--or-attee-shoe)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
          stroke-linejoin="round"
        />
        <path
          d="M157 359c10 3 21 1 31 0"
          fill="none"
          stroke="var(--or-attee-cap)"
          stroke-width="5"
          stroke-linecap="round"
        />
        <path
          d="M120 354l2 6M128 353l2 7M136 353l2 6M160 353l2 6M168 352l2 7M176 353l2 6"
          stroke="var(--or-attee-ink)"
          stroke-width="3"
          stroke-linecap="round"
        />
        <path
          d="M106 262h88l13 31-6 33h-41l-10-34-10 34H99l-6-33z"
          fill="var(--or-attee-pants)"
          stroke="var(--or-attee-ink)"
          stroke-width="6"
          stroke-linejoin="round"
        />
        <path
          d="M150 292v33"
          fill="none"
          stroke="var(--or-attee-ink)"
          stroke-width="4"
          stroke-linecap="round"
          opacity=".55"
        />
        <path
          d="M106 280c9 6 18 8 25 7M194 280c-9 6-18 8-25 7"
          fill="none"
          stroke="var(--or-attee-pants-dark)"
          stroke-width="4"
          stroke-linecap="round"
        />
        <path
          d="M108 268c28-6 56-6 84 0"
          fill="none"
          stroke="var(--or-attee-pants-dark)"
          stroke-width="4"
          stroke-linecap="round"
          opacity=".7"
        />
        <path
          d="M112 218c12-10 64-10 76 0l9 68c-25 7-69 7-94 0z"
          fill="var(--or-attee-shirt)"
          stroke="var(--or-attee-ink)"
          stroke-width="6"
          stroke-linejoin="round"
        />
        <path
          d="M120 252c6 8 8 16 4 25M180 234c4 6 4 12 2 18"
          fill="none"
          stroke="var(--or-attee-shirt-dark)"
          stroke-width="4"
          stroke-linecap="round"
        />
        <path
          d="M128 212c10 15 34 15 44 0-8-4-15-6-22-6s-14 2-22 6z"
          fill="var(--or-attee-cream)"
          stroke="var(--or-attee-ink)"
          stroke-width="4.5"
          stroke-linejoin="round"
        />
        <path
          d="M166 246h24v22c-7 6-17 6-24 0z"
          fill="var(--or-attee-cream)"
          stroke="var(--or-attee-ink)"
          stroke-width="4"
          stroke-linejoin="round"
        />
        <circle
          cx="178"
          cy="258"
          r="6.5"
          fill="var(--or-attee-orange)"
          stroke="var(--or-attee-ink)"
          stroke-width="3"
        />
        <path
          d="M178 252c5-6 11-6 15-3-4 5-10 6-15 3z"
          fill="var(--or-attee-leaf)"
          stroke="var(--or-attee-ink)"
          stroke-width="2.6"
          stroke-linejoin="round"
        />
        <circle
          cx="76"
          cy="158"
          r="17"
          fill="var(--or-attee-skin)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
        />
        <circle
          cx="224"
          cy="158"
          r="17"
          fill="var(--or-attee-skin)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
        />
        <path
          d="M70 154c5 3 7 8 7 13M230 154c-5 3-7 8-7 13"
          fill="none"
          stroke="var(--or-attee-skin-shadow)"
          stroke-width="3.5"
          stroke-linecap="round"
        />
        <ellipse
          cx="150"
          cy="143"
          rx="76"
          ry="74"
          fill="var(--or-attee-skin)"
          stroke="var(--or-attee-ink)"
          stroke-width="6"
        />
        <path
          d="M80 122c14-19 39-28 70-28s56 9 70 28l-6 12c-11-13-24-8-36 3-12-16-30-19-43-1-16-17-32-12-45 3z"
          fill="var(--or-attee-hair)"
          stroke="var(--or-attee-ink)"
          stroke-width="5"
          stroke-linejoin="round"
        />
        <path
          d="M98 116c10-8 22-12 34-12M172 104c18 2 31 8 40 17"
          fill="none"
          stroke="var(--or-attee-hair-light)"
          stroke-width="4"
          stroke-linecap="round"
        />
        <path
          d="M76 105c2-55 39-81 74-81s72 26 74 81c-28-15-120-15-148 0z"
          fill="var(--or-attee-cap)"
          stroke="var(--or-attee-ink)"
          stroke-width="6"
          stroke-linejoin="round"
        />
        <path
          d="M150 25c-15 20-22 46-20 70M150 25c15 20 22 46 20 70"
          fill="none"
          stroke="var(--or-attee-cap-dark)"
          stroke-width="4"
          stroke-linecap="round"
          opacity=".8"
        />
        <circle
          cx="150"
          cy="26"
          r="7"
          fill="var(--or-attee-gold)"
          stroke="var(--or-attee-ink)"
          stroke-width="4"
        />
        <path
          d="M72 102c28-14 128-14 156 0 16 6 10 19-12 20-36-10-96-10-132 0-22-1-28-14-12-20z"
          fill="var(--or-attee-brim)"
          stroke="var(--or-attee-ink)"
          stroke-width="6"
          stroke-linejoin="round"
        />
        <path
          d="M82 108c30-10 106-10 136 0"
          fill="none"
          stroke="var(--or-attee-cap)"
          stroke-width="4"
          stroke-linecap="round"
          opacity=".75"
        />
        <circle
          cx="180"
          cy="66"
          r="12"
          fill="var(--or-attee-charm)"
          stroke="var(--or-attee-ink)"
          stroke-width="4"
        />
        <path
          d="M180 54c5-7 11-7 16-4-4 6-10 7-16 4z"
          fill="var(--or-attee-leaf)"
          stroke="var(--or-attee-ink)"
          stroke-width="3"
          stroke-linejoin="round"
        />
        <path
          d="M174 67c5-3 9-2 12 0M174 71c5 2 9 2 12 0"
          fill="none"
          stroke="var(--or-attee-shirt-dark)"
          stroke-width="2.6"
          stroke-linecap="round"
        />
        <path
          d="M101 130c10-7 23-7 33-2M166 128c10-5 23-5 33 2"
          fill="none"
          stroke="var(--or-attee-hair)"
          stroke-width="7"
          stroke-linecap="round"
        />
        <g className="attee-eye">
          <g className="attee-eye-gaze">
            <ellipse cx="118" cy="160" rx="13" ry="17" fill="var(--or-attee-ink)" />
            <circle cx="113" cy="153" r="5.5" fill="var(--or-surface)" />
            <circle cx="124" cy="167" r="2.6" fill="var(--or-surface)" />
          </g>
        </g>
        <g className="attee-eye">
          <g className="attee-eye-gaze">
            <ellipse cx="182" cy="160" rx="13" ry="17" fill="var(--or-attee-ink)" />
            <circle cx="177" cy="153" r="5.5" fill="var(--or-surface)" />
            <circle cx="188" cy="167" r="2.6" fill="var(--or-surface)" />
          </g>
        </g>
        <ellipse cx="102" cy="188" rx="13" ry="7" fill="var(--or-attee-blush)" opacity=".45" />
        <ellipse cx="198" cy="188" rx="13" ry="7" fill="var(--or-attee-blush)" opacity=".45" />
        <path
          d="M149 177c3 4 6 4 9 0"
          fill="none"
          stroke="var(--or-attee-mouth)"
          stroke-width="4"
          stroke-linecap="round"
        />
        <path
          d="M130 193c12 15 28 15 40 0"
          fill="none"
          stroke="var(--or-attee-ink)"
          stroke-width="5.5"
          stroke-linecap="round"
        />
        <circle
          cx="118"
          cy="160"
          r="31"
          fill="rgba(255,250,240,.16)"
          stroke="var(--or-attee-ink)"
          stroke-width="10"
        />
        <circle
          cx="118"
          cy="160"
          r="31"
          fill="none"
          stroke="var(--or-attee-glasses)"
          stroke-width="5.5"
        />
        <circle
          cx="182"
          cy="160"
          r="31"
          fill="rgba(255,250,240,.16)"
          stroke="var(--or-attee-ink)"
          stroke-width="10"
        />
        <circle
          cx="182"
          cy="160"
          r="31"
          fill="none"
          stroke="var(--or-attee-glasses)"
          stroke-width="5.5"
        />
        <path
          d="M149 157c3-5 6-5 9 0"
          fill="none"
          stroke="var(--or-attee-ink)"
          stroke-width="6"
          stroke-linecap="round"
        />
        <path
          d="M149 157c3-5 6-5 9 0"
          fill="none"
          stroke="var(--or-attee-glasses)"
          stroke-width="3"
          stroke-linecap="round"
        />
        <path
          d="M87 155l-11-5M213 155l11-5"
          stroke="var(--or-attee-ink)"
          stroke-width="6"
          stroke-linecap="round"
        />
        <path
          d="M87 155l-11-5M213 155l11-5"
          stroke="var(--or-attee-glasses)"
          stroke-width="3"
          stroke-linecap="round"
          opacity=".9"
        />
        {/* arms-down overlay from the design concept (original SVG) */}
        <g data-layer="attee-arms-down">
          <path
            d="M99 232c-11 18-17 40-13 65"
            fill="none"
            stroke="var(--or-attee-ink)"
            strokeWidth="24"
            strokeLinecap="round"
          />
          <path
            d="M99 232c-11 18-17 40-13 65"
            fill="none"
            stroke="var(--or-attee-skin)"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d="M201 232c11 18 17 40 13 65"
            fill="none"
            stroke="var(--or-attee-ink)"
            strokeWidth="24"
            strokeLinecap="round"
          />
          <path
            d="M201 232c11 18 17 40 13 65"
            fill="none"
            stroke="var(--or-attee-skin)"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <circle
            cx="86"
            cy="307"
            r="12"
            fill="var(--or-attee-skin)"
            stroke="var(--or-attee-ink)"
            strokeWidth="5"
          />
          <circle
            cx="214"
            cy="307"
            r="12"
            fill="var(--or-attee-skin)"
            stroke="var(--or-attee-ink)"
            strokeWidth="5"
          />
          <path
            d="M204 292c7 4 13 4 20 0"
            fill="none"
            stroke="var(--or-attee-bracelet)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle
            cx="214"
            cy="298"
            r="4.5"
            fill="var(--or-attee-bead)"
            stroke="var(--or-attee-ink)"
            strokeWidth="2.5"
          />
          <path
            d="M121 216c-13 0-27 6-39 17-6 6-3 16 6 21l17 8c6-13 12-29 19-39z"
            fill="var(--or-attee-shirt)"
            stroke="var(--or-attee-ink)"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <path
            d="M179 216c13 0 27 6 39 17 6 6 3 16-6 21l-17 8c-6-13-12-29-19-39z"
            fill="var(--or-attee-shirt)"
            stroke="var(--or-attee-ink)"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <path
            d="M92 249c6 3 10 6 12 8M208 249c-6 3-10 6-12 8"
            fill="none"
            stroke="var(--or-attee-shirt-dark)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
        <AtteeMascotOccasionOverlay occasion={occasion} />
        <AtteeMascotAccessory accessory={behavior.accessory} />
      </svg>
    </motion.div>
  );
}
