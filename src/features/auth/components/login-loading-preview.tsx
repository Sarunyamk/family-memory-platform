import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function LoginLoadingPreview() {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">กำลังเข้าสู่ระบบ</CardTitle>
        <CardDescription>กำลังตรวจสอบชื่อเข้าใช้และรหัสผ่าน กรุณารอสักครู่</CardDescription>
      </CardHeader>
      <CardContent>
        <div role="status" aria-live="polite" className="flex flex-col gap-4">
          <span className="text-body text-foreground">กำลังตรวจสอบข้อมูลเข้าสู่ระบบ...</span>
          <div aria-hidden="true" className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-12 w-full" />
            </div>
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-12 w-full" />
            </div>
            <Skeleton className="h-12 w-full rounded-md" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
