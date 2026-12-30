import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { createFamilyInputSchema } from "@/domain/schemas/family";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { createFamily } from "@/server/families/families";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const body = await readJsonBody(request);
    const input = parseRequestInput(createFamilyInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.createFamily,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      authorizeReplay: async (record) => {
        if (!record.resultResourceId) return;
        const membership = await db.membership.findUnique({
          where: {
            familyId_userId: { familyId: record.resultResourceId, userId: actor.id },
          },
          select: { id: true },
        });
        if (!membership) throw notFoundOrNoAccessError();
      },
      execute: async () => {
        const data = await createFamily({ actor, input, requestId, db });
        return {
          data,
          status: 201,
          resourceId: data.familyId,
          revision: data.settingsRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
