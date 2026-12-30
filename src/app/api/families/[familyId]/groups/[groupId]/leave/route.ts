import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { groupRevisionInputSchema } from "@/domain/schemas/group";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { requireFamilyMemberOrSuperAdmin } from "@/server/families/family-access";
import { leaveGroup } from "@/server/families/groups";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; groupId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, groupId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(groupRevisionInputSchema, body);
    await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.leaveGroup,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${groupId}:${actor.id}`,
      authorizeReplay: async () => {
        await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
      },
      execute: async () => {
        const data = await leaveGroup({ actor, familyId, groupId, input, requestId, db });
        return { status: 204, resourceId: groupId, revision: data.authorizationRevision };
      },
    });
    return apiNoContentResponse();
  });
}
