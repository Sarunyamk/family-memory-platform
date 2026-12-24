import { AUTH_POLICY } from "@/domain/constants/auth";

export const PASSPHRASE_HINT = `ตั้งรหัสผ่านภาษาอังกฤษ ${AUTH_POLICY.passphraseMinLength}–${AUTH_POLICY.passphraseMaxLength} ตัวอักษร (A–Z, a–z, 0–9 และสัญลักษณ์) หลีกเลี่ยงรหัสที่เดาง่าย`;

export const PASSPHRASE_CONFIRM_MISMATCH = "รหัสผ่านยืนยันไม่ตรงกับรหัสผ่านใหม่";
