import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function PreviewButtonsSection() {
  return (
    <section aria-labelledby="preview-buttons" className="flex flex-col gap-4">
      <h2 id="preview-buttons" className="font-serif text-h2 font-semibold text-foreground">
        ปุ่มและการกระทำ
      </h2>
      <Card>
        <CardHeader>
          <CardTitle>ขนาดเป้าหมายอย่างน้อย 48px</CardTitle>
          <CardDescription>
            ใช้ปุ่มหลักหนึ่งปุ่มต่อบริบท ปุ่มรองสำหรับการกระทำเสริม และปุ่มอันตรายสำหรับการลบ
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button>เริ่มต้น</Button>
            <Button variant="secondary">ดูรายละเอียด</Button>
            <Button variant="ghost">ข้าม</Button>
            <Button variant="danger">ลบรายการ</Button>
            <Button variant="secondary" disabled>
              ปิดใช้งาน
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="icon" aria-label="เพิ่มรายการ (ตัวอย่าง)">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                className="size-6"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </Button>
            <ButtonLink href="/preview/ui?view=tree" variant="ghost">
              ลิงก์ในรูปแบบปุ่ม
            </ButtonLink>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
