export const API_ERROR_CODES = {
  malformedRequest: "MALFORMED_REQUEST",
  unsupportedMediaType: "UNSUPPORTED_MEDIA_TYPE",
  validationFailed: "VALIDATION_FAILED",
  unauthenticated: "UNAUTHENTICATED",
  actionForbidden: "ACTION_FORBIDDEN",
  reauthRequired: "REAUTH_REQUIRED",
  invalidOrigin: "INVALID_ORIGIN",
  notFoundOrNoAccess: "NOT_FOUND_OR_NO_ACCESS",
  stateConflict: "STATE_CONFLICT",
  usernameTaken: "USERNAME_TAKEN",
  rateLimited: "RATE_LIMITED",
  internalError: "INTERNAL_ERROR",
  inviteInvalid: "INVITE_INVALID",
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

export const API_ERROR_MESSAGES = {
  malformedRequest: "รูปแบบคำขอไม่ถูกต้อง",
  unsupportedMediaType: "ไม่รองรับชนิดข้อมูลนี้",
  validationFailed: "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง",
  unauthenticated: "กรุณาเข้าสู่ระบบ",
  actionForbidden: "ไม่มีสิทธิ์แก้ไข",
  reauthRequired: "กรุณายืนยันตัวตนอีกครั้งก่อนทำรายการนี้",
  invalidOrigin: "Origin ไม่ถูกต้อง",
  notFoundOrNoAccess: "ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง",
  stateConflict: "สถานะรายการเปลี่ยนไปแล้ว กรุณาลองใหม่อีกครั้ง",
  usernameTaken: "ชื่อเข้าใช้นี้ถูกใช้แล้ว",
  rateLimited: "มีคำขอมากเกินไป กรุณาลองใหม่ภายหลัง",
  internalError: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง",
  inviteInvalid: "คำเชิญไม่ถูกต้องหรือหมดอายุแล้ว",
} as const;
