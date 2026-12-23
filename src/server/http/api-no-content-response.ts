export function apiNoContentResponse(): Response {
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}
