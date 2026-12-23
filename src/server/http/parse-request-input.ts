import type { z } from "zod";
import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import { ApiError, type ApiFieldError } from "./api-error";

function mapIssueCode(code: string): string {
  switch (code) {
    case "too_small":
    case "too_big":
      return "INVALID_LENGTH";
    case "invalid_format":
    case "invalid_string":
      return "INVALID_FORMAT";
    case "unrecognized_keys":
      return "UNKNOWN_FIELD";
    case "invalid_type":
      return "INVALID_TYPE";
    default:
      return "INVALID_VALUE";
  }
}

function fieldErrorsFromIssues(issues: z.core.$ZodIssue[]): ApiFieldError[] {
  const fieldErrors: ApiFieldError[] = [];
  for (const issue of issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) {
        fieldErrors.push({ field: key, code: "UNKNOWN_FIELD" });
      }
      continue;
    }
    fieldErrors.push({
      field: issue.path.join(".") || "body",
      code: mapIssueCode(issue.code),
    });
  }
  return fieldErrors;
}

export function parseRequestInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new ApiError({
      status: 422,
      code: API_ERROR_CODES.validationFailed,
      message: API_ERROR_MESSAGES.validationFailed,
      fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
    });
  }
  return parsed.data;
}
