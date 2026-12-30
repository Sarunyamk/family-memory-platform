import { randomUUID } from "node:crypto";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { runApiRoute } from "@/server/http/run-api-route";
import { getAdminStorageOverview } from "@/server/quotas/storage-administration";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    assertSuperAdmin(actor);
    const data = await getAdminStorageOverview({ db, actor });
    return apiJsonResponse(data, requestId);
  });
}
