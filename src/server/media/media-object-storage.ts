export type PresignedUpload = {
  url: string;
  method: "PUT";
  headers: Record<string, string>;
  expiresAt: Date;
};

export type PresignedDownload = {
  url: string;
  expiresAt: Date;
};

export type StoredObject = {
  body: Uint8Array;
  contentType: string | null;
  size: number;
};

export class MediaStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaStorageError";
  }
}

export class MediaStorageObjectNotFoundError extends MediaStorageError {
  constructor(message: string = "Stored media object was not found") {
    super(message);
    this.name = "MediaStorageObjectNotFoundError";
  }
}

export class MediaStorageObjectTooLargeError extends MediaStorageError {
  constructor(message: string = "Stored media object exceeded the allowed size") {
    super(message);
    this.name = "MediaStorageObjectTooLargeError";
  }
}

/**
 * Private object storage boundary for media. Routes never expose bucket URLs
 * directly; all reads/writes go through signed short-lived URLs or this
 * server-only adapter. Keys are opaque random paths under the private bucket.
 */
export interface MediaObjectStorage {
  createPresignedUploadUrl(params: {
    key: string;
    expiresInSeconds: number;
    now?: Date;
  }): Promise<PresignedUpload>;
  createPresignedDownloadUrl(params: {
    key: string;
    expiresInSeconds: number;
    cacheControl: string;
    now?: Date;
  }): Promise<PresignedDownload>;
  putObject(params: { key: string; body: Uint8Array; contentType: string }): Promise<void>;
  getObject(params: { key: string; maxBytes: number }): Promise<StoredObject>;
  deleteObject(params: { key: string }): Promise<void>;
}
