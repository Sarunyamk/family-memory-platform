import { ButtonLink } from "@/components/ui/button-link";
import { AuthErrorSummary } from "./auth-error-summary";

export function RecoveryInvalidNotice() {
  return (
    <div className="flex flex-col gap-4">
      <AuthErrorSummary
        title="ลิงก์หรือรหัสกู้คืนไม่ถูกต้องหรือหมดอายุแล้ว"
        message="รหัสกู้คืนอาจถูกใช้ไปแล้วหรือถูกเพิกถอน กรุณาติดต่อผู้ดูแลระบบเพื่อขอลิงก์และรหัสใหม่"
      />
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/preview/auth/recovery" variant="secondary">
          ลองอีกครั้ง
        </ButtonLink>
        <ButtonLink href="/preview/auth/login" variant="ghost">
          ไปที่เข้าสู่ระบบ
        </ButtonLink>
      </div>
    </div>
  );
}
