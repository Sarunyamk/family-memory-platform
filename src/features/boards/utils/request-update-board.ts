import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { BoardTheme, BoardView } from "../types";

export function requestUpdateBoard(params: {
  familyId: string;
  boardId: string;
  input: {
    name: string;
    description: string | null;
    theme: BoardTheme;
    expectedBoardRevision: number;
  };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<BoardView>> {
  return sendJsonEnvelope<BoardView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}`,
    method: "PATCH",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
