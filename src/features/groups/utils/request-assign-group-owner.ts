import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { GroupOwnerMutationData } from "../types";

export function requestAssignGroupOwner(params: {
  familyId: string;
  groupId: string;
  input: { userId: string; expectedGroupRevision: number };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<GroupOwnerMutationData>> {
  return sendJsonEnvelope<GroupOwnerMutationData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/groups/${encodeURIComponent(params.groupId)}/group-owner`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
