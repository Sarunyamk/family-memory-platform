import { z } from "zod";
import {
  BOARD_ROOM_EVENT_TYPES,
  BOARD_ROOM_TICKET_VERSION,
} from "@/domain/constants/board-realtime";
import type { BoardListView } from "@/domain/schemas/board";
import type { BoardObjectReactionStateView, BoardObjectView } from "@/domain/schemas/board-object";

const uuidSchema = z.string().uuid();

export const boardRoomTicketPayloadSchema = z
  .object({
    v: z.literal(BOARD_ROOM_TICKET_VERSION),
    jti: uuidSchema,
    boardId: uuidSchema,
    familyId: uuidSchema,
    userId: uuidSchema,
    sessionId: uuidSchema,
    iat: z.number().int().nonnegative(),
    exp: z.number().int().positive(),
  })
  .strict();

export type BoardRoomTicketPayload = z.infer<typeof boardRoomTicketPayloadSchema>;

export const boardRoomCursorSchema = z
  .object({
    epoch: uuidSchema,
    sequence: z.number().int().nonnegative(),
  })
  .strict();

export type BoardRoomCursor = z.infer<typeof boardRoomCursorSchema>;

export const boardRoomEventTypeSchema = z.enum(BOARD_ROOM_EVENT_TYPES);

export const boardRoomEventEnvelopeSchema = z
  .object({
    boardId: uuidSchema,
    sequence: z.number().int().positive(),
    boardRevision: z.number().int().nonnegative(),
    eventType: boardRoomEventTypeSchema,
    emittedAt: z.string().min(1),
    payload: z.record(z.string(), z.unknown()),
  })
  .strict();

export type BoardRoomEventEnvelope = z.infer<typeof boardRoomEventEnvelopeSchema>;

export const boardRoomReadyMessageSchema = z
  .object({
    type: z.literal("ready"),
    boardId: uuidSchema,
    actorId: uuidSchema,
    cid: uuidSchema,
    cursor: z.string().min(1),
    epoch: uuidSchema,
    sequence: z.number().int().nonnegative(),
    replayed: z.array(boardRoomEventEnvelopeSchema),
  })
  .strict();

export const boardRoomEventMessageSchema = z
  .object({
    type: z.literal("event"),
    event: boardRoomEventEnvelopeSchema,
  })
  .strict();

export const boardRoomPongMessageSchema = z.object({ type: z.literal("pong") }).strict();

export const boardRoomErrorMessageSchema = z
  .object({
    type: z.literal("error"),
    code: z.string().min(1),
    message: z.string().min(1),
  })
  .strict();

export const boardRoomServerMessageSchema = z.discriminatedUnion("type", [
  boardRoomReadyMessageSchema,
  boardRoomEventMessageSchema,
  boardRoomPongMessageSchema,
  boardRoomErrorMessageSchema,
]);

export type BoardRoomServerMessage = z.infer<typeof boardRoomServerMessageSchema>;

export const boardRoomCursorDataSchema = z
  .object({
    boardId: uuidSchema,
    epoch: uuidSchema,
    sequence: z.number().int().nonnegative(),
    cursor: z.string().min(1),
  })
  .strict();

export type BoardRoomCursorData = z.infer<typeof boardRoomCursorDataSchema>;

export const boardRealtimeTokenViewSchema = z
  .object({
    ticket: z.string().min(1),
    expiresAt: z.string().min(1),
    protocol: z.string().min(1),
    wsUrl: z.string().min(1),
  })
  .strict();

export type BoardRealtimeTokenView = z.infer<typeof boardRealtimeTokenViewSchema>;

/**
 * Snapshot view for IT-014A/B. `activeEditSummary` lists non-expired active
 * object edit sessions; drafts/previews/presence history are never included.
 */
export type BoardActiveEditSummaryView = {
  objectId: string;
  editSessionId: string;
  actorUserId: string;
  actorDisplayName: string;
  expiresAt: string;
};

export type BoardStateView = {
  stateCursor: string;
  snapshotVersion: string;
  board: BoardListView;
  objects: BoardObjectView[];
  reactions: BoardObjectReactionStateView[];
  activeEditSummary: BoardActiveEditSummaryView[];
};
