import { randomUUID } from "node:crypto";
import { listOwnAccountSessions } from "@/server/auth/account-sessions";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user, session } = await requireCurrentUserSession(request, db);
    const data = await listOwnAccountSessions({
      db,
      userId: user.id,
      currentSessionId: session.id,
    });
    return apiJsonResponse(data, requestId);
  });
}
