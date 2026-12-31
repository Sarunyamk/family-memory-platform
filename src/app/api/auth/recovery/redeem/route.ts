import { randomUUID } from "node:crypto";
import { recoveryRedeemInputSchema } from "@/domain/schemas/recovery";
import { redeemRecovery } from "@/server/auth/recoveries";
import { guardRecoveryPublicRateLimit } from "@/server/auth/recovery-public-rate-limit";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { recoveryInvalidError } from "@/server/http/api-errors";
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
    await guardRecoveryPublicRateLimit(request, db);

    let body: unknown;
    try {
      body = await readJsonBody(request);
    } catch {
      throw recoveryInvalidError();
    }
    const parsed = recoveryRedeemInputSchema.safeParse(body);
    if (!parsed.success) throw recoveryInvalidError();

    const data = await redeemRecovery({ input: parsed.data, requestId, db });
    return apiJsonResponse(data, requestId, 200);
  });
}
