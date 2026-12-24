import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";

export function MembersPreviewHeader() {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex max-w-2xl flex-col gap-2">
        <p className="flex flex-wrap items-center gap-2">
          <Badge tone="accent">UI slice 1</Badge>
          <span className="text-meta text-muted">รายชื่อ · ค้นหา · การ์ดโปรไฟล์</span>
        </p>
        <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
          รายชื่อสมาชิกในครอบครัว
        </h1>
        <p className="text-body-large text-ink-2">
          ตัวอย่างรายชื่อสำหรับค้นหาชื่อเล่น/ฉายา กรองรุ่นและสถานะชีวิต พร้อมสถานะโหลด ว่าง ผิดพลาด และไม่มีสิทธิ์
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/preview/ui/members/profile" variant="secondary">
          ดูตัวอย่างโปรไฟล์
        </ButtonLink>
        <ButtonLink href="/preview/ui" variant="secondary">
          กลับหน้า preview
        </ButtonLink>
      </div>
    </header>
  );
}
