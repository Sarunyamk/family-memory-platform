import {
  MediaStorageError,
  MediaStorageObjectNotFoundError,
  MediaStorageObjectTooLargeError,
  type MediaObjectStorage,
  type PresignedDownload,
  type PresignedUpload,
  type StoredObject,
} from "./media-object-storage";
import {
  EMPTY_SHA256,
  encodeObjectKeyPath,
  presignAwsV4Url,
  sha256HexOfBytes,
  signAwsV4Headers,
} from "./r2-sigv4";

export type R2MediaStorageConfig = {
  accountId: string;
  bucketName: string;
  accessKeyId: string;
  secretAccessKey: string;
  endpoint?: string;
  region?: string;
};

const R2_SERVICE = "s3";

function normalizeEndpoint(config: R2MediaStorageConfig): {
  origin: string;
  host: string;
} {
  const endpoint = config.endpoint ?? `https://${config.accountId}.r2.cloudflarestorage.com`;
  const parsed = new URL(endpoint);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("R2 endpoint must use http(s)");
  }
  return { origin: parsed.origin, host: parsed.host };
}

function canonicalObjectPath(bucketName: string, key: string): string {
  const cleanKey = key.replace(/^\/+/, "");
  if (!cleanKey) throw new Error("Object key is required");
  return `/${encodeURIComponent(bucketName)}/${encodeObjectKeyPath(cleanKey)}`;
}

/**
 * Cloudflare R2 private-bucket adapter (S3-compatible HTTP API + SigV4).
 * No AWS SDK is required; operations fail closed with typed storage errors.
 */
export function createR2MediaObjectStorage(config: R2MediaStorageConfig): MediaObjectStorage {
  const { origin, host } = normalizeEndpoint(config);
  const region = config.region ?? "auto";

  function buildSignedFetch(params: {
    method: "GET" | "PUT" | "DELETE";
    key: string;
    body?: Uint8Array;
    contentType?: string;
  }): { url: string; headers: Record<string, string>; body?: Uint8Array } {
    const cleanKey = params.key.replace(/^\/+/, "");
    if (!cleanKey) throw new Error("Object key is required");
    const canonicalPath = canonicalObjectPath(config.bucketName, cleanKey);
    const payloadHash = params.body ? sha256HexOfBytes(params.body) : EMPTY_SHA256;
    const baseHeaders: Record<string, string> = {
      host,
      "x-amz-content-sha256": payloadHash,
    };
    if (params.contentType) baseHeaders["content-type"] = params.contentType;
    const signed = signAwsV4Headers({
      method: params.method,
      host,
      canonicalPath,
      headers: baseHeaders,
      payloadHash,
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      region,
      service: R2_SERVICE,
      now: new Date(),
    });
    return {
      url: `${origin}${canonicalPath}`,
      headers: signed.signedHeaders,
      body: params.body,
    };
  }

  return {
    async createPresignedUploadUrl(params): Promise<PresignedUpload> {
      const now = params.now ?? new Date();
      const cleanKey = params.key.replace(/^\/+/, "");
      const canonicalPath = canonicalObjectPath(config.bucketName, cleanKey);
      const relativeUrl = presignAwsV4Url({
        method: "PUT",
        host,
        canonicalPath,
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
        region,
        service: R2_SERVICE,
        expiresInSeconds: params.expiresInSeconds,
        now,
      });
      return {
        url: `${origin}${relativeUrl}`,
        method: "PUT",
        headers: {},
        expiresAt: new Date(now.getTime() + params.expiresInSeconds * 1000),
      };
    },

    async createPresignedDownloadUrl(params): Promise<PresignedDownload> {
      const now = params.now ?? new Date();
      const cleanKey = params.key.replace(/^\/+/, "");
      const canonicalPath = canonicalObjectPath(config.bucketName, cleanKey);
      const relativeUrl = presignAwsV4Url({
        method: "GET",
        host,
        canonicalPath,
        query: [["response-cache-control", params.cacheControl]],
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
        region,
        service: R2_SERVICE,
        expiresInSeconds: params.expiresInSeconds,
        now,
      });
      return {
        url: `${origin}${relativeUrl}`,
        expiresAt: new Date(now.getTime() + params.expiresInSeconds * 1000),
      };
    },

    async putObject(params): Promise<void> {
      const signed = buildSignedFetch({
        method: "PUT",
        key: params.key,
        body: params.body,
        contentType: params.contentType,
      });
      let response: Response;
      try {
        response = await fetch(signed.url, {
          method: "PUT",
          headers: signed.headers,
          body: Buffer.from(params.body),
        });
      } catch {
        throw new MediaStorageError("R2 putObject request failed");
      }
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw new MediaStorageError(`R2 putObject failed with status ${response.status}`);
      }
      await response.body?.cancel().catch(() => undefined);
    },

    async getObject(params): Promise<StoredObject> {
      const signed = buildSignedFetch({ method: "GET", key: params.key });
      let response: Response;
      try {
        response = await fetch(signed.url, {
          method: "GET",
          headers: signed.headers,
        });
      } catch {
        throw new MediaStorageError("R2 getObject request failed");
      }
      if (response.status === 404) {
        await response.body?.cancel().catch(() => undefined);
        throw new MediaStorageObjectNotFoundError();
      }
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw new MediaStorageError(`R2 getObject failed with status ${response.status}`);
      }
      const contentLengthRaw = response.headers.get("content-length");
      const contentLength = contentLengthRaw ? Number(contentLengthRaw) : Number.NaN;
      if (Number.isFinite(contentLength) && contentLength > params.maxBytes) {
        await response.body?.cancel().catch(() => undefined);
        throw new MediaStorageObjectTooLargeError();
      }
      if (!response.body) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.byteLength > params.maxBytes) throw new MediaStorageObjectTooLargeError();
        return {
          body: bytes,
          contentType: response.headers.get("content-type"),
          size: bytes.byteLength,
        };
      }
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        total += chunk.value.byteLength;
        if (total > params.maxBytes) {
          await reader.cancel().catch(() => undefined);
          throw new MediaStorageObjectTooLargeError();
        }
        chunks.push(chunk.value);
      }
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        merged.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return {
        body: merged,
        contentType: response.headers.get("content-type"),
        size: total,
      };
    },

    async deleteObject(params): Promise<void> {
      const signed = buildSignedFetch({ method: "DELETE", key: params.key });
      let response: Response;
      try {
        response = await fetch(signed.url, {
          method: "DELETE",
          headers: signed.headers,
        });
      } catch {
        throw new MediaStorageError("R2 deleteObject request failed");
      }
      await response.body?.cancel().catch(() => undefined);
      if (response.status === 404) return;
      if (!response.ok) {
        throw new MediaStorageError(`R2 deleteObject failed with status ${response.status}`);
      }
    },
  };
}
