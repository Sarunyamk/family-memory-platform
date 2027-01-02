import { randomUUID } from "node:crypto";
import { requireCurrentUserSession } from "@/server/auth/current-session";
import { getPrisma } from "@/server/db/prisma";
import { guardMutationOrigin } from "@/server/http/guard-mutation-origin";
import { runApiRoute } from "@/server/http/run-api-route";
import { downloadTreePdfExport } from "@/server/exports/tree-pdf-export";
import { getMediaObjectStorage } from "@/server/media/media-object-storage-provider";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ familyId: string; exportId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  const requestId = randomUUID();
  return runApiRoute(request, requestId, async () => {
    const originError = guardMutationOrigin(request, requestId);
    if (originError) return originError;

    const db = getPrisma();
    const { user: actor } = await requireCurrentUserSession(request, db);
    const { familyId, exportId } = await context.params;
    const result = await downloadTreePdfExport({
      db,
      storage: getMediaObjectStorage(),
      actor,
      familyId,
      exportId,
      requestId,
    });
    const headers = new Headers();
    headers.set("content-type", result.contentType);
    headers.set("content-length", String(result.fileSize));
    headers.set("content-disposition", `attachment; filename="${result.filename}"`);
    headers.set("cache-control", "private, no-store");
    headers.set("x-content-type-options", "nosniff");
    return new Response(Buffer.from(result.bytes), { status: 200, headers });
  });
}
