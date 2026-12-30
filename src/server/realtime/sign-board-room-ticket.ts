import { createHmac, randomUUID } from "node:crypto";
import {
  BOARD_ROOM_TICKET_PREFIX,
  BOARD_ROOM_TICKET_TTL_SECONDS,
  BOARD_ROOM_TICKET_VERSION,
} from "@/domain/constants/board-realtime";
import {
  boardRoomTicketPayloadSchema,
  type BoardRoomTicketPayload,
} from "@/domain/schemas/board-realtime";

export type SignBoardRoomTicketParams = {
  secret: string;
  boardId: string;
  familyId: string;
  userId: string;
  sessionId: string;
  displayName: string;
  avatarUrl?: string | null;
  nowSeconds?: number;
  ttlSeconds?: number;
  jti?: string;
};

export type SignedBoardRoomTicket = {
  ticket: string;
  payload: BoardRoomTicketPayload;
};

/** Signs a short-lived room ticket; the ticket travels in the WS subprotocol, never the URL. */
export function signBoardRoomTicket(params: SignBoardRoomTicketParams): SignedBoardRoomTicket {
  const nowSeconds = params.nowSeconds ?? Math.floor(Date.now() / 1000);
  const payload = boardRoomTicketPayloadSchema.parse({
    v: BOARD_ROOM_TICKET_VERSION,
    jti: params.jti ?? randomUUID(),
    boardId: params.boardId,
    familyId: params.familyId,
    userId: params.userId,
    sessionId: params.sessionId,
    displayName: params.displayName,
    avatarUrl: params.avatarUrl ?? null,
    iat: nowSeconds,
    exp: nowSeconds + (params.ttlSeconds ?? BOARD_ROOM_TICKET_TTL_SECONDS),
  });
  const payloadPart = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signingInput = `${BOARD_ROOM_TICKET_PREFIX}.${payloadPart}`;
  const signature = createHmac("sha256", params.secret).update(signingInput).digest("base64url");
  return { ticket: `${signingInput}.${signature}`, payload };
}
