import { postJsonEnvelope } from "@/lib/api/post-json-envelope";
import { AUTH_API_PATHS } from "../constants/auth-api-paths";
import type { AuthRequestResult, RecoveryCodeRedeemData, RecoveryCodeRedeemInput } from "../types";

export async function requestRecoveryCodeRedeem(
  input: RecoveryCodeRedeemInput,
): Promise<AuthRequestResult<RecoveryCodeRedeemData>> {
  const envelope = await postJsonEnvelope<RecoveryCodeRedeemData>(
    AUTH_API_PATHS.recoveryCodeRedeem,
    {
      username: input.username,
      code: input.code,
      newPassphrase: input.newPassphrase,
    },
  );
  return envelope.ok ? { ok: true, data: envelope.data } : { ok: false, error: envelope.error };
}
