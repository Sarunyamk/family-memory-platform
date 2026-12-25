import type { RemoveProfileHelperInput } from "@/domain/schemas/member";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemberHelperRemoveData } from "../types";

/** Removes a profile helper via the helper-manager guarded API (K1). */
export function requestRemoveMemberHelper(params: {
  familyId: string;
  memberId: string;
  userId: string;
  input: RemoveProfileHelperInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MemberHelperRemoveData>> {
  return sendJsonEnvelope<MemberHelperRemoveData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}/helpers/${encodeURIComponent(params.userId)}`,
    method: "DELETE",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
