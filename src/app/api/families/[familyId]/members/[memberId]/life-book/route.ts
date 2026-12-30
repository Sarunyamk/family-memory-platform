import { randomUUID } from "node:crypto";
import { lifeBookQuerySchema } from "@/domain/schemas/member";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { runApiRoute } from "@/server/http/run-api-route";
import { readLifeBook } from "@/server/members/life-book";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; memberId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId, memberId } = await context.params;
    const url = new URL(request.url);
    const query = parseRequestInput(
      lifeBookQuerySchema,
      Object.fromEntries(url.searchParams.entries()),
    );
    const data = await readLifeBook({ db, actor, familyId, memberId, query });
    return apiJsonResponse(data, requestId);
  });
}
