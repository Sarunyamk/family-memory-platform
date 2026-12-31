import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { IssuedInvitationData } from "../types";

export function requestReissueFamilyInvitation(params: {
  familyId: string;
  invitationId: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<IssuedInvitationData>> {
  return sendJsonEnvelope<IssuedInvitationData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/invitations/${encodeURIComponent(params.invitationId)}/reissue`,
    method: "POST",
    idempotencyKey: params.idempotencyKey,
  });
}
