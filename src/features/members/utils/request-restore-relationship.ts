import type { RestoreRelationshipInput } from "@/domain/schemas/relationship";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { RelationshipRestoreData } from "../types";

/** Restores a soft-deleted relationship within 30 days; requires K2 idempotency. */
export function requestRestoreRelationship(params: {
  familyId: string;
  relationshipId: string;
  input: RestoreRelationshipInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<RelationshipRestoreData>> {
  return sendJsonEnvelope<RelationshipRestoreData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/relationships/${encodeURIComponent(params.relationshipId)}/restore`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
