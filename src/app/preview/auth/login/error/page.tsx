import { LoginErrorPreview } from "@/features/auth/components/login-error-preview";
import { AuthPreviewShell } from "@/features/ui-preview/components/auth-preview-shell";

export default function LoginErrorPreviewPage() {
  return (
    <AuthPreviewShell
      title="เข้าสู่ระบบ"
      description="สถานะเมื่อเข้าสู่ระบบไม่สำเร็จ (ข้อความกลางไม่เปิดเผยว่าบัญชีมีอยู่หรือไม่)"
      activeHref="/preview/auth/login/error"
    >
      <LoginErrorPreview />
    </AuthPreviewShell>
  );
}
