import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { BoardObjectView } from "../types";

export function requestSetBoardObjectLayer(params: {
  familyId: string;
  boardId: string;
  objectId: string;
  position: "front" | "back";
  expectedObjectRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<BoardObjectView>> {
  return sendJsonEnvelope<BoardObjectView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects/${encodeURIComponent(params.objectId)}/layer`,
    method: "PUT",
    body: {
      position: params.position,
      expectedObjectRevision: params.expectedObjectRevision,
    },
    idempotencyKey: params.idempotencyKey,
  });
}
