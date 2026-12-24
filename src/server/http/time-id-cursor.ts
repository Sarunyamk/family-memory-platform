import { createHmac, timingSafeEqual } from "node:crypto";
import { isUuid } from "@/lib/validation/is-uuid";
import { getServerEnv } from "@/server/env";
import { invalidCursorError } from "./api-errors";

export type TimeIdCursor = {
  createdAt: Date;
  id: string;
};

function sign(scope: string, payload: string): string {
  return createHmac("sha256", getServerEnv().BETTER_AUTH_SECRET)
    .update(`${scope}|${payload}`, "utf8")
    .digest("base64url");
}

export function encodeTimeIdCursor(scope: string, cursor: TimeIdCursor): string {
  const payload = Buffer.from(
    JSON.stringify([cursor.createdAt.toISOString(), cursor.id]),
    "utf8",
  ).toString("base64url");
  return `${payload}.${sign(scope, payload)}`;
}

export function decodeTimeIdCursor(scope: string, value: string): TimeIdCursor {
  try {
    const [payload, signature] = value.split(".");
    if (!payload || !signature) throw new Error("Invalid cursor format");
    const expected = Buffer.from(sign(scope, payload), "utf8");
    const actual = Buffer.from(signature, "utf8");
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      throw new Error("Invalid cursor signature");
    }
    const decoded = Buffer.from(payload, "base64url").toString("utf8");
    const parsed: unknown = JSON.parse(decoded);
    if (!Array.isArray(parsed) || parsed.length !== 2) throw new Error("Invalid cursor shape");
    const [iso, id] = parsed as [unknown, unknown];
    if (typeof iso !== "string" || typeof id !== "string" || !isUuid(id)) {
      throw new Error("Invalid cursor values");
    }
    const createdAt = new Date(iso);
    if (Number.isNaN(createdAt.getTime())) throw new Error("Invalid cursor date");
    return { createdAt, id };
  } catch {
    throw invalidCursorError();
  }
}
