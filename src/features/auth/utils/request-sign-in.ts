import { AUTH_API_PATHS } from "../constants/auth-api-paths";
import type { AuthRequestResult, SignInInput } from "../types";
import { postBetterAuthRequest } from "./post-better-auth-request";

export async function requestSignIn(input: SignInInput): Promise<AuthRequestResult<null>> {
  const result = await postBetterAuthRequest(AUTH_API_PATHS.signInUsername, {
    username: input.username,
    password: input.password,
    rememberMe: input.rememberMe,
  });
  return result.ok ? { ok: true, data: null } : result;
}
