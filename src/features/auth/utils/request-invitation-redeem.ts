import { postJsonEnvelope } from "@/lib/api/post-json-envelope";
import { AUTH_API_PATHS } from "../constants/auth-api-paths";
import type { AuthRequestResult, InvitationRedemptionData } from "../types";

export type RedeemInvitationRequest = {
  token: string;
  activationCode: string;
  accept: boolean;
  newPassphrase?: string;
};

export async function requestInvitationRedeem(
  input: RedeemInvitationRequest,
): Promise<AuthRequestResult<InvitationRedemptionData>> {
  const body = {
    token: input.token,
    activationCode: input.activationCode,
    accept: input.accept,
    ...(input.newPassphrase === undefined ? {} : { newPassphrase: input.newPassphrase }),
  };
  const envelope = await postJsonEnvelope<InvitationRedemptionData>(
    AUTH_API_PATHS.invitationRedeem,
    body,
  );
  return envelope.ok ? { ok: true, data: envelope.data } : { ok: false, error: envelope.error };
}
