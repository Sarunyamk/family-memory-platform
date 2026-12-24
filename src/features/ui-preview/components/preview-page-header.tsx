import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";

export function PreviewPageHeader() {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex max-w-2xl flex-col gap-2">
        <p className="flex flex-wrap items-center gap-2">
          <Badge tone="accent">UI slice 0</Badge>
          <span className="text-meta text-muted">tokens · primitives · app shell</span>
        </p>
        <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
          ชิ้นส่วนพื้นฐานสำหรับสมุดครอบครัว
        </h1>
        <p className="text-body-large text-ink-2">
          หน้ารวมตัวอย่างสี ตัวอักษร ปุ่ม การ์ด ฟอร์ม และโครงแอป responsive สำหรับตรวจรับก่อนนำไปใช้กับหน้าจอจริง
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/preview/ui/members">ดูตัวอย่างรายชื่อสมาชิก</ButtonLink>
        <ButtonLink href="/preview/auth/login" variant="secondary">
          ดูตัวอย่างหน้า auth
        </ButtonLink>
        <ButtonLink href="/" variant="secondary">
          กลับหน้าแรก
        </ButtonLink>
      </div>
    </header>
  );
}
