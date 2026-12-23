const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export type OriginCheckInput = {
  method: string;
  origin: string | null;
  referer: string | null;
  allowedOrigins: readonly string[];
};

function normalizeOrigin(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function isSafeAuthMethod(method: string): boolean {
  return SAFE_METHODS.has(method.toUpperCase());
}

export function isAllowedAuthOrigin({
  method,
  origin,
  referer,
  allowedOrigins,
}: OriginCheckInput): boolean {
  if (isSafeAuthMethod(method)) return true;

  const refererOrigin = referer ? normalizeOrigin(referer) : null;
  const requestOrigin = origin ? normalizeOrigin(origin) : refererOrigin;
  if (!requestOrigin) return false;

  return allowedOrigins.some((allowed) => normalizeOrigin(allowed) === requestOrigin);
}

export function invalidOriginResponse(): Response {
  return Response.json(
    { code: "INVALID_ORIGIN", message: "Invalid origin" },
    {
      status: 403,
      headers: {
        "cache-control": "no-store",
      },
    },
  );
}

export function publicSignUpDisabledResponse(): Response {
  return Response.json(
    { code: "NOT_FOUND", message: "Not found" },
    {
      status: 404,
      headers: {
        "cache-control": "no-store",
      },
    },
  );
}
