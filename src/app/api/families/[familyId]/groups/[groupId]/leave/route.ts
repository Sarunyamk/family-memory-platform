import { randomUUID } from "node:crypto";
import { groupRevisionInputSchema } from "@/domain/schemas/group";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { leaveGroup } from "@/server/families/groups";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; groupId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, groupId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(groupRevisionInputSchema, body);
    await leaveGroup({ actor, familyId, groupId, input, requestId, db });
    return apiNoContentResponse();
  });
}
