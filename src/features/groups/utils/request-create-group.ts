import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { GroupCreatedData } from "../types";

export function requestCreateGroup(params: {
  familyId: string;
  input: { name: string; description?: string };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<GroupCreatedData>> {
  return sendJsonEnvelope<GroupCreatedData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/groups`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
