import { serviceUnavailableError } from "@/server/http/api-errors";
import { getServerEnv } from "@/server/env";
import type { MediaObjectStorage } from "./media-object-storage";
import { createR2MediaObjectStorage } from "./r2-object-storage";

let cachedStorage: MediaObjectStorage | null = null;
let overrideStorage: MediaObjectStorage | null = null;

/**
 * Returns the configured private R2 storage adapter or throws a generic 503
 * ApiError when credentials are absent. Missing variable names are never
 * exposed in the error response.
 */
export function getMediaObjectStorage(): MediaObjectStorage {
  if (overrideStorage) return overrideStorage;
  if (cachedStorage) return cachedStorage;

  const env = getServerEnv();
  if (
    !env.R2_ACCOUNT_ID ||
    !env.R2_BUCKET_NAME ||
    !env.R2_ACCESS_KEY_ID ||
    !env.R2_SECRET_ACCESS_KEY
  ) {
    throw serviceUnavailableError();
  }
  cachedStorage = createR2MediaObjectStorage({
    accountId: env.R2_ACCOUNT_ID,
    bucketName: env.R2_BUCKET_NAME,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  });
  return cachedStorage;
}

export function setMediaObjectStorageForTests(storage: MediaObjectStorage): void {
  overrideStorage = storage;
  cachedStorage = null;
}

export function resetMediaObjectStorageProvider(): void {
  overrideStorage = null;
  cachedStorage = null;
}
