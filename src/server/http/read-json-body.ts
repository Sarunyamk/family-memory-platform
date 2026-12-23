import { malformedRequestError, unsupportedMediaTypeError } from "./api-errors";

/**
 * Requires application/json and parses the request body. Media type errors map
 * to 415 UNSUPPORTED_MEDIA_TYPE and invalid JSON to 400 MALFORMED_REQUEST.
 */
export async function readJsonBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (contentType !== "application/json") {
    throw unsupportedMediaTypeError();
  }

  try {
    return (await request.json()) as unknown;
  } catch {
    throw malformedRequestError();
  }
}
