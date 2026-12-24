import { AUTH_NEXT_QUERY_PARAM, AUTH_ROUTES } from "../constants/auth-routes";
import { resolveSafeNextPath } from "./resolve-safe-next-path";

export function buildLoginHref(nextPath: string): string {
  const query = encodeURIComponent(resolveSafeNextPath(nextPath));
  return `${AUTH_ROUTES.login}?${AUTH_NEXT_QUERY_PARAM}=${query}`;
}
