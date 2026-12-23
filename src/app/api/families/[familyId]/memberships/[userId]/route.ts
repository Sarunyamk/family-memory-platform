import { randomUUID } from "node:crypto";
import {
  removeMembershipInputSchema,
  updateMembershipRolesInputSchema,
} from "@/domain/schemas/family";
import { requireFreshUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { removeFamilyMembership, updateMembershipRoles } from "@/server/families/memberships";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { apiNoContentResponse } from "@/server/http/api-no-content-response";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; userId: string }> };

export async function PATCH(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, userId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(updateMembershipRolesInputSchema, body);
    const data = await updateMembershipRoles({
      actor,
      familyId,
      targetUserId: userId,
      input,
      requestId,
      db,
    });
    return apiJsonResponse(data, requestId);
  });
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireFreshUserSession(request, db);
    const { familyId, userId } = await context.params;
    const body = await readJsonBody(request);
    const input = parseRequestInput(removeMembershipInputSchema, body);
    await removeFamilyMembership({
      actor,
      familyId,
      targetUserId: userId,
      input,
      requestId,
      db,
    });
    return apiNoContentResponse();
  });
}
