import type { RestoreMemberInput } from "@/domain/schemas/member";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemberRestoreData } from "../types";

/** Blind-restores a soft-deleted Member within 30 days; requires K2 key. */
export function requestRestoreMember(params: {
  familyId: string;
  memberId: string;
  input: RestoreMemberInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MemberRestoreData>> {
  return sendJsonEnvelope<MemberRestoreData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}/restore`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
