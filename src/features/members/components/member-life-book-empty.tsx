import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";

export function MemberLifeBookEmpty() {
  return (
    <section aria-labelledby="member-life-book-empty-heading" className="flex flex-col gap-4">
      <h2
        id="member-life-book-empty-heading"
        className="font-serif text-h2 font-semibold text-foreground"
      >
        Life Book
      </h2>
      <EmptyState
        title="ยังไม่มีความทรงจำที่แท็กสมาชิกคนนี้"
        description="เมื่อมีความทรงจำที่แท็กสมาชิกคนนี้ รายการจะปรากฏที่นี่และเรียงตาม Event Date ล่าสุดก่อน"
        action={
          <ButtonLink href="/preview/ui/members" variant="secondary">
            กลับรายชื่อสมาชิก
          </ButtonLink>
        }
      />
    </section>
  );
}
