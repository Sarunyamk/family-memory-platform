import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { EmptyState } from "@/components/ui/empty-state";

export function MemberListEmpty() {
  return (
    <EmptyState
      illustration={<AtteeMascot size="md" state="empty" className="mx-auto" />}
      title="ยังไม่มีสมาชิกในครอบครัว"
      description="เมื่อเพิ่มสมาชิกคนแรก รายชื่อและโปรไฟล์จะปรากฏที่นี่"
    />
  );
}
