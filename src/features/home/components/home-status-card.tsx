import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function HomeStatusCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">สถานะระบบ</CardTitle>
        <CardDescription>
          ตรวจสอบสถานะเซิร์ฟเวอร์ได้ที่{" "}
          <a
            className="font-medium text-primary underline decoration-gold-decor underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            href="/api/health"
          >
            /api/health
          </a>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-meta text-muted">
          หน้าเว็บยังไม่เชื่อมต่อบัญชีจริงในขั้นนี้ — ตัวอย่างชิ้นส่วน UI อยู่ที่หน้ารวม preview
        </p>
      </CardContent>
    </Card>
  );
}
