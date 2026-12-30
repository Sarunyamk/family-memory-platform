import { randomUUID } from "node:crypto";
import { adminAuditQuerySchema } from "@/domain/schemas/audit-query";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { readAuditEvents } from "@/server/audit/read-audit-events";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { runApiRoute } from "@/server/http/run-api-route";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    assertSuperAdmin(actor);
    const url = new URL(request.url);
    const query = parseRequestInput(
      adminAuditQuerySchema,
      Object.fromEntries(url.searchParams.entries()),
    );
    const data = await readAuditEvents({ db, scope: { kind: "platform" }, query });
    return apiJsonResponse(data, requestId);
  });
}
