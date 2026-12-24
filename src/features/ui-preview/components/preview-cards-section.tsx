import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

export function PreviewCardsSection() {
  return (
    <section aria-labelledby="preview-cards" className="flex flex-col gap-4">
      <h2 id="preview-cards" className="font-serif text-h2 font-semibold text-foreground">
        การ์ด ป้ายสถานะ และสถานะว่าง
      </h2>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <CardTitle>ปู่สมชาย</CardTitle>
                <CardDescription>รุ่นที่ 1 · เกษตรกร</CardDescription>
              </div>
              <span
                aria-hidden="true"
                className="grid size-14 shrink-0 place-items-center rounded-full border border-border bg-gold-soft font-serif text-h3 font-semibold text-foreground"
              >
                ส
              </span>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-body text-foreground">ชอบทำสวนและเล่าเรื่องเก่า ๆ ให้หลานฟังทุกเย็น</p>
            <div className="flex flex-wrap gap-2">
              <Badge tone="primary">มีชีวิต</Badge>
              <Badge tone="neutral">รุ่นที่ 1</Badge>
              <Badge tone="success">พร้อมใช้งาน</Badge>
              <Badge tone="accent">มีเรื่องเล่า</Badge>
            </div>
          </CardContent>
          <CardFooter>
            <ButtonLink href="/preview/ui?view=tree" variant="secondary">
              ดูในผังตระกูล
            </ButtonLink>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>สถานะโหลดและยังไม่มีข้อมูล</CardTitle>
            <CardDescription>
              แยกความหมายของ skeleton กับ empty state และไม่ใช้สีอย่างเดียวบอกสถานะ
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div aria-hidden="true" className="flex flex-col gap-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
            <EmptyState
              title="ยังไม่มีเรื่องเล่า"
              description="เมื่อเริ่มบันทึกความทรงจำ รายการจะปรากฏที่นี่"
              action={
                <ButtonLink href="/preview/ui?view=stories" variant="secondary">
                  ไปที่เรื่องเล่า
                </ButtonLink>
              }
            />
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
