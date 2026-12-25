import type { SetSiblingOrderInput } from "@/domain/schemas/relationship";
import type { ApiEnvelope } from "@/lib/api/api-envelope";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { MemberSiblingOrderSaveData } from "../types";

/** Saves an exact sibling/label order permutation for one parent set (K1). */
export function requestSetSiblingOrder(params: {
  familyId: string;
  parentSetKey: string;
  input: SetSiblingOrderInput;
  idempotencyKey: string;
}): Promise<ApiEnvelope<MemberSiblingOrderSaveData>> {
  return sendJsonEnvelope<MemberSiblingOrderSaveData>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/sibling-orders/${encodeURIComponent(params.parentSetKey)}`,
    method: "PUT",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
