import { ButtonLink } from "@/components/ui/button-link";

export function HomeActions() {
  return (
    <div className="flex flex-wrap gap-3">
      <ButtonLink href="/preview/ui">ดูตัวอย่าง UI slice 0</ButtonLink>
      <ButtonLink href="/api/health" variant="secondary">
        ตรวจสอบสถานะระบบ
      </ButtonLink>
    </div>
  );
}
