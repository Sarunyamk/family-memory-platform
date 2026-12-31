import { postJsonEnvelope } from "@/lib/api/post-json-envelope";
import { AUTH_API_PATHS } from "../constants/auth-api-paths";
import type { AuthRequestResult, RecoveryRedeemData, RecoveryRedeemInput } from "../types";

export async function requestRecoveryRedeem(
  input: RecoveryRedeemInput,
): Promise<AuthRequestResult<RecoveryRedeemData>> {
  const envelope = await postJsonEnvelope<RecoveryRedeemData>(AUTH_API_PATHS.recoveryRedeem, {
    token: input.token,
    code: input.code,
    newPassphrase: input.newPassphrase,
  });
  return envelope.ok ? { ok: true, data: envelope.data } : { ok: false, error: envelope.error };
}
