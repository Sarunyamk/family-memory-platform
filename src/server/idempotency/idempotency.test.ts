import { describe, expect, it } from "vitest";
import { IDEMPOTENCY_POLICY } from "@/domain/constants/idempotency";
import { canonicalizeJson } from "./canonical-json";
import { computeIdempotencyRequestHash, hashIdempotencyKey } from "./idempotency-hash";
import { readIdempotencyKey } from "./idempotency-key";

describe("idempotency primitives", () => {
  it("canonicalizes JSON deterministically independent of key order", () => {
    expect(canonicalizeJson({ b: 1, a: 2 })).toBe('{"a":2,"b":1}');
    expect(canonicalizeJson({ a: 2, b: 1 })).toBe(canonicalizeJson({ b: 1, a: 2 }));
    expect(canonicalizeJson({ list: [{ z: 1, a: 2 }, null, "x"] })).toBe(
      '{"list":[{"a":2,"z":1},null,"x"]}',
    );
    expect(canonicalizeJson(undefined)).toBe("null");
    expect(() => canonicalizeJson(Number.NaN)).toThrow();
  });

  it("hashes request identity with action, target context, and canonical payload", () => {
    const base = { action: "families.create", payload: { name: "บ้าน", timezone: "Asia/Bangkok" } };
    const h1 = computeIdempotencyRequestHash(base);
    const h2 = computeIdempotencyRequestHash({
      action: "families.create",
      payload: { timezone: "Asia/Bangkok", name: "บ้าน" },
    });
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[0-9a-f]{64}$/);
    expect(computeIdempotencyRequestHash({ ...base, payload: { name: "อื่น" } })).not.toBe(h1);
    expect(computeIdempotencyRequestHash({ ...base, action: "families.update" })).not.toBe(h1);
    expect(computeIdempotencyRequestHash({ ...base, targetContext: "family-1" })).not.toBe(h1);
    expect(hashIdempotencyKey("a".repeat(22))).toBe(hashIdempotencyKey("a".repeat(22)));
    expect(hashIdempotencyKey("a".repeat(22))).not.toBe(hashIdempotencyKey("b".repeat(22)));
  });

  it("validates Idempotency-Key header presence and format", () => {
    const valid = "a".repeat(22);
    expect(
      readIdempotencyKey(
        new Request("http://localhost/api/test", { headers: { "Idempotency-Key": valid } }),
        true,
      ),
    ).toBe(valid);
    expect(readIdempotencyKey(new Request("http://localhost/api/test"), false)).toBeNull();
    try {
      readIdempotencyKey(new Request("http://localhost/api/test"), true);
      throw new Error("expected required key error");
    } catch (error) {
      expect(error).toMatchObject({ code: "IDEMPOTENCY_KEY_REQUIRED", status: 400 });
    }
    try {
      readIdempotencyKey(
        new Request("http://localhost/api/test", { headers: { "Idempotency-Key": "short" } }),
        false,
      );
      throw new Error("expected invalid key error");
    } catch (error) {
      expect(error).toMatchObject({ code: "INVALID_IDEMPOTENCY_KEY", status: 400 });
    }
    expect(IDEMPOTENCY_POLICY.ttlMs.K1).toBe(24 * 60 * 60 * 1000);
    expect(IDEMPOTENCY_POLICY.ttlMs.K2).toBe(7 * 24 * 60 * 60 * 1000);
  });
});
