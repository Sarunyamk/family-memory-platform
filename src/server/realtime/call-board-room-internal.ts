import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import { readApiEnvelope } from "@/lib/api/read-api-envelope";
import { getBoardRoomConfig } from "./board-room-config";

export type BoardRoomInternalResult<T> =
  | { ok: true; status: number; data: T }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
      details?: Record<string, unknown>;
      unavailable: boolean;
    };

const DEFAULT_INTERNAL_TIMEOUT_MS = 5000;

/** Server-to-server call into the board room Worker with the internal secret. */
export async function callBoardRoomInternal<T>(params: {
  path: string;
  method?: "GET" | "POST";
  body?: unknown;
  timeoutMs?: number;
}): Promise<BoardRoomInternalResult<T>> {
  const config = getBoardRoomConfig();
  if (!config) {
    return {
      ok: false,
      status: 503,
      code: API_ERROR_CODES.serviceUnavailable,
      message: API_ERROR_MESSAGES.serviceUnavailable,
      unavailable: true,
    };
  }
  const headers: Record<string, string> = {
    accept: "application/json",
    authorization: `Bearer ${config.internalSecret}`,
  };
  if (params.body !== undefined) headers["content-type"] = "application/json";
  try {
    const response = await fetch(`${config.workerUrl}${params.path}`, {
      method: params.method ?? "GET",
      headers,
      ...(params.body !== undefined ? { body: JSON.stringify(params.body) } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(params.timeoutMs ?? DEFAULT_INTERNAL_TIMEOUT_MS),
    });
    const envelope = await readApiEnvelope<T>(response);
    if (envelope.ok) return { ok: true, status: response.status, data: envelope.data };
    return {
      ok: false,
      status: response.status,
      code: envelope.error.code,
      message: envelope.error.message,
      ...(envelope.error.details ? { details: envelope.error.details } : {}),
      unavailable: false,
    };
  } catch {
    return {
      ok: false,
      status: 503,
      code: API_ERROR_CODES.serviceUnavailable,
      message: API_ERROR_MESSAGES.serviceUnavailable,
      unavailable: true,
    };
  }
}
