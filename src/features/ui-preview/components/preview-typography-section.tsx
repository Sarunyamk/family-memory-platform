import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PREVIEW_COLOR_SWATCHES } from "../constants/preview-content";
import { joinClassNames } from "@/lib/styles/join-class-names";

export function PreviewTypographySection() {
  return (
    <section aria-labelledby="preview-typography" className="flex flex-col gap-4">
      <h2 id="preview-typography" className="font-serif text-h2 font-semibold text-foreground">
        สีและตัวอักษร
      </h2>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>ตัวอักษรไทย</CardTitle>
            <CardDescription>
              หัวเรื่องใช้ Noto Serif Thai และเนื้อหา/UI ใช้ Noto Sans Thai
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="font-serif text-h1 font-semibold text-foreground">ความทรงจำของครอบครัว</p>
            <p className="text-body-large text-ink-2">
              เนื้อหาอ่านสบายสำหรับทุกวัย ด้วยระยะบรรทัดโปร่งและน้ำหนักตัวอักษรที่ชัดเจน
            </p>
            <p className="text-body text-foreground">
              ข้อความทั่วไปสำหรับเรื่องเล่าและรายละเอียดสมาชิกในครอบครัว
            </p>
            <p className="text-label font-semibold text-primary">ป้ายกำกับและปุ่ม</p>
            <p className="text-meta text-muted">ข้อมูลประกอบ · 14px / 22px</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>สีหลัก Modern Heritage 2.0</CardTitle>
            <CardDescription>กระดาษครีมอุ่น เขียวป่าลึก อิฐแดง และทองเป็นจุดเน้น</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {PREVIEW_COLOR_SWATCHES.map((swatch) => (
                <li key={swatch.label} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={joinClassNames(
                      "size-9 shrink-0 rounded-md border",
                      swatch.className,
                    )}
                  />
                  <span className="text-meta font-medium text-foreground">{swatch.label}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
