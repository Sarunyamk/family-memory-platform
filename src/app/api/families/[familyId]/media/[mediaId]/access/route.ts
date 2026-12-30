import { randomUUID } from "node:crypto";
import { mediaAccessInputSchema } from "@/domain/schemas/media";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { issueMediaAccessUrl } from "@/server/media/media-access";
import { getMediaObjectStorage } from "@/server/media/media-object-storage-provider";
import { guardMediaAccessUserRateLimit } from "@/server/rate-limit/media-access-rate-limit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; mediaId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db, {
      skipMutationRateLimit: true,
    });
    await guardMediaAccessUserRateLimit(db, actor.id);
    const { familyId, mediaId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(mediaAccessInputSchema, body);
    const data = await issueMediaAccessUrl({
      db,
      storage: getMediaObjectStorage(),
      actor,
      familyId,
      mediaId,
      variant: input.variant,
    });
    return apiJsonResponse(data, requestId);
  });
}
