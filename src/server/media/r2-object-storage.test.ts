import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import {
  MediaStorageError,
  MediaStorageObjectNotFoundError,
  MediaStorageObjectTooLargeError,
} from "./media-object-storage";
import { createR2MediaObjectStorage } from "./r2-object-storage";

type RecordedRequest = {
  method: string;
  url: string;
  headers: IncomingMessage["headers"];
  body: Buffer;
};

async function withServer(
  handler: (req: RecordedRequest, res: ServerResponse) => void,
  test: (baseUrl: string, requests: RecordedRequest[]) => Promise<void>,
): Promise<void> {
  const requests: RecordedRequest[] = [];
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      const recorded: RecordedRequest = {
        method: req.method ?? "",
        url: req.url ?? "",
        headers: req.headers,
        body: Buffer.concat(chunks),
      };
      requests.push(recorded);
      handler(recorded, res);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected TCP address");
  try {
    await test(`http://127.0.0.1:${address.port}`, requests);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

const storageConfig = (baseUrl: string) => ({
  accountId: "test-account",
  bucketName: "private-media",
  accessKeyId: "test-access-key",
  secretAccessKey: "test-secret-key",
  endpoint: baseUrl,
  region: "auto",
});

afterEach(() => {
  // Each test owns its ephemeral server; nothing shared to clean up.
});

describe("R2 media object storage adapter", () => {
  it("presigns upload/download URLs and enforces cache-control and expiry", async () => {
    const storage = createR2MediaObjectStorage(storageConfig("https://r2.example.test"));
    const now = new Date("2026-12-24T00:00:00.000Z");
    const upload = await storage.createPresignedUploadUrl({
      key: "media/fam/id/primary.jpg",
      expiresInSeconds: 300,
      now,
    });
    expect(upload.method).toBe("PUT");
    expect(upload.expiresAt.toISOString()).toBe("2026-12-24T00:05:00.000Z");
    const uploadUrl = new URL(upload.url);
    expect(uploadUrl.origin).toBe("https://r2.example.test");
    expect(uploadUrl.pathname).toBe("/private-media/media/fam/id/primary.jpg");
    expect(uploadUrl.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(uploadUrl.searchParams.get("X-Amz-SignedHeaders")).toBe("host");
    expect(uploadUrl.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);

    const download = await storage.createPresignedDownloadUrl({
      key: "media/fam/id/thumbnail.jpg",
      expiresInSeconds: 60,
      cacheControl: "private, no-store",
      now,
    });
    expect(download.expiresAt.toISOString()).toBe("2026-12-24T00:01:00.000Z");
    const downloadUrl = new URL(download.url);
    expect(downloadUrl.searchParams.get("response-cache-control")).toBe("private, no-store");
    expect(downloadUrl.searchParams.get("X-Amz-Expires")).toBe("60");
  });

  it("PUT/GET/DELETE sign requests and stream bounded bodies", async () => {
    let mode: "ok" | "missing" | "too-large" | "fail" | "stream-too-large" = "ok";
    await withServer(
      (req, res) => {
        if (req.method === "PUT") {
          if (mode === "fail") {
            res.writeHead(500).end();
            return;
          }
          res.writeHead(200).end();
          return;
        }
        if (req.method === "GET") {
          if (mode === "missing") {
            res.writeHead(404).end();
            return;
          }
          if (mode === "too-large") {
            res.writeHead(200, { "content-length": "100", "content-type": "image/jpeg" });
            res.end(Buffer.alloc(100));
            return;
          }
          if (mode === "stream-too-large") {
            res.writeHead(200, { "content-type": "image/jpeg" });
            res.write(Buffer.alloc(8));
            res.end(Buffer.alloc(8));
            return;
          }
          res.writeHead(200, { "content-type": "image/jpeg", "content-length": "4" });
          res.end(Buffer.from([1, 2, 3, 4]));
          return;
        }
        if (req.method === "DELETE") {
          res.writeHead(204).end();
          return;
        }
        res.writeHead(405).end();
      },
      async (baseUrl, requests) => {
        const storage = createR2MediaObjectStorage(storageConfig(baseUrl));
        await storage.putObject({
          key: "media/fam/id/primary.jpg",
          body: Buffer.from([9, 8, 7]),
          contentType: "image/jpeg",
        });
        expect(requests[0]?.method).toBe("PUT");
        expect(requests[0]?.url).toBe("/private-media/media/fam/id/primary.jpg");
        expect(requests[0]?.body).toEqual(Buffer.from([9, 8, 7]));
        expect(requests[0]?.headers.authorization).toContain("AWS4-HMAC-SHA256");
        expect(requests[0]?.headers["x-amz-content-sha256"]).toMatch(/^[0-9a-f]{64}$/);
        expect(requests[0]?.headers["content-type"]).toBe("image/jpeg");

        const object = await storage.getObject({
          key: "media/fam/id/primary.jpg",
          maxBytes: 10,
        });
        expect(object.body).toEqual(new Uint8Array([1, 2, 3, 4]));
        expect(object.contentType).toBe("image/jpeg");
        expect(object.size).toBe(4);

        await storage.deleteObject({ key: "media/fam/id/primary.jpg" });
        expect(requests.at(-1)?.method).toBe("DELETE");

        mode = "missing";
        await expect(
          storage.getObject({ key: "media/fam/id/missing.jpg", maxBytes: 10 }),
        ).rejects.toBeInstanceOf(MediaStorageObjectNotFoundError);

        mode = "too-large";
        await expect(
          storage.getObject({ key: "media/fam/id/big.jpg", maxBytes: 10 }),
        ).rejects.toBeInstanceOf(MediaStorageObjectTooLargeError);

        mode = "stream-too-large";
        await expect(
          storage.getObject({ key: "media/fam/id/big.jpg", maxBytes: 10 }),
        ).rejects.toBeInstanceOf(MediaStorageObjectTooLargeError);

        mode = "fail";
        await expect(
          storage.putObject({
            key: "media/fam/id/fail.jpg",
            body: new Uint8Array([1]),
            contentType: "image/jpeg",
          }),
        ).rejects.toBeInstanceOf(MediaStorageError);
      },
    );
  });

  it("treats 404 DELETE as idempotent success and rejects invalid keys", async () => {
    await withServer(
      (req, res) => {
        if (req.method === "DELETE") {
          res.writeHead(404).end();
          return;
        }
        res.writeHead(204).end();
      },
      async (baseUrl) => {
        const storage = createR2MediaObjectStorage(storageConfig(baseUrl));
        await expect(storage.deleteObject({ key: "missing" })).resolves.toBeUndefined();
      },
    );
    const storage = createR2MediaObjectStorage(storageConfig("https://r2.example.test"));
    await expect(
      storage.putObject({ key: "", body: new Uint8Array([1]), contentType: "image/jpeg" }),
    ).rejects.toThrow("Object key is required");
  });
});
