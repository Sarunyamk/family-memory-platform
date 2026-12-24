import { createHmac, timingSafeEqual } from "node:crypto";
import type { z } from "zod";
import { getServerEnv } from "@/server/env";
import { invalidCursorError } from "./api-errors";

function sign(scope: string, payload: string): string {
  return createHmac("sha256", getServerEnv().BETTER_AUTH_SECRET)
    .update(`${scope}|${payload}`, "utf8")
    .digest("base64url");
}

export function encodeSignedCursor(scope: string, payload: unknown): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${encoded}.${sign(scope, encoded)}`;
}

export function decodeSignedCursor<T>(scope: string, value: string, schema: z.ZodType<T>): T {
  try {
    const parts = value.split(".");
    if (parts.length !== 2) throw new Error("Invalid cursor format");
    const [payload, signature] = parts;
    if (!payload || !signature) throw new Error("Invalid cursor format");
    const expected = Buffer.from(sign(scope, payload), "utf8");
    const actual = Buffer.from(signature, "utf8");
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      throw new Error("Invalid cursor signature");
    }
    const decoded: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const parsed = schema.safeParse(decoded);
    if (!parsed.success) throw new Error("Invalid cursor payload");
    return parsed.data;
  } catch {
    throw invalidCursorError();
  }
}
