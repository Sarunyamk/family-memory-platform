import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { setTreeRootInputSchema } from "@/domain/schemas/relationship";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { assertGroupTreeRootReplayAccess, setGroupTreeRoot } from "@/server/members/tree-roots";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; groupId: string }> };

export async function PUT(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, groupId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(setTreeRootInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.groupTreeRootSet,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${groupId}`,
      authorizeReplay: async () => {
        await assertGroupTreeRootReplayAccess({ db, actor, familyId, groupId });
      },
      execute: async () => {
        const data = await setGroupTreeRoot({
          db,
          actor,
          familyId,
          groupId,
          input,
          requestId,
        });
        return { data, status: 200, resourceId: groupId, revision: data.treeRevision };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
