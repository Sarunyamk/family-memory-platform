import type { CreateBoardObjectInput } from "@/domain/schemas/board-object";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { BoardObjectView } from "../types";

export function requestCreateBoardObject(params: {
  familyId: string;
  boardId: string;
  input: CreateBoardObjectInput;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<BoardObjectView>> {
  return sendJsonEnvelope<BoardObjectView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects`,
    method: "POST",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
