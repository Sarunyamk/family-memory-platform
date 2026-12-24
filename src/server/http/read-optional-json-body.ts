import { readJsonBody } from "./read-json-body";

/**
 * Reads a JSON body when one is present (content-type/length) and returns
 * undefined for bodyless DELETE-style requests.
 */
export async function readOptionalJsonBody(request: Request): Promise<unknown | undefined> {
  const contentLength = request.headers.get("content-length");
  const contentType = request.headers.get("content-type");
  if (contentLength === "0" && !contentType) return undefined;
  if (!contentType) return undefined;
  const body = await readJsonBody(request);
  if (body === undefined || body === null) return undefined;
  return body;
}
