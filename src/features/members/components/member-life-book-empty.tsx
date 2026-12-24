import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";

export function MemberLifeBookEmpty({ familyId }: { familyId: string }) {
  return (
    <section aria-labelledby="member-life-book-empty-heading" className="flex flex-col gap-4">
      <h2
        id="member-life-book-empty-heading"
        className="font-serif text-h2 font-semibold text-foreground"
      >
        Life Book
      </h2>
      <EmptyState
        illustration={<AtteeMascot size="md" state="empty" className="mx-auto" />}
        title="ยังไม่มีความทรงจำที่แท็กสมาชิกคนนี้"
        description="เมื่อมีความทรงจำที่แท็กสมาชิกคนนี้ รายการจะปรากฏที่นี่และเรียงตามวันที่เหตุการณ์ล่าสุดก่อน"
        action={
          <ButtonLink href={`/families/${familyId}/members`} variant="secondary">
            กลับรายชื่อสมาชิก
          </ButtonLink>
        }
      />
    </section>
  );
}
