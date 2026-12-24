import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AuthErrorSummary } from "./auth-error-summary";

export function LoginErrorPreview() {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">เข้าสู่ระบบไม่สำเร็จ</CardTitle>
        <CardDescription>
          เพื่อความปลอดภัย ระบบไม่แยกว่าชื่อเข้าใช้ไม่มีอยู่ รหัสผ่านผิด หรือบัญชีถูกระงับ
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AuthErrorSummary
          title="ชื่อเข้าใช้หรือรหัสผ่านไม่ถูกต้อง"
          message="กรุณาตรวจสอบข้อมูลแล้วลองใหม่อีกครั้ง หรือใช้ลิงก์กู้คืนบัญชีหากลืมรหัสผ่าน"
        />
      </CardContent>
      <CardFooter>
        <ButtonLink href="/preview/auth/login" variant="secondary">
          ลองเข้าสู่ระบบอีกครั้ง
        </ButtonLink>
        <ButtonLink href="/preview/auth/recovery" variant="ghost">
          ไปที่กู้คืนบัญชี
        </ButtonLink>
      </CardFooter>
    </Card>
  );
}
