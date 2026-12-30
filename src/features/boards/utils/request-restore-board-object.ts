import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { BoardObjectView } from "../types";

export function requestRestoreBoardObject(params: {
  familyId: string;
  boardId: string;
  objectId: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<BoardObjectView>> {
  return sendJsonEnvelope<BoardObjectView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects/restore`,
    method: "POST",
    body: { objectId: params.objectId },
    idempotencyKey: params.idempotencyKey,
  });
}
