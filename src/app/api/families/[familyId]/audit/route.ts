import { randomUUID } from "node:crypto";
import { familyAuditQuerySchema } from "@/domain/schemas/audit-query";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { readAuditEvents } from "@/server/audit/read-audit-events";
import { getPrisma } from "@/server/db/prisma";
import { requireFamilyManager } from "@/server/families/family-access";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId } = await context.params;
    await requireFamilyManager(db, actor, familyId);
    const url = new URL(request.url);
    const query = parseRequestInput(
      familyAuditQuerySchema,
      Object.fromEntries(url.searchParams.entries()),
    );
    const data = await readAuditEvents({
      db,
      scope: { kind: "family", familyId },
      query,
    });
    return apiJsonResponse(data, requestId);
  });
}
