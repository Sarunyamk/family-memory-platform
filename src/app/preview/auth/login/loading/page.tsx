import { LoginLoadingPreview } from "@/features/auth/components/login-loading-preview";
import { AuthPreviewShell } from "@/features/ui-preview/components/auth-preview-shell";

export default function LoginLoadingPreviewPage() {
  return (
    <AuthPreviewShell
      title="เข้าสู่ระบบ"
      description="สถานะระหว่างตรวจสอบข้อมูลเข้าสู่ระบบ"
      activeHref="/preview/auth/login/loading"
    >
      <LoginLoadingPreview />
    </AuthPreviewShell>
  );
}
