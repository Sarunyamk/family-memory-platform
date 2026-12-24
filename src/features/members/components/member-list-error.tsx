import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export type MemberListErrorProps = {
  message: string | null;
  onRetry: () => void;
};

export function MemberListError({ message, onRetry }: MemberListErrorProps) {
  return (
    <EmptyState
      illustration={<AtteeMascot size="md" state="error" className="mx-auto" />}
      title="โหลดรายชื่อสมาชิกไม่สำเร็จ"
      description={message ?? "ไม่สามารถเชื่อมต่อข้อมูลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง"}
      action={
        <Button type="button" variant="secondary" onClick={onRetry}>
          ลองใหม่
        </Button>
      }
    />
  );
}
