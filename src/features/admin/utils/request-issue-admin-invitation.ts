import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { IssuedInvitationData } from "../types";

export function requestIssueAdminInvitation(params: {
  userId: string;
  familyId: string;
  memberId?: string;
  roles: readonly ("family_editor" | "family_viewer")[];
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<IssuedInvitationData>> {
  return sendJsonEnvelope<IssuedInvitationData>({
    url: `/api/admin/users/${encodeURIComponent(params.userId)}/invitations`,
    method: "POST",
    body: {
      familyId: params.familyId,
      ...(params.memberId ? { memberId: params.memberId } : {}),
      roles: params.roles,
    },
    idempotencyKey: params.idempotencyKey,
  });
}
