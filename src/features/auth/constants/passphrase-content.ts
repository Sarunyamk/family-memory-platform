import { AUTH_POLICY } from "@/domain/constants/auth";

export const PASSPHRASE_HINT = `ตั้งรหัสผ่าน ${AUTH_POLICY.passphraseMinLength}–${AUTH_POLICY.passphraseMaxLength} ตัวอักษร รองรับภาษาไทย หลีกเลี่ยงรหัสที่เดาง่าย`;

export const PASSPHRASE_CONFIRM_MISMATCH = "รหัสผ่านยืนยันไม่ตรงกับรหัสผ่านใหม่";
