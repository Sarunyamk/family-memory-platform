"use client";

import { useState } from "react";

/**
 * Runs a reset callback once when the identity string changes (for example
 * when the tree branch scope or tree revision changes). The update happens
 * during render so a persistent canvas never commits stale scope state.
 */
export function useTreeIdentityReset(params: { identity: string; reset: () => void }): void {
  const { identity, reset } = params;
  const [seenIdentity, setSeenIdentity] = useState(identity);
  if (seenIdentity !== identity) {
    setSeenIdentity(identity);
    reset();
  }
}
