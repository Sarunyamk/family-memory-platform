import { postJsonEnvelope } from "@/lib/api/post-json-envelope";
import { AUTH_API_PATHS } from "../constants/auth-api-paths";
import type { AuthRequestResult, InvitationInspectionData } from "../types";

export async function requestInvitationInspect(input: {
  token: string;
  activationCode: string;
}): Promise<AuthRequestResult<InvitationInspectionData>> {
  const envelope = await postJsonEnvelope<InvitationInspectionData>(
    AUTH_API_PATHS.invitationInspect,
    input,
  );
  return envelope.ok ? { ok: true, data: envelope.data } : { ok: false, error: envelope.error };
}
