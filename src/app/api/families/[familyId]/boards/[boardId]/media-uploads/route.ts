import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { boardMediaUploadInputSchema } from "@/domain/schemas/board-object";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertBoardMediaUploadReplayAccess,
  initiateBoardMediaUpload,
} from "@/server/boards/board-media-uploads";
import { redactMediaUploadResultForReplay } from "@/server/media/media-upload-idempotency-result";
import { getMediaObjectStorage } from "@/server/media/media-object-storage-provider";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(boardMediaUploadInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      commandBoardId: boardId,
      action: IDEMPOTENCY_ACTIONS.boardMediaUploadInitiate,
      idempotencyClass: "K1",
      required: false,
      payload: input,
      targetContext: `${familyId}:${boardId}`,
      serializeResult: redactMediaUploadResultForReplay,
      authorizeReplay: async () => {
        await assertBoardMediaUploadReplayAccess({ db, actor, familyId, boardId });
      },
      execute: async () => {
        const data = await initiateBoardMediaUpload({
          db,
          storage: getMediaObjectStorage(),
          actor,
          familyId,
          boardId,
          input,
          requestId,
        });
        return { data, status: 201, resourceId: data.uploadId };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
