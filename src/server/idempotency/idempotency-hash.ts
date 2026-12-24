import { createHash } from "node:crypto";
import { canonicalizeJson } from "./canonical-json";

export function hashIdempotencyKey(key: string): string {
  return createHash("sha256").update(key, "utf8").digest("hex");
}

export function computeIdempotencyRequestHash(params: {
  action: string;
  payload: unknown;
  targetContext?: string;
}): string {
  const canonical = canonicalizeJson({
    action: params.action,
    targetContext: params.targetContext ?? null,
    payload: params.payload ?? null,
  });
  return createHash("sha256").update(canonical, "utf8").digest("hex");
}
