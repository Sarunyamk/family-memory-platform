import { randomUUID } from "node:crypto";
import { listCapabilityOverridesQuerySchema } from "@/domain/schemas/capability-override";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { listCapabilityOverrides } from "@/server/families/capability-overrides";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId } = await context.params;
    const url = new URL(request.url);
    const queryObject = Object.fromEntries(url.searchParams.entries());
    const query = parseRequestInput(listCapabilityOverridesQuerySchema, queryObject);
    const data = await listCapabilityOverrides({ actor, familyId, query, db });
    return apiJsonResponse(data, requestId);
  });
}
