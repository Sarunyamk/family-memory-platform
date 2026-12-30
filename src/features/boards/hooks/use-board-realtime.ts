"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_ERROR_CODES } from "@/domain/constants/api-errors";
import { BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS } from "@/domain/constants/board-realtime";
import {
  boardRoomServerMessageSchema,
  type BoardRoomEventEnvelope,
  type BoardRoomPresenceCursor,
  type BoardRoomPresenceView,
} from "@/domain/schemas/board-realtime";
import type { ApiErrorPayload } from "@/lib/api/api-envelope";
import { requestBoardRealtimeToken } from "../utils/request-board-realtime-token";

export type BoardRealtimeStatus =
  "idle" | "connecting" | "connected" | "reconnecting" | "unavailable";

export type BoardRealtimeEventOutcome = "ok" | "deleted" | "resync";

export type BoardRealtimeController = {
  status: BoardRealtimeStatus;
  connectionId: string | null;
  presences: BoardRoomPresenceView[];
  updatePresenceSelection: (objectId: string | null) => void;
  updatePresenceCursor: (cursor: BoardRoomPresenceCursor | null) => void;
};

const MAX_RECONNECT_DELAY_MS = 10_000;
const INITIAL_RECONNECT_DELAY_MS = 1_000;

function isAccessLostError(error: ApiErrorPayload): boolean {
  return (
    error.code === API_ERROR_CODES.unauthenticated ||
    error.code === API_ERROR_CODES.actionForbidden ||
    error.code === API_ERROR_CODES.notFoundOrNoAccess ||
    error.code === API_ERROR_CODES.notFound ||
    error.code === API_ERROR_CODES.reauthRequired
  );
}

function parseCursorSequence(cursor: string): number | null {
  const separator = cursor.lastIndexOf(":");
  if (separator < 0) return null;
  const value = Number(cursor.slice(separator + 1));
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

/**
 * WebSocket room client: opens with a signed ticket + snapshot cursor, applies
 * ordered events, reconnects with resume-or-refresh semantics, refreshes auth
 * every 30s, and sends ephemeral presence selection updates.
 */
export function useBoardRealtime(params: {
  familyId: string;
  boardId: string;
  cursor: string | null;
  onEvent: (event: BoardRoomEventEnvelope) => BoardRealtimeEventOutcome;
  refreshSnapshot: () => Promise<string | null>;
  onAccessLost: () => void;
}): BoardRealtimeController {
  const { familyId, boardId, cursor } = params;
  const [status, setStatus] = useState<BoardRealtimeStatus>("idle");
  const [connectionId, setConnectionId] = useState<string | null>(null);
  const [presences, setPresences] = useState<BoardRoomPresenceView[]>([]);

  const onEventRef = useRef(params.onEvent);
  const refreshSnapshotRef = useRef(params.refreshSnapshot);
  const onAccessLostRef = useRef(params.onAccessLost);
  useEffect(() => {
    onEventRef.current = params.onEvent;
    refreshSnapshotRef.current = params.refreshSnapshot;
    onAccessLostRef.current = params.onAccessLost;
  });

  const desiredSelectionRef = useRef<string | null>(null);
  const desiredCursorRef = useRef<BoardRoomPresenceCursor | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const sendPresenceRef = useRef<((immediate: boolean) => void) | null>(null);

  const updatePresenceSelection = useCallback((objectId: string | null) => {
    desiredSelectionRef.current = objectId;
    sendPresenceRef.current?.(true);
  }, []);

  const updatePresenceCursor = useCallback((cursor: BoardRoomPresenceCursor | null) => {
    desiredCursorRef.current = cursor;
    sendPresenceRef.current?.(false);
  }, []);

  useEffect(() => {
    if (!cursor) return;
    let active = true;
    let socket: WebSocket | null = null;
    let cursorRef = cursor;
    let epochRef: string | null = null;
    let lastSequence = 0;
    let gotReadyForSocket = false;
    let reconnecting = false;
    let reconnectDelay = INITIAL_RECONNECT_DELAY_MS;
    let reconnectTimer: number | null = null;
    let authTimer: number | null = null;
    let presenceTimer: number | null = null;
    let resyncing = false;
    let sentPresenceKey: string | null = null;

    function clearTimers(): void {
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (authTimer !== null) {
        window.clearInterval(authTimer);
        authTimer = null;
      }
      if (presenceTimer !== null) {
        window.clearTimeout(presenceTimer);
        presenceTimer = null;
      }
    }

    function closeSocketQuietly(): void {
      const current = socket;
      socket = null;
      if (socketRef.current === current) socketRef.current = null;
      if (current) {
        current.onopen = null;
        current.onmessage = null;
        current.onerror = null;
        current.onclose = null;
        try {
          current.close(1000, "client_closed");
        } catch {
          // Socket already closed.
        }
      }
    }

    function setPresence(nextPresences: BoardRoomPresenceView[]): void {
      if (!active) return;
      setPresences(nextPresences);
    }

    function upsertPresence(presence: BoardRoomPresenceView): void {
      if (!active) return;
      setPresences((current) => {
        const withoutExisting = current.filter((item) => item.cid !== presence.cid);
        return [...withoutExisting, presence];
      });
    }

    function removePresence(cid: string): void {
      if (!active) return;
      setPresences((current) => current.filter((item) => item.cid !== cid));
    }

    function sendPresenceNow(currentSocket: WebSocket): void {
      if (currentSocket.readyState !== WebSocket.OPEN) return;
      const selectionObjectId = desiredSelectionRef.current;
      const cursor = desiredCursorRef.current;
      const key = `${selectionObjectId ?? "null"}|${cursor ? `${cursor.x.toFixed(4)},${cursor.y.toFixed(4)}` : "null"}`;
      if (key === sentPresenceKey) return;
      sentPresenceKey = key;
      try {
        currentSocket.send(JSON.stringify({ type: "presence", selectionObjectId, cursor }));
      } catch {
        sentPresenceKey = null;
      }
    }

    function schedulePresenceSend(immediate: boolean): void {
      const current = socket;
      if (!current || !gotReadyForSocket) return;
      if (immediate) {
        if (presenceTimer !== null) {
          window.clearTimeout(presenceTimer);
          presenceTimer = null;
        }
        sendPresenceNow(current);
        return;
      }
      if (presenceTimer !== null) return;
      presenceTimer = window.setTimeout(() => {
        presenceTimer = null;
        if (active && socket && gotReadyForSocket) sendPresenceNow(socket);
      }, 100);
    }

    sendPresenceRef.current = (immediate) => schedulePresenceSend(immediate);

    function markUnavailable(): void {
      if (!active) return;
      closeSocketQuietly();
      clearTimers();
      setConnectionId(null);
      setStatus("unavailable");
      setPresence([]);
    }

    function scheduleReconnect(): void {
      if (!active || reconnectTimer !== null) return;
      setStatus(reconnecting ? "reconnecting" : "connecting");
      const delay = reconnectDelay;
      reconnectDelay = Math.min(MAX_RECONNECT_DELAY_MS, reconnectDelay * 2);
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        void connect();
      }, delay);
    }

    async function handleAuthTimer(currentSocket: WebSocket): Promise<void> {
      const envelope = await requestBoardRealtimeToken({ familyId, boardId });
      if (!active || socket !== currentSocket || !gotReadyForSocket) return;
      if (!envelope.ok) {
        if (isAccessLostError(envelope.error)) markUnavailable();
        return;
      }
      if (currentSocket.readyState !== WebSocket.OPEN) return;
      try {
        currentSocket.send(JSON.stringify({ type: "auth", ticket: envelope.data.ticket }));
      } catch {
        // The close handler will trigger reconnect/refresh logic.
      }
    }

    function startAuthTimer(currentSocket: WebSocket): void {
      if (authTimer !== null) window.clearInterval(authTimer);
      authTimer = window.setInterval(() => {
        void handleAuthTimer(currentSocket);
      }, BOARD_ROOM_AUTH_RECHECK_INTERVAL_MS);
    }

    function dispatchEvent(event: BoardRoomEventEnvelope): BoardRealtimeEventOutcome {
      const outcome = onEventRef.current(event);
      if (outcome === "resync") void resyncFromSnapshot();
      if (outcome === "deleted") {
        closeSocketQuietly();
        clearTimers();
        if (active) {
          setConnectionId(null);
          setStatus("unavailable");
          setPresence([]);
        }
      }
      return outcome;
    }

    async function resyncFromSnapshot(): Promise<void> {
      if (!active || resyncing) return;
      resyncing = true;
      closeSocketQuietly();
      clearTimers();
      gotReadyForSocket = false;
      sentPresenceKey = null;
      setConnectionId(null);
      const refreshedCursor = await refreshSnapshotRef.current();
      resyncing = false;
      if (!active) return;
      if (!refreshedCursor) {
        scheduleReconnect();
        return;
      }
      cursorRef = refreshedCursor;
      await connect();
    }

    async function connect(): Promise<void> {
      if (!active || resyncing) return;
      clearTimers();
      closeSocketQuietly();
      gotReadyForSocket = false;
      setConnectionId(null);
      const envelope = await requestBoardRealtimeToken({ familyId, boardId });
      if (!active) return;
      if (!envelope.ok) {
        if (isAccessLostError(envelope.error)) {
          markUnavailable();
          onAccessLostRef.current();
          return;
        }
        if (envelope.error.code === API_ERROR_CODES.serviceUnavailable) {
          markUnavailable();
          return;
        }
        scheduleReconnect();
        return;
      }
      const cursorForSocket = cursorRef;
      const url = `${envelope.data.wsUrl}&cursor=${encodeURIComponent(cursorForSocket)}`;
      let nextSocket: WebSocket;
      try {
        nextSocket = new WebSocket(url, [envelope.data.protocol, envelope.data.ticket]);
      } catch {
        scheduleReconnect();
        return;
      }
      socket = nextSocket;
      socketRef.current = nextSocket;
      setStatus(reconnecting ? "reconnecting" : "connecting");

      nextSocket.onmessage = (messageEvent) => {
        if (!active || socket !== nextSocket) return;
        let raw: unknown;
        try {
          raw = JSON.parse(String(messageEvent.data));
        } catch {
          return;
        }
        const parsed = boardRoomServerMessageSchema.safeParse(raw);
        if (!parsed.success) return;
        const message = parsed.data;
        if (message.type === "ready") {
          gotReadyForSocket = true;
          reconnecting = false;
          reconnectDelay = INITIAL_RECONNECT_DELAY_MS;
          epochRef = message.epoch;
          const cursorSequence = parseCursorSequence(cursorForSocket);
          lastSequence = cursorSequence ?? message.sequence;
          setConnectionId(message.cid);
          setStatus("connected");
          sentPresenceKey = null;
          for (const replayedEvent of message.replayed) {
            if (replayedEvent.sequence <= lastSequence) continue;
            lastSequence = replayedEvent.sequence;
            cursorRef = `${message.epoch}:${replayedEvent.sequence}`;
            if (dispatchEvent(replayedEvent) !== "ok") return;
          }
          lastSequence = Math.max(lastSequence, message.sequence);
          cursorRef = message.cursor;
          sendPresenceNow(nextSocket);
          startAuthTimer(nextSocket);
          return;
        }
        if (message.type === "event") {
          const event = message.event;
          if (event.sequence <= lastSequence) return;
          if (event.sequence !== lastSequence + 1) {
            void resyncFromSnapshot();
            return;
          }
          lastSequence = event.sequence;
          if (epochRef) cursorRef = `${epochRef}:${event.sequence}`;
          dispatchEvent(event);
          return;
        }
        if (message.type === "presence_snapshot") {
          setPresence(message.presences);
          return;
        }
        if (message.type === "presence") {
          upsertPresence(message.presence);
          return;
        }
        if (message.type === "presence_left") {
          removePresence(message.cid);
          return;
        }
        if (message.type === "error") {
          if (message.code === "UNAUTHENTICATED") {
            void resyncFromSnapshot();
          }
          return;
        }
      };

      nextSocket.onerror = () => {
        // The close handler performs reconnect or snapshot refresh.
      };

      nextSocket.onclose = () => {
        if (!active || socket !== nextSocket) return;
        socket = null;
        if (socketRef.current === nextSocket) socketRef.current = null;
        if (authTimer !== null) {
          window.clearInterval(authTimer);
          authTimer = null;
        }
        gotReadyForSocket = false;
        sentPresenceKey = null;
        setConnectionId(null);
        reconnecting = true;
        if (!reconnectTimer && !resyncing) {
          // Try a snapshot refresh before reconnecting; this recovers from
          // expired cursors (SNAPSHOT_EXPIRED) and any missed sequence gap.
          void (async () => {
            const refreshedCursor = await refreshSnapshotRef.current();
            if (!active || resyncing) return;
            if (refreshedCursor) {
              cursorRef = refreshedCursor;
              await connect();
              return;
            }
            scheduleReconnect();
          })();
        }
      };
    }

    void connect();
    return () => {
      active = false;
      sendPresenceRef.current = null;
      clearTimers();
      closeSocketQuietly();
    };
  }, [familyId, boardId, cursor]);

  if (!cursor) {
    return {
      status: "idle",
      connectionId: null,
      presences: [],
      updatePresenceSelection,
      updatePresenceCursor,
    };
  }
  return {
    status,
    connectionId,
    presences,
    updatePresenceSelection,
    updatePresenceCursor,
  };
}
