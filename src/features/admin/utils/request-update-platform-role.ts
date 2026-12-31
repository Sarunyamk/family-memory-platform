import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { UpdatePlatformRoleResult } from "../types";

export function requestUpdatePlatformRole(params: {
  userId: string;
  role: "platform_super_admin" | null;
  expectedRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<UpdatePlatformRoleResult>> {
  return sendJsonEnvelope<UpdatePlatformRoleResult>({
    url: `/api/admin/users/${encodeURIComponent(params.userId)}/platform-role`,
    method: "PATCH",
    body: { role: params.role, expectedRevision: params.expectedRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
