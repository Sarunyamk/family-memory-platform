import type { ApiFieldError } from "@/lib/api/api-envelope";

/** Maps server fieldErrors to the first code per field. */
export function mapFieldErrors(
  fieldErrors: readonly ApiFieldError[] | undefined,
): Record<string, string> {
  const mapped: Record<string, string> = {};
  for (const entry of fieldErrors ?? []) {
    mapped[entry.field] ??= entry.code;
  }
  return mapped;
}
