import { BOARD_ROOM_PROTOCOL } from "@/domain/constants/board-realtime";
import type { BoardRealtimeTokenView } from "@/domain/schemas/board-realtime";
import { requireBoardRoomConfig } from "./board-room-config";
import { signBoardRoomTicket } from "./sign-board-room-ticket";

export type IssueBoardRealtimeTokenParams = {
  familyId: string;
  boardId: string;
  userId: string;
  sessionId: string;
  displayName: string;
  avatarUrl?: string | null;
};

/** Issues a short-lived signed room ticket plus the Worker WebSocket URL. */
export function issueBoardRealtimeToken(
  params: IssueBoardRealtimeTokenParams,
): BoardRealtimeTokenView {
  const config = requireBoardRoomConfig();
  const { ticket, payload } = signBoardRoomTicket({
    secret: config.ticketSecret,
    boardId: params.boardId,
    familyId: params.familyId,
    userId: params.userId,
    sessionId: params.sessionId,
    displayName: params.displayName,
    avatarUrl: params.avatarUrl ?? null,
  });
  const wsBase = config.workerUrl.replace(/^https:/, "wss:").replace(/^http:/, "ws:");
  const wsUrl = `${wsBase}/ws?familyId=${encodeURIComponent(params.familyId)}&boardId=${encodeURIComponent(params.boardId)}`;
  return {
    ticket,
    expiresAt: new Date(payload.exp * 1000).toISOString(),
    protocol: BOARD_ROOM_PROTOCOL,
    wsUrl,
  };
}
