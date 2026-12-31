import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { CreatePendingUserResult } from "../types";

export function requestCreatePendingUser(params: {
  username: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<CreatePendingUserResult>> {
  return sendJsonEnvelope<CreatePendingUserResult>({
    url: "/api/admin/users",
    method: "POST",
    body: { username: params.username },
    idempotencyKey: params.idempotencyKey,
  });
}
