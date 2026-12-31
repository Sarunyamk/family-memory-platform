import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { GroupTreeRootMutationData } from "../types";

export function requestSetGroupTreeRoot(params: {
  familyId: string;
  groupId: string;
  input: { memberIds: string[]; expectedTreeRevision: number };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<GroupTreeRootMutationData>> {
  return sendJsonEnvelope<GroupTreeRootMutationData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/groups/${encodeURIComponent(params.groupId)}/tree/root`,
    method: "PUT",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
