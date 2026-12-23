import { isUuid } from "@/lib/validation/is-uuid";
import { invalidCursorError } from "./api-errors";

export type TimeIdCursor = {
  createdAt: Date;
  id: string;
};

export function encodeTimeIdCursor(cursor: TimeIdCursor): string {
  return Buffer.from(JSON.stringify([cursor.createdAt.toISOString(), cursor.id]), "utf8").toString(
    "base64url",
  );
}

export function decodeTimeIdCursor(value: string): TimeIdCursor {
  try {
    const decoded = Buffer.from(value, "base64url").toString("utf8");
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
