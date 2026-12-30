import { randomUUID } from "node:crypto";
import {
  boardEditSessionAcquireInputSchema,
  boardEditSessionReleaseInputSchema,
  boardEditSessionRenewInputSchema,
} from "@/domain/schemas/board-edit-session";
import { isUuid } from "@/lib/validation/is-uuid";
import { requireCurrentUserSession, requireFreshUserSession } from "@/server/auth/current-session";
import {
  acquireBoardObjectEditSession,
  releaseBoardObjectEditSession,
  renewBoardObjectEditSession,
} from "@/server/boards/board-edit-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; boardId: string; objectId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;
    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, boardId, objectId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(boardEditSessionAcquireInputSchema, body);
    const data = await acquireBoardObjectEditSession({
      db,
      actor,
      familyId,
      boardId,
      objectId,
      clientInstanceId: input.clientInstanceId,
      ...(input.connectionId ? { connectionId: input.connectionId } : {}),
    });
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
    const { familyId, boardId, objectId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(boardEditSessionRenewInputSchema, body);
    const data = await renewBoardObjectEditSession({
      db,
      actor,
      familyId,
      boardId,
      objectId,
      editSessionId: input.editSessionId,
      clientInstanceId: input.clientInstanceId,
      ...(input.connectionId ? { connectionId: input.connectionId } : {}),
    });
    return apiJsonResponse(data, requestId);
  });
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { boardId, objectId } = await context.params;
    if (!isUuid(boardId) || !isUuid(objectId)) throw notFoundOrNoAccessError();
    const body = await readJsonBody(request);
    const input = parseRequestInput(boardEditSessionReleaseInputSchema, body);
    await releaseBoardObjectEditSession({
      boardId,
      objectId,
      actorId: actor.id,
      editSessionId: input.editSessionId,
      clientInstanceId: input.clientInstanceId,
      reason: "released",
    });
    return apiNoContentResponse();
  });
}
