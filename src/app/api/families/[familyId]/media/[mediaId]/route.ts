import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { updateMediaSourceMetadataInputSchema } from "@/domain/schemas/media";
import { requireCurrentUserSession, requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertMediaManagerReplayAccess,
  getFamilyMediaDetail,
  updateFamilyMediaSourceMetadata,
} from "@/server/media/media-library";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; mediaId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId, mediaId } = await context.params;
    const data = await getFamilyMediaDetail({ db, actor, familyId, mediaId });
    return apiJsonResponse(data, requestId);
  });
}

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, mediaId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updateMediaSourceMetadataInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.mediaSourceUpdate,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${mediaId}`,
      authorizeReplay: async () => {
        await assertMediaManagerReplayAccess({
          db,
          actor,
          familyId,
          mediaId,
          mode: "edit",
        });
      },
      execute: async () => {
        const data = await updateFamilyMediaSourceMetadata({
          db,
          actor,
          familyId,
          mediaId,
          input,
          requestId,
        });
        return { data, status: 200, resourceId: mediaId, revision: data.revision };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
