import type { UpdateBoardObjectInput } from "@/domain/schemas/board-object";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { BoardObjectView } from "../types";

export function requestUpdateBoardObject(params: {
  familyId: string;
  boardId: string;
  objectId: string;
  input: UpdateBoardObjectInput;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<BoardObjectView>> {
  return sendJsonEnvelope<BoardObjectView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects/${encodeURIComponent(params.objectId)}`,
    method: "PATCH",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
