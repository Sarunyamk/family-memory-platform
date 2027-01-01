import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import { ApiError, type ApiFieldError } from "./api-error";

export function malformedRequestError(): ApiError {
  return new ApiError({
    status: 400,
    code: API_ERROR_CODES.malformedRequest,
    message: API_ERROR_MESSAGES.malformedRequest,
  });
}

export function unsupportedMediaTypeError(
  message: string = API_ERROR_MESSAGES.unsupportedMediaType,
): ApiError {
  return new ApiError({
    status: 415,
    code: API_ERROR_CODES.unsupportedMediaType,
    message,
  });
}

export function inputTooLargeError(message: string = API_ERROR_MESSAGES.inputTooLarge): ApiError {
  return new ApiError({
    status: 413,
    code: API_ERROR_CODES.inputTooLarge,
    message,
  });
}

export function unauthenticatedError(): ApiError {
  return new ApiError({
    status: 401,
    code: API_ERROR_CODES.unauthenticated,
    message: API_ERROR_MESSAGES.unauthenticated,
  });
}

export function forbiddenError(): ApiError {
  return new ApiError({
    status: 403,
    code: API_ERROR_CODES.actionForbidden,
    message: API_ERROR_MESSAGES.actionForbidden,
  });
}

export function reauthRequiredError(): ApiError {
  return new ApiError({
    status: 403,
    code: API_ERROR_CODES.reauthRequired,
    message: API_ERROR_MESSAGES.reauthRequired,
  });
}

export function notFoundOrNoAccessError(): ApiError {
  return new ApiError({
    status: 404,
    code: API_ERROR_CODES.notFoundOrNoAccess,
    message: API_ERROR_MESSAGES.notFoundOrNoAccess,
  });
}

export function invitationInvalidError(): ApiError {
  return new ApiError({
    status: 400,
    code: API_ERROR_CODES.inviteInvalid,
    message: API_ERROR_MESSAGES.inviteInvalid,
  });
}

export function recoveryInvalidError(): ApiError {
  return new ApiError({
    status: 400,
    code: API_ERROR_CODES.recoveryInvalid,
    message: API_ERROR_MESSAGES.recoveryInvalid,
  });
}

export function validationFailedError(
  fieldErrors: ApiFieldError[],
  message: string = API_ERROR_MESSAGES.validationFailed,
): ApiError {
  return new ApiError({
    status: 422,
    code: API_ERROR_CODES.validationFailed,
    message,
    fieldErrors,
  });
}

export function rateLimitedError(retryAfterSeconds: number): ApiError {
  return new ApiError({
    status: 429,
    code: API_ERROR_CODES.rateLimited,
    message: API_ERROR_MESSAGES.rateLimited,
    retryAfterSeconds,
  });
}

export function stateConflictError(message: string = API_ERROR_MESSAGES.stateConflict): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.stateConflict,
    message,
  });
}

export function usernameTakenError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.usernameTaken,
    message: API_ERROR_MESSAGES.usernameTaken,
  });
}

export function privacyRequestOpenError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.privacyRequestOpen,
    message: API_ERROR_MESSAGES.privacyRequestOpen,
  });
}

function conflictError(code: string, message: string): ApiError {
  return new ApiError({ status: 409, code, message });
}

export function revisionConflictError(): ApiError {
  return conflictError(API_ERROR_CODES.revisionConflict, API_ERROR_MESSAGES.revisionConflict);
}

export function lastFamilyOwnerError(): ApiError {
  return conflictError(API_ERROR_CODES.lastFamilyOwner, API_ERROR_MESSAGES.lastFamilyOwner);
}

export function lastFamilyMembershipError(): ApiError {
  return conflictError(
    API_ERROR_CODES.lastFamilyMembership,
    API_ERROR_MESSAGES.lastFamilyMembership,
  );
}

export function lastActiveSuperAdminError(): ApiError {
  return conflictError(
    API_ERROR_CODES.lastActiveSuperAdmin,
    API_ERROR_MESSAGES.lastActiveSuperAdmin,
  );
}

export function lastGroupOwnerError(): ApiError {
  return conflictError(API_ERROR_CODES.lastGroupOwner, API_ERROR_MESSAGES.lastGroupOwner);
}

export function familyCreationNotAllowedError(): ApiError {
  return new ApiError({
    status: 403,
    code: API_ERROR_CODES.familyCreationNotAllowed,
    message: API_ERROR_MESSAGES.familyCreationNotAllowed,
  });
}

export function groupInUseError(): ApiError {
  return conflictError(API_ERROR_CODES.groupInUse, API_ERROR_MESSAGES.groupInUse);
}

export function invalidCursorError(): ApiError {
  return new ApiError({
    status: 400,
    code: API_ERROR_CODES.invalidCursor,
    message: API_ERROR_MESSAGES.invalidCursor,
  });
}

export function idempotencyKeyRequiredError(): ApiError {
  return new ApiError({
    status: 400,
    code: API_ERROR_CODES.idempotencyKeyRequired,
    message: API_ERROR_MESSAGES.idempotencyKeyRequired,
  });
}

export function invalidIdempotencyKeyError(): ApiError {
  return new ApiError({
    status: 400,
    code: API_ERROR_CODES.invalidIdempotencyKey,
    message: API_ERROR_MESSAGES.invalidIdempotencyKey,
  });
}

export function idempotencyKeyReusedError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.idempotencyKeyReused,
    message: API_ERROR_MESSAGES.idempotencyKeyReused,
  });
}

export function idempotencyInProgressError(retryAfterSeconds: number): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.idempotencyInProgress,
    message: API_ERROR_MESSAGES.idempotencyInProgress,
    retryAfterSeconds,
  });
}

export function invalidCredentialsError(): ApiError {
  return new ApiError({
    status: 401,
    code: API_ERROR_CODES.invalidCredentials,
    message: API_ERROR_MESSAGES.invalidCredentials,
  });
}

export function notFoundError(): ApiError {
  return new ApiError({
    status: 404,
    code: API_ERROR_CODES.notFound,
    message: API_ERROR_MESSAGES.notFound,
  });
}

export function sourceNotReadyError(message: string = API_ERROR_MESSAGES.sourceNotReady): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.sourceNotReady,
    message,
  });
}

export function consentHoldError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.consentHold,
    message: API_ERROR_MESSAGES.consentHold,
  });
}

export function serviceUnavailableError(
  message: string = API_ERROR_MESSAGES.serviceUnavailable,
): ApiError {
  return new ApiError({
    status: 503,
    code: API_ERROR_CODES.serviceUnavailable,
    message,
  });
}

export function storageFullError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.storageFull,
    message: API_ERROR_MESSAGES.storageFull,
  });
}

export function mediaCapReachedError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.mediaCapReached,
    message: API_ERROR_MESSAGES.mediaCapReached,
  });
}

export function quotaCountFullError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.quotaCountFull,
    message: API_ERROR_MESSAGES.quotaCountFull,
  });
}

export function quotaRequestPendingError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.quotaRequestPending,
    message: API_ERROR_MESSAGES.quotaRequestPending,
  });
}

export function storageCapExceededError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.storageCapExceeded,
    message: API_ERROR_MESSAGES.storageCapExceeded,
  });
}

export function duplicateNicknameConfirmRequiredError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.duplicateNicknameConfirmRequired,
    message: API_ERROR_MESSAGES.duplicateNicknameConfirmRequired,
  });
}

export function confirmRequiredError(
  details?: Record<string, unknown>,
  message: string = API_ERROR_MESSAGES.confirmRequired,
): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.confirmRequired,
    message,
    ...(details ? { details } : {}),
  });
}

export function memberIsTreeRootError(
  references: Array<{ scope: "family"; familyId: string } | { scope: "group"; groupId: string }>,
): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.memberIsTreeRoot,
    message: API_ERROR_MESSAGES.memberIsTreeRoot,
    details: { references },
  });
}

export function memoryArchivedError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.memoryArchived,
    message: API_ERROR_MESSAGES.memoryArchived,
  });
}

export function boardArchivedError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.boardArchived,
    message: API_ERROR_MESSAGES.boardArchived,
  });
}

export function objectLockedError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.objectLocked,
    message: API_ERROR_MESSAGES.objectLocked,
  });
}

export function reactionNotAllowedError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.reactionNotAllowed,
    message: API_ERROR_MESSAGES.reactionNotAllowed,
  });
}

export function activeEditBusyError(
  details?: Record<string, unknown>,
  message: string = API_ERROR_MESSAGES.activeEditBusy,
): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.activeEditBusy,
    message,
    ...(details ? { details } : {}),
  });
}

export function editSessionExpiredError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.editSessionExpired,
    message: API_ERROR_MESSAGES.editSessionExpired,
  });
}

export function exportAlreadyActiveError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.exportAlreadyActive,
    message: API_ERROR_MESSAGES.exportAlreadyActive,
  });
}

export function exportNotReadyError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.exportNotReady,
    message: API_ERROR_MESSAGES.exportNotReady,
  });
}

export function exportExpiredError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.exportExpired,
    message: API_ERROR_MESSAGES.exportExpired,
  });
}

export function exportInvalidatedError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.exportInvalidated,
    message: API_ERROR_MESSAGES.exportInvalidated,
  });
}
