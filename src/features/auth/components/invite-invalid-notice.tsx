import { ButtonLink } from "@/components/ui/button-link";
import { AuthErrorSummary } from "./auth-error-summary";

export function InviteInvalidNotice() {
  return (
    <div className="flex flex-col gap-4">
      <AuthErrorSummary
        title="คำเชิญไม่ถูกต้องหรือหมดอายุแล้ว"
        message="ลิงก์หรือรหัสเปิดใช้งานอาจหมดอายุ ถูกใช้ไปแล้ว หรือถูกเพิกถอน กรุณาตรวจสอบลิงก์และรหัสอีกครั้ง หรือติดต่อเจ้าของครอบครัว"
      />
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/preview/auth/invite" variant="secondary">
          ลองอีกครั้ง
        </ButtonLink>
        <ButtonLink href="/preview/auth/login" variant="ghost">
          ไปที่เข้าสู่ระบบ
        </ButtonLink>
      </div>
    </div>
  );
}
