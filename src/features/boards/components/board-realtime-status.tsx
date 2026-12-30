import type {
  BoardActiveEditSummaryView,
  BoardRoomPresenceView,
} from "@/domain/schemas/board-realtime";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardRealtimeStatus as BoardRealtimeStatusValue } from "../hooks/use-board-realtime";
import { presenceInitials } from "../utils/presence-initials";

export type BoardRealtimeStatusProps = {
  status: BoardRealtimeStatusValue;
  presences: readonly BoardRoomPresenceView[];
  activeEdits: readonly BoardActiveEditSummaryView[];
};

const STATUS_LABELS: Record<BoardRealtimeStatusValue, string> = {
  idle: BOARDS_CONTENT.realtimeStatusIdle,
  connecting: BOARDS_CONTENT.realtimeStatusConnecting,
  connected: BOARDS_CONTENT.realtimeStatusConnected,
  reconnecting: BOARDS_CONTENT.realtimeStatusReconnecting,
  unavailable: BOARDS_CONTENT.realtimeStatusUnavailable,
};

function statusLabel(status: BoardRealtimeStatusValue): string {
  return STATUS_LABELS[status] ?? BOARDS_CONTENT.realtimeStatusIdle;
}

/** Ephemeral room status (connection, online names, active edit count) — no drafts or history. */
export function BoardRealtimeStatus({ status, presences, activeEdits }: BoardRealtimeStatusProps) {
  const onlineNames = Array.from(new Set(presences.map((presence) => presence.actorDisplayName)));
  const activeCount = activeEdits.length;
  return (
    <div
      className="our-board-realtime-status"
      data-realtime-status={status}
      aria-label={BOARDS_CONTENT.realtimeStatusLabel}
    >
      <span className="our-board-realtime-dot" aria-hidden="true" />
      <span className="our-board-realtime-state">{statusLabel(status)}</span>
      {status === "connected" ? (
        <>
          <span className="our-board-realtime-sep" aria-hidden="true">
            ·
          </span>
          <span className="our-board-realtime-online">
            {BOARDS_CONTENT.realtimeOnlinePrefix}
            {onlineNames.length > 0
              ? onlineNames.map((name) => (
                  <span key={name} className="our-board-presence-chip">
                    <span className="our-board-presence-avatar" aria-hidden="true">
                      {presenceInitials(name)}
                    </span>
                    {name}
                  </span>
                ))
              : BOARDS_CONTENT.realtimeOnlineEmpty}
          </span>
          <span className="our-board-realtime-sep" aria-hidden="true">
            ·
          </span>
          <span className="our-board-realtime-edits">
            {`${BOARDS_CONTENT.realtimeActiveEditsPrefix}${activeCount}${BOARDS_CONTENT.realtimeActiveEditsCountSuffix}`}
          </span>
        </>
      ) : null}
    </div>
  );
}
