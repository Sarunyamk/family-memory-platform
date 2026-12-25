import type { SetCustodianInput } from "@/domain/schemas/member";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemberCustodianSetData } from "../types";

/** Sets the pre-owner custodian via the Super Admin only API (K1). */
export function requestSetMemberCustodian(params: {
  familyId: string;
  memberId: string;
  input: SetCustodianInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MemberCustodianSetData>> {
  return sendJsonEnvelope<MemberCustodianSetData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}/custodian`,
    method: "PUT",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
