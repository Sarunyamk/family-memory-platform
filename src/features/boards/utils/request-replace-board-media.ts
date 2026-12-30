import type { BoardObjectView } from "../types";
import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";

export function requestReplaceBoardMedia(params: {
  familyId: string;
  boardId: string;
  objectId: string;
  mediaId: string;
  expectedObjectRevision: number;
  editSessionId: string;
  clientInstanceId: string;
  idempotencyKey: string;
}): ReturnType<typeof sendJsonEnvelope<BoardObjectView>> {
  return sendJsonEnvelope<BoardObjectView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects/${encodeURIComponent(params.objectId)}/replace-media`,
    method: "POST",
    body: {
      mediaId: params.mediaId,
      expectedObjectRevision: params.expectedObjectRevision,
      editSessionId: params.editSessionId,
      clientInstanceId: params.clientInstanceId,
    },
    idempotencyKey: params.idempotencyKey,
  });
}
