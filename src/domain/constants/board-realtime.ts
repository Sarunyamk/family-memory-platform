/**
 * IT-014A realtime room foundation candidates. Numeric limits follow the v1
 * candidate baseline in docs/board-realtime-contract-draft.md and remain
 * provisional until the capacity/free-tier proof (IT-014C/Phase 6).
 */
export const BOARD_ROOM_PROTOCOL = "our-roots.board-room.v1";
export const BOARD_ROOM_TICKET_VERSION = 1;
export const BOARD_ROOM_TICKET_PREFIX = "v1";
export const BOARD_ROOM_TICKET_TTL_SECONDS = 60;
export const BOARD_EDIT_SESSION_TTL_MS = 30_000;
export const BOARD_EDIT_SESSION_RENEW_INTERVAL_MS = 10_000;
export const BOARD_ROOM_EVENT_BUFFER_LIMIT = 500;
export const BOARD_ROOM_EVENT_BUFFER_TTL_MS = 10 * 60 * 1000;
export const BOARD_ROOM_MAX_EVENT_PAYLOAD_BYTES = 65_536;
export const BOARD_ROOM_PRESENCE_RATE_LIMIT_PER_SECOND = 10;
export const BOARD_ROOM_PRESENCE_RATE_WINDOW_MS = 1_000;
export const BOARD_ROOM_COMMAND_RATE_LIMIT_PER_SECOND = 30;
export const BOARD_ROOM_COMMAND_RATE_LIMIT_BURST = 60;
export const BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS = 30_000;

export const BOARD_ROOM_EVENT_TYPES = [
  "object_created",
  "object_updated",
  "object_deleted",
  "reaction_changed",
  "edit_session_changed",
  "board_updated",
  "sheet_layout_updated",
  "board_archived",
  "board_unarchived",
  "board_deleted",
  "access_changed",
] as const;

export type BoardRoomEventType = (typeof BOARD_ROOM_EVENT_TYPES)[number];
