import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { IssuedInvitationData } from "../types";

export function requestReissueAdminInvitation(params: {
  invitationId: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<IssuedInvitationData>> {
  return sendJsonEnvelope<IssuedInvitationData>({
    url: `/api/admin/invitations/${encodeURIComponent(params.invitationId)}/reissue`,
    method: "POST",
    idempotencyKey: params.idempotencyKey,
  });
}
