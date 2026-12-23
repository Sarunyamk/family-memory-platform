export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({
    ok: true,
    service: "family-memory-platform",
    time: new Date().toISOString(),
  });
}
