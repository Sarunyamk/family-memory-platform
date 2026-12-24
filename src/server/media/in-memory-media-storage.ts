import {
  MediaStorageObjectNotFoundError,
  MediaStorageObjectTooLargeError,
  type MediaObjectStorage,
  type PresignedDownload,
  type PresignedUpload,
  type StoredObject,
} from "./media-object-storage";

type StoredEntry = { body: Uint8Array; contentType: string | null };

const FAKE_ORIGIN = "https://media-test.invalid";

/**
 * Deterministic in-memory storage adapter for unit/integration tests. It never
 * talks to R2; URLs are opaque test tokens that map back to object keys.
 */
export class InMemoryMediaObjectStorage implements MediaObjectStorage {
  readonly objects = new Map<string, StoredEntry>();

  constructor(private readonly now: () => Date = () => new Date()) {}

  private encodeUrl(key: string, query: string): string {
    return `${FAKE_ORIGIN}/${encodeURIComponent(key)}?${query}`;
  }

  private keyFromUrl(url: string): string {
    const parsed = new URL(url);
    if (parsed.origin !== FAKE_ORIGIN) throw new Error("Unexpected test media URL origin");
    return decodeURIComponent(parsed.pathname.slice(1));
  }

  async createPresignedUploadUrl(params: {
    key: string;
    expiresInSeconds: number;
    now?: Date;
  }): Promise<PresignedUpload> {
    const now = params.now ?? this.now();
    return {
      url: this.encodeUrl(
        params.key,
        `X-Amz-Expires=${params.expiresInSeconds}&X-Amz-Signature=test`,
      ),
      method: "PUT",
      headers: {},
      expiresAt: new Date(now.getTime() + params.expiresInSeconds * 1000),
    };
  }

  async createPresignedDownloadUrl(params: {
    key: string;
    expiresInSeconds: number;
    cacheControl: string;
    now?: Date;
  }): Promise<PresignedDownload> {
    const now = params.now ?? this.now();
    const query = [
      `response-cache-control=${encodeURIComponent(params.cacheControl)}`,
      `X-Amz-Expires=${params.expiresInSeconds}`,
      "X-Amz-Signature=test",
    ].join("&");
    return {
      url: this.encodeUrl(params.key, query),
      expiresAt: new Date(now.getTime() + params.expiresInSeconds * 1000),
    };
  }

  async putObject(params: { key: string; body: Uint8Array; contentType: string }): Promise<void> {
    this.objects.set(params.key, {
      body: new Uint8Array(params.body),
      contentType: params.contentType,
    });
  }

  async getObject(params: { key: string; maxBytes: number }): Promise<StoredObject> {
    const entry = this.objects.get(params.key);
    if (!entry) throw new MediaStorageObjectNotFoundError();
    if (entry.body.byteLength > params.maxBytes) throw new MediaStorageObjectTooLargeError();
    return {
      body: new Uint8Array(entry.body),
      contentType: entry.contentType,
      size: entry.body.byteLength,
    };
  }

  async deleteObject(params: { key: string }): Promise<void> {
    this.objects.delete(params.key);
  }

  /** Test helper simulating the client upload to a presigned PUT URL. */
  putAtUploadUrl(url: string, body: Uint8Array, contentType = "application/octet-stream"): string {
    const key = this.keyFromUrl(url);
    this.objects.set(key, { body: new Uint8Array(body), contentType });
    return key;
  }

  /** Test helper extracting an object key from a signed download URL. */
  keyFromDownloadUrl(url: string): string {
    return this.keyFromUrl(url);
  }
}
