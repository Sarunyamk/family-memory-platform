import type { UpdateMemberProfileInput } from "@/domain/schemas/member";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemberProfileApiView } from "../types";

/** Updates editable profile fields with expectedProfileRevision conflict checks. */
export function requestUpdateMemberProfile(params: {
  familyId: string;
  memberId: string;
  input: UpdateMemberProfileInput;
}): Promise<ApiEnvelope<MemberProfileApiView>> {
  return sendJsonEnvelope<MemberProfileApiView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}`,
    method: "PATCH",
    body: params.input,
    idempotencyKey: crypto.randomUUID(),
  });
}
