import { randomUUID } from "node:crypto";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { likeMemory, unlikeMemory } from "@/server/memories/memory-likes";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; memoryId: string }> };

export async function PUT(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, memoryId } = await context.params;
    const data = await likeMemory({ db, actor, familyId, memoryId, requestId });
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
    const { familyId, memoryId } = await context.params;
    const data = await unlikeMemory({ db, actor, familyId, memoryId, requestId });
    return apiJsonResponse(data, requestId);
  });
}
