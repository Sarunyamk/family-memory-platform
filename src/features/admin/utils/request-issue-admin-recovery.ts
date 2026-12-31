import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { IssuedRecoveryData } from "../types";

export function requestIssueAdminRecovery(params: {
  userId: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<IssuedRecoveryData>> {
  return sendJsonEnvelope<IssuedRecoveryData>({
    url: `/api/admin/users/${encodeURIComponent(params.userId)}/recovery`,
    method: "POST",
    idempotencyKey: params.idempotencyKey,
  });
}
