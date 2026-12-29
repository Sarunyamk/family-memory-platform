"use client";

import { useEffect, useState } from "react";
import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { claimOneShotStorage } from "@/lib/motion/one-shot-storage";
import { MEMBER_CELEBRATION_CONTENT } from "../constants/member-celebration-content";

const CONFETTI_PIECES = 8;
type CelebrationPhase = "pending" | "animated" | "static";

export type MemberBirthdayCelebrationProps = {
  familyId: string;
  memberId: string;
  nickname: string;
  mode: "exact_day" | "birth_month";
  dateKey: string;
};

/**
 * Profile birthday surprise per ADR-0130: exact day when a birth day exists,
 * otherwise eligible throughout the birth month. The first visit per member
 * per day plays balloons/confetti and Attee with the birthday cake; repeat
 * visits show the same greeting statically. Decorative only, non-blocking.
 */
export function MemberBirthdayCelebration({
  familyId,
  memberId,
  nickname,
  mode,
  dateKey,
}: MemberBirthdayCelebrationProps) {
  const [phase, setPhase] = useState<CelebrationPhase>("pending");

  useEffect(() => {
    const storageKey = `ourroots:birthday-celebration:${familyId}:${memberId}:${dateKey}`;
    const firstVisitToday = claimOneShotStorage(storageKey);
    const frame = window.requestAnimationFrame(() => {
      setPhase(firstVisitToday ? "animated" : "static");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [dateKey, familyId, memberId]);

  return (
    <aside
      aria-label={MEMBER_CELEBRATION_CONTENT.birthdayAriaLabel}
      className="our-birthday-celebration"
      data-member-birthday-celebration="true"
      data-birthday-mode={mode}
      data-birthday-animated={phase === "animated" ? "true" : "false"}
    >
      <div aria-hidden="true" className="our-birthday-decor">
        <span className="our-birthday-balloon our-birthday-balloon--one" />
        <span className="our-birthday-balloon our-birthday-balloon--two" />
        <span className="our-birthday-balloon our-birthday-balloon--three" />
        {Array.from({ length: CONFETTI_PIECES }, (_, index) => (
          <span
            key={index}
            className={`our-birthday-confetti our-birthday-confetti--${index + 1}`}
          />
        ))}
      </div>
      <div className="our-birthday-content">
        <AtteeMascot size="sm" state="birthday" className="our-birthday-mascot h-20 w-auto" />
        <div className="min-w-0 flex-1">
          <p className="our-birthday-eyebrow">{MEMBER_CELEBRATION_CONTENT.birthdayEyebrow}</p>
          <h2 className="our-birthday-title">
            {`${MEMBER_CELEBRATION_CONTENT.birthdayTitlePrefix} ${nickname}!`}
          </h2>
          <p className="our-birthday-message">
            {mode === "exact_day"
              ? MEMBER_CELEBRATION_CONTENT.birthdayExactDay
              : MEMBER_CELEBRATION_CONTENT.birthdayMonthWindow}
          </p>
          {phase === "static" ? (
            <p className="our-birthday-static-note">
              {MEMBER_CELEBRATION_CONTENT.birthdayStaticNote}
            </p>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
