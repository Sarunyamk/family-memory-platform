import type { AddProfileHelperInput } from "@/domain/schemas/member";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemberHelperAddData } from "../types";

/** Adds/reactivates a profile helper via the helper-manager guarded API (K1). */
export function requestAddMemberHelper(params: {
  familyId: string;
  memberId: string;
  input: AddProfileHelperInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MemberHelperAddData>> {
  return sendJsonEnvelope<MemberHelperAddData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}/helpers`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
