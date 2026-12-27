"use client";

import type { ReactNode } from "react";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { useCardToBookFlight } from "../hooks/use-card-to-book-flight";

/**
 * Shared-element wrapper for the profile overview header card: FLIPs from the
 * source Family Tree card once after click, then returns to normal layout.
 */
export function MemberProfileSharedCard({
  familyId,
  memberId,
  children,
}: {
  familyId: string;
  memberId: string;
  children: ReactNode;
}) {
  const { ref, flying, phase, style, onTransitionEnd } = useCardToBookFlight({
    familyId,
    memberId,
  });
  return (
    <div
      ref={ref}
      data-card-to-book-target={memberId}
      data-card-to-book={flying ? "flying" : undefined}
      data-card-to-book-phase={phase}
      className={joinClassNames("h-full", phase === "settling" && "our-card-to-book-flight")}
      style={style}
      onTransitionEnd={onTransitionEnd}
    >
      {children}
    </div>
  );
}
