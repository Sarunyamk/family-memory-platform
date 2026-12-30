import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { BoardView } from "../types";

export function requestUpdateBoardSheetLayout(params: {
  familyId: string;
  boardId: string;
  input: {
    x: number;
    y: number;
    width: number;
    height: number;
    expectedSpaceRevision: number;
  };
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<BoardView>> {
  return sendJsonEnvelope<BoardView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/sheet-layout`,
    method: "PUT",
    body: params.input,
    idempotencyKey: params.idempotencyKey,
  });
}
