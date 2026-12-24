import { INVITE_TOKEN_QUERY_PARAM } from "../constants/auth-routes";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,256}$/;
const INVITE_PATH_PATTERN = /^\/invite\/([A-Za-z0-9_-]{16,256})\/?$/;

/**
 * Accepts a raw token, a full/relative invite URL (`?token=...`), or an
 * `/invite/<token>` path. Returns null when no well-formed token is present.
 */
export function extractInvitationToken(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (TOKEN_PATTERN.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed, "http://local.invalid");
    const fromQuery = url.searchParams.get(INVITE_TOKEN_QUERY_PARAM);
    if (fromQuery && TOKEN_PATTERN.test(fromQuery)) return fromQuery;
    const pathMatch = INVITE_PATH_PATTERN.exec(url.pathname);
    if (pathMatch?.[1]) return pathMatch[1];
  } catch {
    return null;
  }

  return null;
}
