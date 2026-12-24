import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";

export function MemberListPermission() {
  return (
    <EmptyState
      title="ไม่มีสิทธิ์เข้าถึงรายชื่อสมาชิก"
      description="คุณไม่มีสิทธิ์เข้าถึงข้อมูลนี้ หากคิดว่าเป็นความผิดพลาด กรุณาติดต่อผู้ดูแลครอบครัว"
      action={
        <ButtonLink href="/" variant="secondary">
          กลับหน้าหลัก
        </ButtonLink>
      }
    />
  );
}
