import type { CreateMemberInput } from "@/domain/schemas/member";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemberProfileApiView } from "../types";

export type CreatedMemberData = MemberProfileApiView & { treeRevision: number };

/** Creates a Member through the graph-manage guarded API with K1 idempotency. */
export function requestCreateMember(params: {
  familyId: string;
  input: CreateMemberInput;
}): Promise<ApiEnvelope<CreatedMemberData>> {
  return sendJsonEnvelope<CreatedMemberData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/members`,
    method: "POST",
    body: params.input,
    idempotencyKey: crypto.randomUUID(),
  });
}
