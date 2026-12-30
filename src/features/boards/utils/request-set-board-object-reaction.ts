import { sendJsonEnvelope } from "@/lib/api/send-json-envelope";
import type { BoardObjectReactionStateView, BoardReactionValue } from "../types";

export function requestSetBoardObjectReaction(params: {
  familyId: string;
  boardId: string;
  objectId: string;
  reaction: BoardReactionValue;
}): ReturnType<typeof sendJsonEnvelope<BoardObjectReactionStateView>> {
  return sendJsonEnvelope<BoardObjectReactionStateView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects/${encodeURIComponent(params.objectId)}/reaction`,
    method: "PUT",
    body: { reaction: params.reaction },
  });
}

export function requestClearBoardObjectReaction(params: {
  familyId: string;
  boardId: string;
  objectId: string;
}): ReturnType<typeof sendJsonEnvelope<BoardObjectReactionStateView>> {
  return sendJsonEnvelope<BoardObjectReactionStateView>({
    url: `/api/families/${encodeURIComponent(params.familyId)}/boards/${encodeURIComponent(params.boardId)}/objects/${encodeURIComponent(params.objectId)}/reaction`,
    method: "DELETE",
  });
}
