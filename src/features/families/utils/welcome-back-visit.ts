export const WELCOME_BACK_STORAGE_KEY = "ourroots:last-visit-at";

/**
 * Welcome back appears when a returning viewer opens the family home on a
 * later local calendar day than their previous recorded visit. First visits
 * and same-day reloads stay quiet.
 */
export function shouldShowWelcomeBack(previousVisitAt: number | null, now: number): boolean {
  if (previousVisitAt === null || !Number.isFinite(previousVisitAt) || previousVisitAt <= 0) {
    return false;
  }
  if (!Number.isFinite(now) || now <= previousVisitAt) return false;
  const previous = new Date(previousVisitAt);
  const current = new Date(now);
  return (
    previous.getFullYear() !== current.getFullYear() ||
    previous.getMonth() !== current.getMonth() ||
    previous.getDate() !== current.getDate()
  );
}
