import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";

export function MemberListError() {
  return (
    <EmptyState
      title="โหลดรายชื่อสมาชิกไม่สำเร็จ"
      description="ไม่สามารถเชื่อมต่อข้อมูลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง"
      action={
        <ButtonLink href="/preview/ui/members" variant="secondary">
          ลองใหม่
        </ButtonLink>
      }
    />
  );
}
