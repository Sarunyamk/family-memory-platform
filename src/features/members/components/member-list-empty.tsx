import { EmptyState } from "@/components/ui/empty-state";

export function MemberListEmpty() {
  return (
    <EmptyState
      title="ยังไม่มีสมาชิกในครอบครัว"
      description="เมื่อเพิ่มสมาชิกคนแรก รายชื่อและโปรไฟล์จะปรากฏที่นี่"
    />
  );
}
