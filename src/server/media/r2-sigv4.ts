import { createHash, createHmac } from "node:crypto";

export type AwsV4SignParams = {
  method: string;
  host: string;
  canonicalPath: string;
  query?: readonly (readonly [string, string])[];
  headers: Record<string, string>;
  payloadHash: string;
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  service: string;
  now: Date;
};

export type AwsV4SignedRequest = {
  authorization: string;
  amzDate: string;
  signedHeaders: Record<string, string>;
};

export type AwsV4PresignParams = {
  method: string;
  host: string;
  canonicalPath: string;
  query?: readonly (readonly [string, string])[];
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  service: string;
  expiresInSeconds: number;
  now: Date;
};

function sha256Hex(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function hmacSha256(key: string | Buffer, value: string): Buffer {
  return createHmac("sha256", key).update(value, "utf8").digest();
}

export function uriEncodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => {
    return `%${char.charCodeAt(0).toString(16).toUpperCase()}`;
  });
}

export function encodeObjectKeyPath(key: string): string {
  return key
    .split("/")
    .map((segment) => uriEncodeRfc3986(segment))
    .join("/");
}

function formatAmzDate(now: Date): { amzDate: string; dateStamp: string } {
  const iso = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return { amzDate: iso, dateStamp: iso.slice(0, 8) };
}

function normalizeHeaderValue(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function buildCanonicalQuery(query: readonly (readonly [string, string])[]): string {
  return query
    .map(([key, value]) => [uriEncodeRfc3986(key), uriEncodeRfc3986(value)] as const)
    .sort(([keyA, valueA], [keyB, valueB]) => {
      if (keyA !== keyB) return keyA < keyB ? -1 : 1;
      if (valueA === valueB) return 0;
      return valueA < valueB ? -1 : 1;
    })
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
}

function deriveSigningKey(params: {
  secretAccessKey: string;
  dateStamp: string;
  region: string;
  service: string;
}): Buffer {
  const dateKey = hmacSha256(`AWS4${params.secretAccessKey}`, params.dateStamp);
  const regionKey = hmacSha256(dateKey, params.region);
  const serviceKey = hmacSha256(regionKey, params.service);
  return hmacSha256(serviceKey, "aws4_request");
}

function buildSignature(params: {
  method: string;
  canonicalPath: string;
  canonicalQuery: string;
  canonicalHeaders: string;
  signedHeaderNames: string;
  payloadHash: string;
  amzDate: string;
  dateStamp: string;
  region: string;
  service: string;
  secretAccessKey: string;
}): string {
  const canonicalRequest = [
    params.method.toUpperCase(),
    params.canonicalPath,
    params.canonicalQuery,
    params.canonicalHeaders,
    params.signedHeaderNames,
    params.payloadHash,
  ].join("\n");
  const scope = `${params.dateStamp}/${params.region}/${params.service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    params.amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join("\n");
  const signingKey = deriveSigningKey({
    secretAccessKey: params.secretAccessKey,
    dateStamp: params.dateStamp,
    region: params.region,
    service: params.service,
  });
  return createHmac("sha256", signingKey).update(stringToSign, "utf8").digest("hex");
}

/**
 * Signs a single S3/R2 request with AWS Signature Version 4 header auth.
 * The caller supplies every header that must be signed (at minimum host,
 * x-amz-content-sha256, and x-amz-date).
 */
export function signAwsV4Headers(params: AwsV4SignParams): AwsV4SignedRequest {
  const { amzDate, dateStamp } = formatAmzDate(params.now);
  const headers: Record<string, string> = {};
  for (const [key, value] of Object.entries(params.headers)) {
    headers[key.toLowerCase()] = normalizeHeaderValue(value);
  }
  headers["x-amz-date"] = amzDate;
  const sortedNames = Object.keys(headers).sort();
  const canonicalHeaders = sortedNames.map((name) => `${name}:${headers[name]}\n`).join("");
  const signedHeaderNames = sortedNames.join(";");
  const canonicalQuery = buildCanonicalQuery(params.query ?? []);
  const scope = `${dateStamp}/${params.region}/${params.service}/aws4_request`;
  const signature = buildSignature({
    method: params.method,
    canonicalPath: params.canonicalPath,
    canonicalQuery,
    canonicalHeaders,
    signedHeaderNames,
    payloadHash: params.payloadHash,
    amzDate,
    dateStamp,
    region: params.region,
    service: params.service,
    secretAccessKey: params.secretAccessKey,
  });
  headers.authorization = [
    "AWS4-HMAC-SHA256",
    `Credential=${params.accessKeyId}/${scope}`,
    `SignedHeaders=${signedHeaderNames}`,
    `Signature=${signature}`,
  ].join(", ");
  return { authorization: headers.authorization, amzDate, signedHeaders: headers };
}

/**
 * Builds a query-string AWS SigV4 presigned URL. Only the host header is
 * signed; object keys remain opaque and are encoded per path segment.
 */
export function presignAwsV4Url(params: AwsV4PresignParams): string {
  if (!Number.isInteger(params.expiresInSeconds) || params.expiresInSeconds < 1) {
    throw new Error("Presigned URL expiry must be a positive integer");
  }
  const { amzDate, dateStamp } = formatAmzDate(params.now);
  const scope = `${dateStamp}/${params.region}/${params.service}/aws4_request`;
  const canonicalHeaders = `host:${params.host}\n`;
  const signedHeaderNames = "host";
  const query: Array<readonly [string, string]> = [
    ...(params.query ?? []),
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${params.accessKeyId}/${scope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(params.expiresInSeconds)],
    ["X-Amz-SignedHeaders", signedHeaderNames],
  ];
  const canonicalQuery = buildCanonicalQuery(query);
  const signature = buildSignature({
    method: params.method,
    canonicalPath: params.canonicalPath,
    canonicalQuery,
    canonicalHeaders,
    signedHeaderNames,
    payloadHash: "UNSIGNED-PAYLOAD",
    amzDate,
    dateStamp,
    region: params.region,
    service: params.service,
    secretAccessKey: params.secretAccessKey,
  });
  return `${params.canonicalPath}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

export function sha256HexOfBytes(bytes: Uint8Array): string {
  return sha256Hex(bytes);
}

export const EMPTY_SHA256 = sha256Hex("");
