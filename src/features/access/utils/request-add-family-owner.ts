import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { UpdateMemberRolesResult } from "../types";

export function requestAddFamilyOwner(params: {
  familyId: string;
  userId: string;
  expectedAuthorizationRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<UpdateMemberRolesResult>> {
  return sendJsonEnvelope<UpdateMemberRolesResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/owners/${encodeURIComponent(params.userId)}`,
    method: "POST",
    body: { expectedAuthorizationRevision: params.expectedAuthorizationRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
