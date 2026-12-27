"use client";

import { motion, useReducedMotion } from "motion/react";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { MOTION_MOODS } from "@/lib/constants/ui/motion";
import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeViewMode } from "../types";

export type TreeViewSwitchProps = {
  value: TreeViewMode;
  onChange: (value: TreeViewMode) => void;
};

function CardsIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
      <rect
        x="4"
        y="4"
        width="16"
        height="16"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M8 9h8M8 13h5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
      <circle cx="7" cy="8" r="2.2" fill="none" stroke="currentColor" strokeWidth="2" />
      <path
        d="M12 8h7M12 16h7M5 16h3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="6" cy="16" r="1.4" fill="currentColor" />
    </svg>
  );
}

/** Segmented card/list switch with a morphing active pill. */
export function TreeViewSwitch({ value, onChange }: TreeViewSwitchProps) {
  const reduceMotion = useReducedMotion();
  const pillTransition = reduceMotion
    ? { duration: 0 }
    : { duration: MOTION_MOODS.calm.seconds, ease: MOTION_MOODS.calm.ease };
  return (
    <div
      role="group"
      aria-label={TREE_CONTENT.viewGroupLabel}
      className="relative inline-flex shrink-0 items-center self-start rounded-2xl bg-primary-soft/75 p-1"
    >
      {(["tree", "list"] as const).map((mode) => {
        const active = value === mode;
        return (
          <button
            key={mode}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(mode)}
            className={joinClassNames(
              "relative inline-flex min-h-12 items-center gap-1.5 rounded-xl px-4 text-label font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:active:scale-x-[1.03] motion-safe:active:scale-y-[0.95]",
              active ? "text-primary" : "text-ink-2 hover:text-foreground",
            )}
          >
            {active ? (
              <motion.span
                layoutId="tree-view-thumb"
                aria-hidden="true"
                className="absolute inset-0 rounded-xl border border-border bg-surface shadow-soft"
                transition={pillTransition}
              />
            ) : null}
            <span className="relative z-10 flex items-center gap-1.5">
              {mode === "tree" ? <CardsIcon /> : <ListIcon />}
              {mode === "tree" ? TREE_CONTENT.viewTreeLabel : TREE_CONTENT.viewListLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
