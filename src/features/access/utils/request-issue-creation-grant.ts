import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { IssuedCreationGrantResult } from "../types";

export function requestIssueCreationGrant(params: {
  familyId: string;
  username: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<IssuedCreationGrantResult>> {
  return sendJsonEnvelope<IssuedCreationGrantResult>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/creation-grants`,
    method: "POST",
    body: { username: params.username },
    idempotencyKey: params.idempotencyKey,
  });
}
