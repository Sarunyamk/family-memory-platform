import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { BoardView } from "../types";

export function requestBoardLifecycleAction(params: {
  familyId: string;
  boardId: string;
  action: "archive" | "unarchive";
  expectedBoardRevision: number;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<BoardView>> {
  return sendJsonEnvelope<BoardView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/${params.action}`,
    method: "POST",
    body: { expectedBoardRevision: params.expectedBoardRevision },
    idempotencyKey: params.idempotencyKey,
  });
}
