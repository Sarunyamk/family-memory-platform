"use client";

import { useState } from "react";
import { AUTH_ROUTES } from "../constants/auth-routes";
import { formatApiErrorNotice } from "@/lib/api/format-api-error-notice";
import { requestSignOut } from "../utils/request-sign-out";

export function useSignOut() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut(): Promise<void> {
    if (pending) return;
    setPending(true);
    setError(null);
    const result = await requestSignOut();
    if (!result.ok) {
      setError(formatApiErrorNotice(result.error));
      setPending(false);
      return;
    }
    window.location.assign(AUTH_ROUTES.home);
  }

  return { pending, error, signOut };
}
