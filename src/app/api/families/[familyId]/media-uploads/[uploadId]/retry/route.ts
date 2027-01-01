import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { assertMediaUploadReplayAccess } from "@/server/media/media-authorization";
import { redactMediaUploadResultForReplay } from "@/server/media/media-upload-idempotency-result";
import { getMediaObjectStorage } from "@/server/media/media-object-storage-provider";
import { retryMediaUpload } from "@/server/media/media-uploads";
import { authorizeMediaUploadContext } from "@/server/media/media-upload-context";
import { guardMediaUploadRetryUserRateLimit } from "@/server/rate-limit/upload-retry-rate-limit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; uploadId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, uploadId } = await context.params;
    if (!isUuid(familyId) || !isUuid(uploadId)) throw notFoundOrNoAccessError();
    await guardMediaUploadRetryUserRateLimit(db, actor.id);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.mediaUploadRetry,
      idempotencyClass: "K1",
      required: false,
      payload: { familyId, uploadId },
      targetContext: `${familyId}:${uploadId}`,
      authorizeReplay: async () => {
        await assertMediaUploadReplayAccess({ db, actor, familyId, uploadId });
      },
      serializeResult: redactMediaUploadResultForReplay,
      execute: async () => {
        const data = await retryMediaUpload({
          db,
          storage: getMediaObjectStorage(),
          actor,
          familyId,
          uploadId,
          requestId,
          authorizeContext: authorizeMediaUploadContext,
        });
        return { data, status: 202, resourceId: data.uploadId };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
