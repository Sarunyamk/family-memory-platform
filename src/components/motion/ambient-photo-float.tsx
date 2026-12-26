"use client";

import type { ReactNode } from "react";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { useAmbientActive } from "./use-ambient-active";

const VARIANT_CLASSES = [
  "",
  "ambient-photo-float--1",
  "ambient-photo-float--2",
  "ambient-photo-float--3",
] as const;

export type AmbientPhotoFloatProps = {
  children: ReactNode;
  className?: string;
  variant?: number;
};

/**
 * Gentle floating frame for read-only photo surfaces. Ambient motion pauses
 * when offscreen or the tab is hidden (useAmbientActive) and CSS disables the
 * loop under prefers-reduced-motion.
 */
export function AmbientPhotoFloat({ children, className, variant = 0 }: AmbientPhotoFloatProps) {
  const { ref, active } = useAmbientActive<HTMLDivElement>();
  const variantClass = VARIANT_CLASSES[((variant % 4) + 4) % 4];

  return (
    <div
      ref={ref}
      data-ambient-paused={active ? "false" : "true"}
      className={joinClassNames("ambient-photo-float", variantClass, className)}
    >
      {children}
    </div>
  );
}
