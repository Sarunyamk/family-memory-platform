import { isUuid } from "@/lib/validation/is-uuid";
import { FAMILY_AUDIT_CONTENT } from "../constants/audit-content";
import type { AuditFilterValues } from "../types";
import { toAuditDateTimeIso } from "./to-audit-date-time-iso";

export type AuditFilterErrors = {
  familyId: string | null;
  from: string | null;
  to: string | null;
};

export type AuditFilterValidationResult = {
  filters: AuditFilterValues;
  errors: AuditFilterErrors;
  valid: boolean;
};

export function validateAuditFilterInputs(input: AuditFilterValues): AuditFilterValidationResult {
  const action = input.action.trim();
  const familyId = input.familyId.trim();
  const from = toAuditDateTimeIso(input.from);
  const to = toAuditDateTimeIso(input.to);
  const familyIdError =
    familyId.length > 0 && !isUuid(familyId) ? FAMILY_AUDIT_CONTENT.familyFilterError : null;
  const fromTimestamp = from.length > 0 ? Date.parse(from) : Number.NaN;
  const toTimestamp = to.length > 0 ? Date.parse(to) : Number.NaN;
  const fromInvalid = from.length > 0 && Number.isNaN(fromTimestamp);
  const toInvalid = to.length > 0 && Number.isNaN(toTimestamp);
  const fromError = fromInvalid ? FAMILY_AUDIT_CONTENT.dateFilterFormatError : null;
  const rangeInvalid =
    !fromInvalid && !toInvalid && from.length > 0 && to.length > 0 && fromTimestamp > toTimestamp;
  const toError = toInvalid
    ? FAMILY_AUDIT_CONTENT.dateFilterFormatError
    : rangeInvalid
      ? FAMILY_AUDIT_CONTENT.dateRangeOrderError
      : null;
  const errors = { familyId: familyIdError, from: fromError, to: toError };
  return {
    filters: { action, familyId, from, to },
    errors,
    valid: familyIdError === null && fromError === null && toError === null,
  };
}
