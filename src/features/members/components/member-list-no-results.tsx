import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export function MemberListNoResults({ onClear }: { onClear: () => void }) {
  return (
    <EmptyState
      title="ไม่พบสมาชิกที่ตรงกับเงื่อนไข"
      description="ลองค้นด้วยชื่อเล่นหรือฉายาอื่น หรือล้างตัวกรองเพื่อดูสมาชิกทั้งหมด"
      action={<Button onClick={onClear}>ล้างตัวกรอง</Button>}
    />
  );
}
