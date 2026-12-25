import type { DeleteMemberInput } from "@/domain/schemas/member";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemberDeleteData } from "../types";

/** Soft-deletes a Member with explicit confirm + expected tree revision (K2). */
export function requestDeleteMember(params: {
  familyId: string;
  memberId: string;
  input: DeleteMemberInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MemberDeleteData>> {
  return sendJsonEnvelope<MemberDeleteData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}`,
    method: "DELETE",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
