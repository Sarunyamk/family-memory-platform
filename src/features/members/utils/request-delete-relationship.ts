import type { DeleteRelationshipInput } from "@/domain/schemas/relationship";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { RelationshipDeleteData } from "../types";

/** Soft-deletes a Family relationship with expected tree revision (K1). */
export function requestDeleteRelationship(params: {
  familyId: string;
  relationshipId: string;
  input: DeleteRelationshipInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<RelationshipDeleteData>> {
  return sendJsonEnvelope<RelationshipDeleteData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/relationships/${encodeURIComponent(params.relationshipId)}`,
    method: "DELETE",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
