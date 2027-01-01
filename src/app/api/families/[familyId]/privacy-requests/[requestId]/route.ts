import { randomUUID } from "node:crypto";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { runApiRoute } from "@/server/http/run-api-route";
import { getFamilyPrivacyRequest } from "@/server/privacy/privacy-request-family";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; requestId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId, requestId: privacyRequestId } = await context.params;
    const data = await getFamilyPrivacyRequest({
      db,
      actor,
      familyId,
      requestId: privacyRequestId,
    });
    return apiJsonResponse(data, requestId);
  });
}
