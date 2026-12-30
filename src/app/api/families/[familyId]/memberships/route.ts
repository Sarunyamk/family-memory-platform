import { randomUUID } from "node:crypto";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { listFamilyMemberships } from "@/server/families/memberships";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ familyId: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId } = await context.params;
    const data = await listFamilyMemberships({ actor, familyId, db });
    return apiJsonResponse(data, requestId);
  });
}
