import type { ApiErrorPayload } from "@/lib/api/api-envelope";

export function formatApiErrorNotice(error: ApiErrorPayload): string {
  if (typeof error.retryAfterSeconds === "number" && error.retryAfterSeconds > 0) {
    return `${error.message} (ลองใหม่อีกครั้งใน ${Math.ceil(error.retryAfterSeconds)} วินาที)`;
  }
  return error.message;
}
