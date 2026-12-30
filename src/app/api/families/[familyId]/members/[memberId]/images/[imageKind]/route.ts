import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { clearMemberImageInputSchema, setMemberImageInputSchema } from "@/domain/schemas/member";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import {
  assertMemberImageReplayAccess,
  clearMemberImage,
  parseMemberImageKind,
  setMemberImage,
} from "@/server/members/member-images";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; memberId: string; imageKind: string }> };

export async function PUT(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, memberId, imageKind } = await context.params;
    const kind = parseMemberImageKind(imageKind);
    const body = await readJsonBody(request);
    const input = parseRequestInput(setMemberImageInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.memberImageSet,
      idempotencyClass: "K1",
      required: false,
      payload: { imageKind: kind, ...input },
      targetContext: `${familyId}:${memberId}:${kind}`,
      authorizeReplay: async () => {
        await assertMemberImageReplayAccess({ db, actor, familyId, memberId });
      },
      execute: async () => {
        const data = await setMemberImage({
          db,
          actor,
          familyId,
          memberId,
          kind,
          mediaId: input.mediaId,
          expectedProfileRevision: input.expectedProfileRevision,
          requestId,
        });
        return { data, status: 200, resourceId: memberId, revision: data.profileRevision };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, memberId, imageKind } = await context.params;
    const kind = parseMemberImageKind(imageKind);
    const body = await readJsonBody(request);
    const input = parseRequestInput(clearMemberImageInputSchema, body);

    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.memberImageClear,
      idempotencyClass: "K1",
      required: false,
      payload: { imageKind: kind, ...input },
      targetContext: `${familyId}:${memberId}:${kind}`,
      authorizeReplay: async () => {
        await assertMemberImageReplayAccess({ db, actor, familyId, memberId });
      },
      execute: async () => {
        const data = await clearMemberImage({
          db,
          actor,
          familyId,
          memberId,
          kind,
          expectedProfileRevision: input.expectedProfileRevision,
          requestId,
        });
        return { data, status: 200, resourceId: memberId, revision: data.profileRevision };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
