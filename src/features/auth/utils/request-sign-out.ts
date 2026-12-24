import { AUTH_API_PATHS } from "../constants/auth-api-paths";
import type { AuthRequestResult } from "../types";
import { postBetterAuthRequest } from "./post-better-auth-request";

export async function requestSignOut(): Promise<AuthRequestResult<null>> {
  const result = await postBetterAuthRequest(AUTH_API_PATHS.signOut, {});
  return result.ok ? { ok: true, data: null } : result;
}
