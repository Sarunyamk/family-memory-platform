export const SIGN_OUT_GOODBYE_DURATION_MS = 600;

export type SignOutGoodbyeRemainingInput = {
  startedAt: number;
  now: number;
  reduceMotion: boolean;
};

/**
 * Goodbye wave shown before sign-out completes is capped at 600ms total from
 * click. Reduced motion, non-finite timestamps, or a slow logout request skip
 * any remaining wave immediately. The caller also starts a timeout fallback so
 * navigation never waits on an animation event.
 */
export function getSignOutGoodbyeRemainingMs({
  startedAt,
  now,
  reduceMotion,
}: SignOutGoodbyeRemainingInput): number {
  if (reduceMotion) return 0;
  if (!Number.isFinite(startedAt) || !Number.isFinite(now)) return 0;
  const elapsed = Math.max(0, now - startedAt);
  return Math.max(0, SIGN_OUT_GOODBYE_DURATION_MS - elapsed);
}
