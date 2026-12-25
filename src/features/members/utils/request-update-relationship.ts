import type { UpdateRelationshipInput } from "@/domain/schemas/relationship";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { RelationshipMutationData } from "../types";

/** Updates subtype, role label, or partner years with expected tree revision (K1). */
export function requestUpdateRelationship(params: {
  familyId: string;
  relationshipId: string;
  input: UpdateRelationshipInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<RelationshipMutationData>> {
  return sendJsonEnvelope<RelationshipMutationData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/relationships/${encodeURIComponent(params.relationshipId)}`,
    method: "PATCH",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
