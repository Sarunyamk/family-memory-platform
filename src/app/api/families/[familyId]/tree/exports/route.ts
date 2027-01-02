import { randomUUID } from "node:crypto";
import { IDEMPOTENCY_ACTIONS } from "@/domain/constants/idempotency";
import { treeExportCreateSchema } from "@/domain/schemas/tree";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";
import { executeIdempotentMutation } from "@/server/idempotency/execute-idempotent-mutation";
import { getMediaObjectStorage } from "@/server/media/media-object-storage-provider";
import { requireFamilyReadAccess } from "@/server/members/member-access";
import { guardExportCreateUserRateLimit } from "@/server/rate-limit/export-create-rate-limit";
import { createTreePdfExportJob } from "@/server/exports/tree-pdf-export";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId } = await context.params;
    await guardExportCreateUserRateLimit(db, actor.id);
    const body = await readJsonBody(request);
    const input = parseRequestInput(treeExportCreateSchema, body);
    const outcome = await executeIdempotentMutation({
      db,
      request,
      actorId: actor.id,
      action: IDEMPOTENCY_ACTIONS.createTreeExport,
      idempotencyClass: "K2",
      required: true,
      payload: input,
      targetContext: familyId,
      authorizeReplay: async () => {
        await requireFamilyReadAccess(db, actor, familyId);
      },
      execute: async () => {
        const data = await createTreePdfExportJob({
          db,
          storage: getMediaObjectStorage(),
          actor,
          familyId,
          input,
          requestId,
        });
        return { data, status: 202, resourceId: data.exportId };
      },
    });
    return apiJsonResponse(outcome.data, requestId, outcome.status);
  });
}
