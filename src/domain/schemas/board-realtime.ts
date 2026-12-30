import { z } from "zod";
import {
  BOARD_ROOM_EVENT_TYPES,
  BOARD_ROOM_TICKET_VERSION,
} from "@/domain/constants/board-realtime";
import type { BoardListView } from "@/domain/schemas/board";
import type { BoardObjectReactionStateView, BoardObjectView } from "@/domain/schemas/board-object";

const uuidSchema = z.string().uuid();

const AVATAR_HTTP_PATTERN = /^https?:\/\/[^\s"')]+$/;
const AVATAR_DATA_PNG_PATTERN = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;

export const boardRoomAvatarUrlSchema = z
  .string()
  .max(1024)
  .refine((value) => AVATAR_HTTP_PATTERN.test(value) || AVATAR_DATA_PNG_PATTERN.test(value), {
    message: "Invalid avatar URL",
  });

export type BoardRoomAvatarUrl = z.infer<typeof boardRoomAvatarUrlSchema>;

export const boardRoomTicketPayloadSchema = z
  .object({
    v: z.literal(BOARD_ROOM_TICKET_VERSION),
    jti: uuidSchema,
    boardId: uuidSchema,
    familyId: uuidSchema,
    userId: uuidSchema,
    sessionId: uuidSchema,
    displayName: z.string().trim().min(1).max(120),
    avatarUrl: boardRoomAvatarUrlSchema.nullable(),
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

export const boardRoomPresenceCursorSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
  })
  .strict();

export type BoardRoomPresenceCursor = z.infer<typeof boardRoomPresenceCursorSchema>;

export const boardRoomPresenceViewSchema = z
  .object({
    actorUserId: uuidSchema,
    actorDisplayName: z.string().trim().min(1).max(120),
    actorAvatarUrl: boardRoomAvatarUrlSchema.nullable(),
    cid: uuidSchema,
    selectionObjectId: uuidSchema.nullable(),
    cursor: boardRoomPresenceCursorSchema.nullable(),
    updatedAt: z.string().min(1),
  })
  .strict();

export const boardRoomPresenceMessageSchema = z
  .object({
    type: z.literal("presence"),
    presence: boardRoomPresenceViewSchema,
  })
  .strict();

export const boardRoomPresenceSnapshotMessageSchema = z
  .object({
    type: z.literal("presence_snapshot"),
    presences: z.array(boardRoomPresenceViewSchema).max(200),
  })
  .strict();

export const boardRoomPresenceLeftMessageSchema = z
  .object({
    type: z.literal("presence_left"),
    cid: uuidSchema,
  })
  .strict();

export const boardRoomServerMessageSchema = z.discriminatedUnion("type", [
  boardRoomReadyMessageSchema,
  boardRoomEventMessageSchema,
  boardRoomPongMessageSchema,
  boardRoomErrorMessageSchema,
  boardRoomPresenceMessageSchema,
  boardRoomPresenceSnapshotMessageSchema,
  boardRoomPresenceLeftMessageSchema,
]);

export type BoardRoomServerMessage = z.infer<typeof boardRoomServerMessageSchema>;
export type BoardRoomPresenceView = z.infer<typeof boardRoomPresenceViewSchema>;

export const boardRoomClientPingMessageSchema = z.object({ type: z.literal("ping") }).strict();

export const boardRoomClientPresenceMessageSchema = z
  .object({
    type: z.literal("presence"),
    selectionObjectId: uuidSchema.nullable().optional(),
    cursor: boardRoomPresenceCursorSchema.nullable().optional(),
  })
  .strict();

export const boardRoomClientAuthMessageSchema = z
  .object({
    type: z.literal("auth"),
    ticket: z.string().min(1).max(4096),
  })
  .strict();

export const boardRoomClientMessageSchema = z.discriminatedUnion("type", [
  boardRoomClientPingMessageSchema,
  boardRoomClientPresenceMessageSchema,
  boardRoomClientAuthMessageSchema,
]);

export type BoardRoomClientMessage = z.infer<typeof boardRoomClientMessageSchema>;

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
