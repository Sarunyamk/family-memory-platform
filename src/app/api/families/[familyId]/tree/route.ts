import { randomUUID } from "node:crypto";
import { treeReadQuerySchema } from "@/domain/schemas/tree";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { apiJsonResponse } from "@/server/http/api-json-response";
import { parseRequestInput } from "@/server/http/parse-request-input";
import { runApiRoute } from "@/server/http/run-api-route";
import { readFamilyTree } from "@/server/tree/tree-read";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId } = await context.params;
    const url = new URL(request.url);
    const query = parseRequestInput(
      treeReadQuerySchema,
      Object.fromEntries(url.searchParams.entries()),
    );
    const data = await readFamilyTree({ db, actor, familyId, query });
    return apiJsonResponse(data, requestId);
  });
}
