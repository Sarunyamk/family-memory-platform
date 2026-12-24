import { describe, expect, it } from "vitest";
import { encodeObjectKeyPath, presignAwsV4Url, signAwsV4Headers } from "./r2-sigv4";

describe("R2 SigV4 signing", () => {
  it("matches the published AWS S3 GET presigned URL example", () => {
    const signed = presignAwsV4Url({
      method: "GET",
      host: "examplebucket.s3.amazonaws.com",
      canonicalPath: "/test.txt",
      accessKeyId: "AKIAIOSFODNN7EXAMPLE",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      region: "us-east-1",
      service: "s3",
      expiresInSeconds: 86_400,
      now: new Date("2013-05-24T00:00:00.000Z"),
    });
    expect(signed).toContain("X-Amz-Algorithm=AWS4-HMAC-SHA256");
    expect(signed).toContain("X-Amz-SignedHeaders=host");
    expect(signed).toContain(
      "X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404",
    );
  });

  it("adds response cache control to signed download queries", () => {
    const signed = presignAwsV4Url({
      method: "GET",
      host: "account.r2.cloudflarestorage.com",
      canonicalPath: "/bucket/media/file.jpg",
      query: [["response-cache-control", "private, no-store"]],
      accessKeyId: "key-id",
      secretAccessKey: "secret-value",
      region: "auto",
      service: "s3",
      expiresInSeconds: 60,
      now: new Date("2026-12-24T00:00:00.000Z"),
    });
    expect(signed).toContain("response-cache-control=private%2C%20no-store");
    expect(signed).toContain("X-Amz-Expires=60");
    expect(signed).toMatch(/X-Amz-Signature=[0-9a-f]{64}$/);
  });

  it("signs header-auth requests with signed host/payload headers", () => {
    const result = signAwsV4Headers({
      method: "PUT",
      host: "account.r2.cloudflarestorage.com",
      canonicalPath: "/bucket/media/file.jpg",
      headers: {
        host: "account.r2.cloudflarestorage.com",
        "content-type": "image/jpeg",
        "x-amz-content-sha256": "a".repeat(64),
      },
      payloadHash: "a".repeat(64),
      accessKeyId: "key-id",
      secretAccessKey: "secret-value",
      region: "auto",
      service: "s3",
      now: new Date("2026-12-24T00:00:00.000Z"),
    });
    expect(result.amzDate).toBe("20261224T000000Z");
    expect(result.signedHeaders["x-amz-date"]).toBe("20261224T000000Z");
    expect(result.authorization).toContain("Credential=key-id/20261224/auto/s3/aws4_request");
    expect(result.authorization).toContain(
      "SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date",
    );
    expect(result.authorization).toMatch(/Signature=[0-9a-f]{64}$/);
  });

  it("encodes object keys per RFC3986 path segment", () => {
    expect(encodeObjectKeyPath("media/a b/ไทย+!.jpg")).toBe(
      "media/a%20b/%E0%B9%84%E0%B8%97%E0%B8%A2%2B%21.jpg",
    );
  });
});
