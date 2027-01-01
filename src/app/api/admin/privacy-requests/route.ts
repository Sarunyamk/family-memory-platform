import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import {
  createAdminPrivacyRequestInputSchema,
  listAdminPrivacyRequestsQuerySchema,
} from "@/domain/schemas/privacy";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireCurrentUserSession, requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  createAdminPrivacyRequest,
  listAdminPrivacyRequests,
} from "@/server/privacy/privacy-request-admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    assertSuperAdmin(actor);
    const url = new URL(request.url);
    const query = parseRequestInput(
      listAdminPrivacyRequestsQuerySchema,
      Object.fromEntries(url.searchParams.entries()),
    );
    const data = await listAdminPrivacyRequests({ db, actor, query });
    return apiJsonResponse(data, requestId);
  });
}

export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    assertSuperAdmin(actor);

    const body = await readJsonBody(request);
    const input = parseRequestInput(createAdminPrivacyRequestInputSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.createAdminPrivacyRequest,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      execute: async () => {
        const data = await createAdminPrivacyRequest({ db, actor, input, requestId });
        return {
          data,
          status: 201,
          resourceId: data.requestId,
          revision: data.requestRevision,
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
