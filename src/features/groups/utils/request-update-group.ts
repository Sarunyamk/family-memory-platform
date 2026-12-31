import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { GroupUpdatedData } from "../types";

export function requestUpdateGroup(params: {
  familyId: string;
  groupId: string;
  input: {
    name: string;
    description: string | null;
    expectedGroupRevision: number;
  };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<GroupUpdatedData>> {
  return sendJsonEnvelope<GroupUpdatedData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/groups/${encodeURIComponent(params.groupId)}`,
    method: "PATCH",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
