import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { getPrisma } from "@/server/db/prisma";
import { serviceUnavailableError, unauthenticatedError } from "@/server/http/api-errors";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { runApiRoute } from "@/server/http/run-api-route";
import { getBoardRoomConfig } from "@/server/realtime/board-room-config";
import { flushAllPendingBoardOutbox } from "@/server/realtime/board-room-outbox";

export const dynamic = "force-dynamic";

function bearerMatches(provided: string, expectedSecret: string): boolean {
  if (!provided.startsWith("Bearer ")) return false;
  const left = createHash("sha256").update(provided, "utf8").digest();
  const right = createHash("sha256").update(`Bearer ${expectedSecret}`, "utf8").digest();
  return timingSafeEqual(left, right);
}

/**
 * Internal retry/reconciliation hook for schedulers: flushes pending
 * board_room_outbox rows. Protected by the existing realtime internal secret
 * (Bearer); no cookies/session, no payloads or secrets are logged.
 */
export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const config = getBoardRoomConfig();
    if (!config) throw serviceUnavailableError();
    const authorization = request.headers.get("authorization") ?? "";
    if (!bearerMatches(authorization, config.internalSecret)) throw unauthenticatedError();
    const db = getPrisma();
    const data = await flushAllPendingBoardOutbox(db);
    return apiJsonResponse(data, requestId);
  });
}
