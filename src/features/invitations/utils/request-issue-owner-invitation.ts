import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { IssuedInvitationData } from "../types";

export function requestIssueOwnerInvitation(params: {
  familyId: string;
  username: string;
  memberId?: string;
  roles: readonly ("family_editor" | "family_viewer")[];
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<IssuedInvitationData>> {
  return sendJsonEnvelope<IssuedInvitationData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/invitations`,
    method: "POST",
    body: {
      username: params.username,
      ...(params.memberId ? { memberId: params.memberId } : {}),
      roles: params.roles,
    },
    idempotencyKey: params.idempotencyKey,
  });
}
