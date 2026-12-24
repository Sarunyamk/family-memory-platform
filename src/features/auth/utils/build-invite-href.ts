import { AUTH_ROUTES, INVITE_TOKEN_QUERY_PARAM } from "../constants/auth-routes";

export function buildInviteHref(token: string): string {
  return `${AUTH_ROUTES.invite}?${INVITE_TOKEN_QUERY_PARAM}=${encodeURIComponent(token)}`;
}
