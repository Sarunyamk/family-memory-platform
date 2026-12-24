import type { ReactNode } from "react";
import { BADGE_BASE_CLASSES, BADGE_TONE_CLASSES, type BadgeTone } from "@/lib/constants/ui/badge";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type { BadgeTone };

export type BadgeProps = {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
};

/** Static status/label chip; interactive filters must still provide a 48px target. */
export function Badge({ tone = "neutral", className, children }: BadgeProps) {
  return (
    <span className={joinClassNames(BADGE_BASE_CLASSES, BADGE_TONE_CLASSES[tone], className)}>
      {children}
    </span>
  );
}
