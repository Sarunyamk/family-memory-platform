import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { mediaDuplicateChoiceInputSchema } from "@/domain/schemas/media";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { getMediaObjectStorage } from "@/server/media/media-object-storage-provider";
import {
  assertMediaUploadDuplicateChoiceReplayAccess,
  chooseMediaUploadDuplicate,
} from "@/server/media/media-uploads";
import { authorizeMemberMediaUploadContext } from "@/server/members/member-media-eligibility";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; uploadId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, uploadId } = await context.params;
    if (!isUuid(familyId) || !isUuid(uploadId)) throw notFoundOrNoAccessError();
    const body = await readJsonBody(request);
    const input = parseRequestInput(mediaDuplicateChoiceInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.mediaUploadDuplicateChoice,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: `${familyId}:${uploadId}`,
      authorizeReplay: async (record) => {
        await assertMediaUploadDuplicateChoiceReplayAccess({
          db,
          actor,
          familyId,
          uploadId,
          record,
          authorizeContext: authorizeMemberMediaUploadContext,
        });
      },
      execute: async () => {
        const data = await chooseMediaUploadDuplicate({
          db,
          storage: getMediaObjectStorage(),
          actor,
          familyId,
          uploadId,
          input,
          requestId,
          authorizeContext: authorizeMemberMediaUploadContext,
        });
        return {
          data,
          status: 200,
          resourceId: data.mediaId,
          ...(data.choice === "upload_new" ? { revision: 1 } : {}),
        };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
