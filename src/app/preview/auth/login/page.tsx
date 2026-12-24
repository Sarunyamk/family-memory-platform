import { LoginPreviewForm } from "@/features/auth/components/login-preview-form";
import { AuthPreviewShell } from "@/features/ui-preview/components/auth-preview-shell";

export default function LoginPreviewPage() {
  return (
    <AuthPreviewShell
      title="เข้าสู่ระบบ"
      description="เข้าสู่พื้นที่ความทรงจำของครอบครัวด้วยชื่อเข้าใช้และรหัสผ่าน"
      activeHref="/preview/auth/login"
    >
      <LoginPreviewForm />
    </AuthPreviewShell>
  );
}
