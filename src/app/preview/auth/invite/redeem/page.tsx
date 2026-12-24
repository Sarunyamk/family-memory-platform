import { InviteRedeemForm } from "@/features/auth/components/invite-redeem-form";
import { AuthPreviewShell } from "@/features/ui-preview/components/auth-preview-shell";
import { PREVIEW_INVITE_DETAILS } from "@/features/ui-preview/constants/auth-preview-content";

export default function InviteRedeemPreviewPage() {
  return (
    <AuthPreviewShell
      title="ตอบรับคำเชิญ"
      description="สำหรับผู้ใช้ใหม่: ตั้งรหัสผ่านเพื่อเปิดใช้บัญชีและเข้าร่วมครอบครัว"
      activeHref="/preview/auth/invite/redeem"
    >
      <InviteRedeemForm
        familyName={PREVIEW_INVITE_DETAILS.familyName}
        memberNickname={PREVIEW_INVITE_DETAILS.memberNickname}
      />
    </AuthPreviewShell>
  );
}
