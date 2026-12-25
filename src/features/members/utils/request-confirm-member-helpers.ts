import type { ConfirmProfileHelpersInput } from "@/domain/schemas/member";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemberHelpersConfirmData } from "../types";

/** Confirms which helpers stay active (owner/Super Admin after owner binding, K1). */
export function requestConfirmMemberHelpers(params: {
  familyId: string;
  memberId: string;
  input: ConfirmProfileHelpersInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MemberHelpersConfirmData>> {
  return sendJsonEnvelope<MemberHelpersConfirmData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}/helpers/confirm`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
