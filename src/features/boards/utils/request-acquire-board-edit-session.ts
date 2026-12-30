import type { BoardEditSessionView } from "@/domain/schemas/board-edit-session";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";

export function requestAcquireBoardEditSession(params: {
  familyId: string;
  boardId: string;
  objectId: string;
  clientInstanceId: string;
  connectionId?: string;
}): ReturnType<typeof sendJsonEnvelope<BoardEditSessionView>> {
  return sendJsonEnvelope<BoardEditSessionView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects/${encodeURIComponent(params.objectId)}/edit-session`,
    method: "POST",
    body: {
      clientInstanceId: params.clientInstanceId,
      ...(params.connectionId ? { connectionId: params.connectionId } : {}),
    },
  });
}
