import type { AuditFilterValues } from "../types";
import { validateAuditFilterInputs } from "./validate-audit-filter-inputs";

const EMPTY_FILTERS: AuditFilterValues = { action: "", familyId: "", from: "", to: "" };

export type AuditFilterSearchParseResult = {
  filters: AuditFilterValues;
  invalid: boolean;
};

function readFirstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export function parseAuditFilterSearchParams(
  searchParams: Record<string, string | string[] | undefined>,
  options: { allowFamilyId: boolean; timeZone: string },
): AuditFilterSearchParseResult {
  const candidate: AuditFilterValues = {
    action: readFirstValue(searchParams.action),
    familyId: options.allowFamilyId ? readFirstValue(searchParams.familyId) : "",
    from: readFirstValue(searchParams.from),
    to: readFirstValue(searchParams.to),
  };
  const result = validateAuditFilterInputs(candidate, options.timeZone);
  if (!result.valid || result.filters.action.length > 100) {
    return { filters: EMPTY_FILTERS, invalid: true };
  }
  return { filters: result.filters, invalid: false };
}
