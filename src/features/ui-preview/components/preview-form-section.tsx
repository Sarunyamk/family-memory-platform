import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";

export function PreviewFormSection() {
  return (
    <section aria-labelledby="preview-form" className="flex flex-col gap-4">
      <h2 id="preview-form" className="font-serif text-h2 font-semibold text-foreground">
        ฟอร์ม
      </h2>
      <Card>
        <CardHeader>
          <CardTitle>ช่องกรอกพร้อมคำอธิบายและข้อผิดพลาด</CardTitle>
          <CardDescription>
            ป้ายอยู่เหนือช่องกรอกเสมอ และข้อความช่วยเหลือ/ข้อผิดพลาดผูกกับช่องผ่าน aria-describedby
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="preview-nickname"
            label="ชื่อเล่น"
            hint="ใช้ชื่อเล่นหรือชื่อที่ครอบครัวเรียกกันเป็นประจำ"
            defaultValue="สมชาย"
            autoComplete="off"
          />
          <TextField
            id="preview-birth-year"
            label="ปีเกิด (พ.ศ.)"
            inputMode="numeric"
            placeholder="เช่น 2500"
            hint="กรอกเป็นปี พ.ศ. หรือเลือกไม่ทราบปีเกิด"
            autoComplete="off"
          />
          <TextField
            id="preview-error-example"
            label="ตัวอย่างสถานะข้อผิดพลาด"
            defaultValue=""
            placeholder="เช่น 2500"
            inputMode="numeric"
            error="กรุณากรอกปี พ.ศ. หรือเลือกไม่ทราบปีเกิด"
            containerClassName="sm:col-span-2 sm:max-w-md"
          />
        </CardContent>
        <CardFooter>
          <Button>บันทึกตัวอย่าง</Button>
          <Button variant="secondary">ยกเลิก</Button>
        </CardFooter>
      </Card>
    </section>
  );
}
