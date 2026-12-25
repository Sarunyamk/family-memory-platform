import type { SetGenerationModeInput } from "@/domain/schemas/member";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemberGenerationData } from "../types";

/** Sets computed/override generation via the graph-manage guarded API (K1). */
export function requestSetMemberGeneration(params: {
  familyId: string;
  memberId: string;
  input: SetGenerationModeInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MemberGenerationData>> {
  return sendJsonEnvelope<MemberGenerationData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/members/${encodeURIComponent(params.memberId)}/generation`,
    method: "PATCH",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
