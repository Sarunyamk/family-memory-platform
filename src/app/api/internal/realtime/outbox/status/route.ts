import { randomUUID } from "node:crypto";
import { getPrisma } from "@/server/db/prisma";
import { serviceUnavailableError, unauthenticatedError } from "@/server/http/api-errors";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { runApiRoute } from "@/server/http/run-api-route";
import { getBoardRoomConfig } from "@/server/realtime/board-room-config";
import { getBoardRoomOutboxStatus } from "@/server/realtime/board-room-outbox";
import { internalBearerMatches } from "@/server/realtime/internal-bearer";

export const dynamic = "force-dynamic";

/** Internal metrics snapshot for ops/monitoring (no payloads or secrets). */
export async function GET(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const config = getBoardRoomConfig();
    if (!config) throw serviceUnavailableError();
    const authorization = request.headers.get("authorization") ?? "";
    if (!internalBearerMatches(authorization, config.internalSecret)) {
      throw unauthenticatedError();
    }
    const data = await getBoardRoomOutboxStatus(getPrisma());
    return apiJsonResponse(data, requestId);
  });
}
