import { randomUUID } from "node:crypto";
import { redeemInvitationInputSchema } from "@/domain/schemas/invitation";
import { redeemInvitation } from "@/server/auth/invitation-redemption";
import { guardInvitePublicRateLimit } from "@/server/auth/invite-public-rate-limit";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { invitationInvalidError } from "@/server/http/api-errors";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { readJsonBody } from "@/server/http/read-json-body";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    await guardInvitePublicRateLimit(request, db);

    let body: unknown;
    try {
      body = await readJsonBody(request);
    } catch {
      throw invitationInvalidError();
    }
    const parsed = redeemInvitationInputSchema.safeParse(body);
    if (!parsed.success) throw invitationInvalidError();

    const outcome = await redeemInvitation({ input: parsed.data, request, requestId, db });
    return apiJsonResponse(outcome.result, requestId, 200, outcome.sessionHeaders ?? undefined);
  });
}
