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

export type InviteDetailsCardProps = {
  familyName: string;
  memberNickname: string;
  roleLabels: readonly string[];
};

export function InviteDetailsCard({
  familyName,
  memberNickname,
  roleLabels,
}: InviteDetailsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">คำเชิญสำหรับคุณ</CardTitle>
        <CardDescription>ตรวจสอบชื่อครอบครัว โปรไฟล์สมาชิก และสิทธิ์ที่จะได้รับก่อนตอบรับคำเชิญ</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body">
          <dt className="font-medium text-muted">ครอบครัว</dt>
          <dd className="text-foreground">{familyName}</dd>
          <dt className="font-medium text-muted">โปรไฟล์สมาชิก</dt>
          <dd className="text-foreground">{memberNickname}</dd>
          <dt className="font-medium text-muted">สิทธิ์ที่จะได้รับ</dt>
          <dd>
            <ul className="flex flex-wrap gap-2">
              {roleLabels.map((roleLabel) => (
                <li key={roleLabel}>
                  <Badge tone="primary">{roleLabel}</Badge>
                </li>
              ))}
            </ul>
          </dd>
        </dl>
        <p className="rounded-md bg-primary-soft px-3 py-2 text-meta text-primary">
          ข้อมูลนี้จะแสดงหลังตรวจสอบลิงก์และรหัสเปิดใช้งานถูกต้องเท่านั้น
        </p>
      </CardContent>
      <CardFooter>
        <ButtonLink href="/preview/auth/invite/redeem">ตอบรับคำเชิญ</ButtonLink>
        <ButtonLink href="/preview/auth/login" variant="secondary">
          มีบัญชีแล้ว? เข้าสู่ระบบ
        </ButtonLink>
      </CardFooter>
    </Card>
  );
}
