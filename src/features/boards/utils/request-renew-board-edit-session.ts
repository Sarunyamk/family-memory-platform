import type { BoardEditSessionRenewView } from "@/domain/schemas/board-edit-session";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";

export function requestRenewBoardEditSession(params: {
  familyId: string;
  boardId: string;
  objectId: string;
  editSessionId: string;
  clientInstanceId: string;
  connectionId?: string;
}): ReturnType<typeof sendJsonEnvelope<BoardEditSessionRenewView>> {
  return sendJsonEnvelope<BoardEditSessionRenewView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects/${encodeURIComponent(params.objectId)}/edit-session`,
    method: "PATCH",
    body: {
      editSessionId: params.editSessionId,
      clientInstanceId: params.clientInstanceId,
      ...(params.connectionId ? { connectionId: params.connectionId } : {}),
    },
  });
}
