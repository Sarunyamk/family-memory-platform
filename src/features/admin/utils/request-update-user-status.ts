import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { UpdateUserStatusResult } from "../types";

export function requestUpdateUserStatus(params: {
  userId: string;
  status: "active" | "inactive";
  expectedRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<UpdateUserStatusResult>> {
  return sendJsonEnvelope<UpdateUserStatusResult>({
    url: `/api/admin/users/${encodeURIComponent(params.userId)}/status`,
    method: "POST",
    body: { status: params.status, expectedRevision: params.expectedRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
