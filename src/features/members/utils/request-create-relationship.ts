import type { CreateRelationshipInput } from "@/domain/schemas/relationship";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { RelationshipMutationData } from "../types";

/** Creates a Family relationship through the graph-manage guarded API (K1). */
export function requestCreateRelationship(params: {
  familyId: string;
  input: CreateRelationshipInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<RelationshipMutationData>> {
  return sendJsonEnvelope<RelationshipMutationData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/relationships`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
