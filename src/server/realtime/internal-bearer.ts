import { createHash, timingSafeEqual } from "node:crypto";

/** Constant-time comparison of an Authorization header against the internal bearer secret. */
export function internalBearerMatches(authorization: string, expectedSecret: string): boolean {
  if (!authorization.startsWith("Bearer ") || !expectedSecret) return false;
  const left = createHash("sha256").update(authorization, "utf8").digest();
  const right = createHash("sha256").update(`Bearer ${expectedSecret}`, "utf8").digest();
  return timingSafeEqual(left, right);
}
