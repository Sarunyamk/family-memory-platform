import { getServerEnv, type ServerEnv } from "@/server/env";
import { serviceUnavailableError } from "@/server/http/api-errors";

export type BoardRoomConfig = {
  workerUrl: string;
  ticketSecret: string;
  internalSecret: string;
};

type RealtimeEnvSlice = Pick<
  ServerEnv,
  "REALTIME_WORKER_URL" | "REALTIME_TICKET_SECRET" | "REALTIME_INTERNAL_SECRET"
>;

export function parseBoardRoomConfig(env: RealtimeEnvSlice): BoardRoomConfig | null {
  if (!env.REALTIME_WORKER_URL || !env.REALTIME_TICKET_SECRET || !env.REALTIME_INTERNAL_SECRET) {
    return null;
  }
  return {
    workerUrl: env.REALTIME_WORKER_URL.replace(/\/+$/, ""),
    ticketSecret: env.REALTIME_TICKET_SECRET,
    internalSecret: env.REALTIME_INTERNAL_SECRET,
  };
}

/** Returns null until all three realtime env values are configured. */
export function getBoardRoomConfig(): BoardRoomConfig | null {
  return parseBoardRoomConfig(getServerEnv());
}

export function requireBoardRoomConfig(): BoardRoomConfig {
  const config = getBoardRoomConfig();
  if (!config) throw serviceUnavailableError();
  return config;
}
