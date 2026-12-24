import { RecoveryInvalidNotice } from "@/features/auth/components/recovery-invalid-notice";
import { AuthPreviewShell } from "@/features/ui-preview/components/auth-preview-shell";

export default function RecoveryInvalidPreviewPage() {
  return (
    <AuthPreviewShell
      title="กู้คืนบัญชีไม่สำเร็จ"
      description="ข้อความกลางสำหรับลิงก์หรือรหัสกู้คืนที่ใช้ไม่ได้"
      activeHref="/preview/auth/recovery/invalid"
    >
      <RecoveryInvalidNotice />
    </AuthPreviewShell>
  );
}
