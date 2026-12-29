"use client";

import { useEffect, useState } from "react";
import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { WELCOME_BACK_CONTENT } from "../constants/welcome-back-content";
import { WELCOME_BACK_STORAGE_KEY, shouldShowWelcomeBack } from "../utils/welcome-back-visit";

export type FamilyWelcomeBackProps = {
  displayName: string;
};

/**
 * Returning-visit greeting on the family home: shown once when the viewer
 * comes back on a later local calendar day. Attee waves via the existing
 * `welcome` mascot state; reduced motion keeps the greeting static.
 */
export function FamilyWelcomeBack({ displayName }: FamilyWelcomeBackProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const now = Date.now();
    let shouldShow = false;
    try {
      const raw = window.localStorage.getItem(WELCOME_BACK_STORAGE_KEY);
      const previous = raw === null ? null : Number(raw);
      shouldShow = shouldShowWelcomeBack(
        previous !== null && Number.isFinite(previous) ? previous : null,
        now,
      );
      window.localStorage.setItem(WELCOME_BACK_STORAGE_KEY, String(now));
    } catch {
      // Storage can be unavailable; skip the one-time return greeting.
    }
    const frame = shouldShow ? window.requestAnimationFrame(() => setVisible(true)) : null;
    return () => {
      const cancel = frame !== null ? () => window.cancelAnimationFrame(frame) : () => undefined;
      cancel();
    };
  }, []);

  return visible ? (
    <aside
      aria-label={WELCOME_BACK_CONTENT.ariaLabel}
      className="our-welcome-back"
      data-welcome-back="true"
    >
      <AtteeMascot size="sm" state="welcome" className="our-welcome-back-mascot h-20 w-auto" />
      <div className="min-w-0 flex-1">
        <p className="our-welcome-back-title">{`${WELCOME_BACK_CONTENT.titlePrefix} ${displayName}`}</p>
        <p className="our-welcome-back-description">{WELCOME_BACK_CONTENT.description}</p>
      </div>
      <button
        type="button"
        aria-label={WELCOME_BACK_CONTENT.dismissLabel}
        className="our-welcome-back-dismiss"
        onClick={() => setVisible(false)}
      >
        <span aria-hidden="true">×</span>
      </button>
    </aside>
  ) : null;
}
