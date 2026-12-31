import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { GroupMembershipMutationData, GroupRoleValue } from "../types";

export function requestAddGroupMember(params: {
  familyId: string;
  groupId: string;
  input: { userId: string; roles: GroupRoleValue[] };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<GroupMembershipMutationData>> {
  return sendJsonEnvelope<GroupMembershipMutationData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/groups/${encodeURIComponent(params.groupId)}/memberships`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
