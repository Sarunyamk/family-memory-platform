import { InviteInvalidNotice } from "@/features/auth/components/invite-invalid-notice";
import { AuthPreviewShell } from "@/features/ui-preview/components/auth-preview-shell";

export default function InviteInvalidPreviewPage() {
  return (
    <AuthPreviewShell
      title="คำเชิญไม่ถูกต้อง"
      description="ข้อความกลางสำหรับลิงก์หรือรหัสเปิดใช้งานที่ใช้ไม่ได้ โดยไม่เปิดเผยข้อมูลครอบครัว"
      activeHref="/preview/auth/invite/invalid"
    >
      <InviteInvalidNotice />
    </AuthPreviewShell>
  );
}
