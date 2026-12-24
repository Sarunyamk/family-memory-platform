import type { PassphraseFailureCode } from "@/domain/auth/passphrase";
import { AUTH_POLICY } from "@/domain/constants/auth";

export const PASSPHRASE_ERROR_MESSAGES: Record<PassphraseFailureCode, string> = {
  REQUIRED: "กรุณาตั้งรหัสผ่านใหม่",
  NON_ASCII: "รหัสผ่านต้องใช้ภาษาอังกฤษเท่านั้น (A–Z, a–z, 0–9 และสัญลักษณ์)",
  TOO_SHORT: `รหัสผ่านต้องยาวอย่างน้อย ${AUTH_POLICY.passphraseMinLength} ตัวอักษร`,
  TOO_LONG: `รหัสผ่านต้องยาวไม่เกิน ${AUTH_POLICY.passphraseMaxLength} ตัวอักษร`,
  TOO_COMMON: "รหัสผ่านนี้ง่ายหรือถูกใช้บ่อยเกินไป กรุณาเลือกรหัสผ่านอื่น",
};
