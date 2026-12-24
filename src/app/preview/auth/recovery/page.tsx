import { RecoveryForm } from "@/features/auth/components/recovery-form";
import { AuthPreviewShell } from "@/features/ui-preview/components/auth-preview-shell";

export default function RecoveryPreviewPage() {
  return (
    <AuthPreviewShell
      title="กู้คืนบัญชี"
      description="ตั้งรหัสผ่านใหม่ด้วยลิงก์และรหัสกู้คืนที่ได้รับจากผู้ดูแลระบบ"
      activeHref="/preview/auth/recovery"
    >
      <RecoveryForm />
    </AuthPreviewShell>
  );
}
