import { InviteDetailsCard } from "@/features/auth/components/invite-details-card";
import { AuthPreviewShell } from "@/features/ui-preview/components/auth-preview-shell";
import { PREVIEW_INVITE_DETAILS } from "@/features/ui-preview/constants/auth-preview-content";

export default function InviteDetailsPreviewPage() {
  return (
    <AuthPreviewShell
      title="รายละเอียดคำเชิญ"
      description="ข้อมูลที่ผู้รับเห็นหลังตรวจสอบลิงก์และรหัสเปิดใช้งานถูกต้อง"
      activeHref="/preview/auth/invite/details"
    >
      <InviteDetailsCard
        familyName={PREVIEW_INVITE_DETAILS.familyName}
        memberNickname={PREVIEW_INVITE_DETAILS.memberNickname}
        roleLabels={PREVIEW_INVITE_DETAILS.roleLabels}
      />
    </AuthPreviewShell>
  );
}
