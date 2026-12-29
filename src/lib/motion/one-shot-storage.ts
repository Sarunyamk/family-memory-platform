/**
 * Claims a once-per-key client storage flag. Returns true when the key was not
 * previously claimed (so the caller may play its one-shot moment) and marks it
 * claimed immediately; returns true when storage is unavailable so the moment
 * still renders statically for the current visit.
 */
export function claimOneShotStorage(key: string): boolean {
  try {
    const seen = window.localStorage.getItem(key) === "1";
    if (!seen) window.localStorage.setItem(key, "1");
    return !seen;
  } catch {
    return true;
  }
}
