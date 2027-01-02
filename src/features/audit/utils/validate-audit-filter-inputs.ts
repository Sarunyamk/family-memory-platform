import { isUuid } from "@/lib/validation/is-uuid";
import { FAMILY_AUDIT_CONTENT } from "../constants/audit-content";
import type { AuditFilterValues } from "../types";
import { toAuditDateTimeIso } from "./to-audit-date-time-iso";

const NORMALIZED_ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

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

export function validateAuditFilterInputs(
  input: AuditFilterValues,
  timeZone: string,
): AuditFilterValidationResult {
  const action = input.action.trim();
  const familyId = input.familyId.trim();
  const from = toAuditDateTimeIso(input.from, timeZone);
  const to = toAuditDateTimeIso(input.to, timeZone);
  const familyIdError =
    familyId.length > 0 && !isUuid(familyId) ? FAMILY_AUDIT_CONTENT.familyFilterError : null;
  const fromInvalid = from.length > 0 && !NORMALIZED_ISO_PATTERN.test(from);
  const toInvalid = to.length > 0 && !NORMALIZED_ISO_PATTERN.test(to);
  const fromError = fromInvalid ? FAMILY_AUDIT_CONTENT.dateFilterFormatError : null;
  const rangeInvalid =
    !fromInvalid &&
    !toInvalid &&
    from.length > 0 &&
    to.length > 0 &&
    Date.parse(from) > Date.parse(to);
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
