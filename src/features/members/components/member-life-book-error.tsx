import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";

export function MemberLifeBookError() {
  return (
    <section aria-labelledby="member-life-book-error-heading" className="flex flex-col gap-4">
      <h2
        id="member-life-book-error-heading"
        className="font-serif text-h2 font-semibold text-foreground"
      >
        Life Book
      </h2>
      <EmptyState
        title="โหลด Life Book ไม่สำเร็จ"
        description="ไม่สามารถเชื่อมต่อข้อมูลความทรงจำได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง"
        action={
          <ButtonLink href="/preview/ui/members/profile" variant="secondary">
            ลองใหม่
          </ButtonLink>
        }
      />
    </section>
  );
}
