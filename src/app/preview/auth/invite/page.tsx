import { InviteInspectForm } from "@/features/auth/components/invite-inspect-form";
import { AuthPreviewShell } from "@/features/ui-preview/components/auth-preview-shell";

export default function InvitePreviewPage() {
  return (
    <AuthPreviewShell
      title="ตรวจสอบคำเชิญ"
      description="ดูรายละเอียดครอบครัวและโปรไฟล์สมาชิกก่อนตัดสินใจตอบรับคำเชิญ"
      activeHref="/preview/auth/invite"
    >
      <InviteInspectForm />
    </AuthPreviewShell>
  );
}
