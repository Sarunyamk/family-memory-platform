import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireCurrentUserSession, requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { assertMediaUploadReplayAccess } from "@/server/media/media-authorization";
import { getMediaObjectStorage } from "@/server/media/media-object-storage-provider";
import type { MediaObjectStorage } from "@/server/media/media-object-storage";
import { cancelMediaUpload, getMediaUpload } from "@/server/media/media-uploads";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; uploadId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId, uploadId } = await context.params;
    const data = await getMediaUpload({ db, actor, familyId, uploadId });
    return apiJsonResponse(data, requestId);
  });
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, uploadId } = await context.params;
    if (!isUuid(familyId) || !isUuid(uploadId)) throw notFoundOrNoAccessError();

    await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.mediaUploadCancel,
      idempotencyClass: "K1",
      required: false,
      payload: { familyId, uploadId },
      targetContext: `${familyId}:${uploadId}`,
      authorizeReplay: async () => {
        await assertMediaUploadReplayAccess({ db, actor, familyId, uploadId });
      },
      execute: async () => {
        let storage: MediaObjectStorage | null = null;
        try {
          storage = getMediaObjectStorage();
        } catch {
          storage = null;
        }
        await cancelMediaUpload({
          db,
          storage,
          actor,
          familyId,
          uploadId,
          requestId,
        });
        return { status: 204, resourceId: uploadId };
      },
    });
    return apiNoContentResponse();
  });
}
