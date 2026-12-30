import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { BoardObjectTransform, BoardObjectView } from "../types";

export function requestCreateBoardImageObject(params: {
  familyId: string;
  boardId: string;
  mediaId: string;
  transform: BoardObjectTransform;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<BoardObjectView>> {
  return sendJsonEnvelope<BoardObjectView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects`,
    method: "POST",
    body: {
      type: "image",
      transform: params.transform,
      payload: { mediaId: params.mediaId },
    },
    idempotencyKey: params.idempotencyKey,
  });
}
