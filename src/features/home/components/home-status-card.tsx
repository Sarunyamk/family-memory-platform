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
          ขณะนี้เปิดใช้การเข้าสู่ระบบด้วยชื่อเข้าใช้ การตรวจสอบและตอบรับคำเชิญ และการออกจากระบบ — แผนผังครอบครัวและ
          Life Book จะตามมาในขั้นถัดไป
        </p>
      </CardContent>
    </Card>
  );
}
