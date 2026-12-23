/**
 * Reads the left-most forwarded client IP. Used only for rate-limit buckets,
 * never as a substitute for user identity or authorization.
 */
export function getRequestIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}
