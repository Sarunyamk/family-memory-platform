"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { AUTH_ROUTES } from "../constants/auth-routes";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { requestSignOut } from "../utils/request-sign-out";
import {
  SIGN_OUT_GOODBYE_DURATION_MS,
  getSignOutGoodbyeRemainingMs,
} from "../utils/sign-out-goodbye";

export function useSignOut() {
  const reduceMotion = useReducedMotion();
  const [pending, setPending] = useState(false);
  const [goodbye, setGoodbye] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!goodbye) return;
    const timer = window.setTimeout(() => setGoodbye(false), SIGN_OUT_GOODBYE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [goodbye]);

  async function signOut(): Promise<void> {
    if (pending) return;
    setPending(true);
    setError(null);
    const startedAt = Date.now();
    const playGoodbye = !reduceMotion;
    if (playGoodbye) setGoodbye(true);
    const result = await requestSignOut();
    if (!result.ok) {
      setGoodbye(false);
      setError(formatApiErrorNotice(result.error));
      setPending(false);
      return;
    }
    const remainingMs = getSignOutGoodbyeRemainingMs({
      startedAt,
      now: Date.now(),
      reduceMotion: Boolean(reduceMotion),
    });
    if (remainingMs > 0) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, remainingMs);
      });
    }
    setGoodbye(false);
    window.location.assign(AUTH_ROUTES.home);
  }

  return { pending, goodbye, error, signOut };
}
