import type {
  BoardActiveEditSummaryView,
  BoardRoomPresenceView,
} from "@/domain/schemas/board-realtime";
import { BOARDS_CONTENT } from "../constants/boards-content";
import type { BoardRealtimeStatus as BoardRealtimeStatusValue } from "../hooks/use-board-realtime";
import { PresenceAvatar } from "./presence-avatar";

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
  const onlinePeople = Array.from(
    presences.reduce((map, presence) => {
      const existing = map.get(presence.actorDisplayName);
      const preferIncoming = !existing || (!existing.avatarUrl && presence.actorAvatarUrl !== null);
      map.set(
        presence.actorDisplayName,
        preferIncoming ? { avatarUrl: presence.actorAvatarUrl } : existing,
      );
      return map;
    }, new Map<string, { avatarUrl: string | null }>()),
  ).map(([name, info]) => ({ name, avatarUrl: info.avatarUrl }));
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
            {onlinePeople.length > 0
              ? onlinePeople.map((person) => (
                  <span key={person.name} className="our-board-presence-chip">
                    <PresenceAvatar displayName={person.name} avatarUrl={person.avatarUrl} />
                    {person.name}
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
