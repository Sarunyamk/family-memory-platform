import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { EditableFamilyRole } from "./resolve-primary-family-role";
import type { UpdateMemberRolesResult } from "../types";

export function requestUpdateMemberRoles(params: {
  familyId: string;
  userId: string;
  roles: readonly EditableFamilyRole[];
  expectedAuthorizationRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<UpdateMemberRolesResult>> {
  return sendJsonEnvelope<UpdateMemberRolesResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/memberships/${encodeURIComponent(params.userId)}`,
    method: "PATCH",
    body: {
      roles: params.roles,
      expectedAuthorizationRevision: params.expectedAuthorizationRevision,
    },
    idempotencyKey: params.idempotencyKey,
  });
}
