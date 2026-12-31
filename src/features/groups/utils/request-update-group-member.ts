import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { GroupMembershipMutationData, GroupRoleValue } from "../types";

export function requestUpdateGroupMember(params: {
  familyId: string;
  groupId: string;
  userId: string;
  input: { roles: GroupRoleValue[]; expectedGroupRevision: number };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<GroupMembershipMutationData>> {
  return sendJsonEnvelope<GroupMembershipMutationData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/groups/${encodeURIComponent(params.groupId)}/memberships/${encodeURIComponent(params.userId)}`,
    method: "PATCH",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
