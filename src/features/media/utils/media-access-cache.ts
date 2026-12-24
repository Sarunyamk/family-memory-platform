import type { MediaAccessVariant } from "../types";
import { requestMediaAccessUrl } from "./request-media-access-url";

type CachedAccess = {
  url: string;
  expiresAtMs: number;
};

const REFRESH_MARGIN_MS = 10_000;
const accessCache = new Map<string, Promise<CachedAccess | null>>();

function cacheKey(familyId: string, mediaId: string, variant: MediaAccessVariant): string {
  return `${familyId}:${mediaId}:${variant}`;
}

/**
 * Fetches signed URLs on demand, deduplicating concurrent requests per device
 * and reusing only until shortly before expiry. Failures are never cached, so
 * the next render/retry performs a fresh rights check.
 */
export async function loadMediaAccessUrl(params: {
  familyId: string;
  mediaId: string;
  variant: MediaAccessVariant;
}): Promise<string | null> {
  const key = cacheKey(params.familyId, params.mediaId, params.variant);
  const now = Date.now();
  const cached = accessCache.get(key);
  if (cached) {
    const entry = await cached;
    if (entry && entry.expiresAtMs - REFRESH_MARGIN_MS > now) return entry.url;
    accessCache.delete(key);
  }

  const pending = requestMediaAccessUrl(params)
    .then((envelope): CachedAccess | null => {
      if (!envelope.ok) return null;
      const parsedExpiry = Date.parse(envelope.data.expiresAt);
      const expiresAtMs = Number.isFinite(parsedExpiry) ? parsedExpiry : Date.now() + 45_000;
      return { url: envelope.data.url, expiresAtMs };
    })
    .catch((): CachedAccess | null => null);

  accessCache.set(key, pending);
  const entry = await pending;
  if (!entry) {
    accessCache.delete(key);
    return null;
  }
  return entry.url;
}

export function clearMediaAccessCacheForTests(): void {
  accessCache.clear();
}
