export function apiJsonResponse<T>(
  data: T,
  requestId: string,
  status = 200,
  headers?: HeadersInit,
): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("cache-control", "no-store");
  return Response.json({ ok: true, data, requestId }, { status, headers: responseHeaders });
}
