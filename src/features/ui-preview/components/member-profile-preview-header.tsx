import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";

export function MemberProfilePreviewHeader() {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex max-w-2xl flex-col gap-2">
        <p className="flex flex-wrap items-center gap-2">
          <Badge tone="accent">UI slice 2</Badge>
          <span className="text-meta text-muted">โปรไฟล์สมาชิก · ครอบครัว · Life Book</span>
        </p>
        <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
          โปรไฟล์สมาชิกและ Life Book
        </h1>
        <p className="text-body-large text-ink-2">
          ตัวอย่างรายละเอียดโปรไฟล์ ข้อมูลครอบครัว และความทรงจำที่แท็กสมาชิก พร้อมสถานะโหลด ว่าง และผิดพลาด
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/preview/ui/members" variant="secondary">
          กลับรายชื่อสมาชิก
        </ButtonLink>
        <ButtonLink href="/preview/ui" variant="secondary">
          กลับหน้า preview
        </ButtonLink>
      </div>
    </header>
  );
}
