import { AUTH_API_PATHS } from "../constants/auth-api-paths";
import type { AuthRequestResult, ChangePasswordInput } from "../types";
import { postBetterAuthRequest } from "./post-better-auth-request";

export async function requestChangePassword(
  input: ChangePasswordInput,
): Promise<AuthRequestResult<null>> {
  const result = await postBetterAuthRequest(AUTH_API_PATHS.changePassword, {
    currentPassword: input.currentPassword,
    newPassword: input.newPassword,
    revokeOtherSessions: input.revokeOtherSessions,
  });
  return result.ok ? { ok: true, data: null } : result;
}
