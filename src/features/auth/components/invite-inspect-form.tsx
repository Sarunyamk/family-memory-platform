"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import { usePreviewFormSubmit } from "../hooks/use-preview-form-submit";

export function InviteInspectForm() {
  const { showNotice, handleSubmit } = usePreviewFormSubmit();
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">ตรวจสอบคำเชิญ</CardTitle>
        <CardDescription>วางลิงก์คำเชิญและกรอกรหัสเปิดใช้งานเพื่อดูรายละเอียดก่อนตัดสินใจตอบรับ</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField
            id="invite-link"
            name="inviteLink"
            label="ลิงก์คำเชิญ"
            placeholder="วางลิงก์ที่ได้รับจากเจ้าของครอบครัว"
            autoComplete="off"
            required
          />
          <TextField
            id="invite-activation-code"
            name="activationCode"
            label="รหัสเปิดใช้งาน"
            inputMode="numeric"
            placeholder="รหัส 6 หลัก"
            hint="รหัสอยู่ในข้อความคำเชิญและใช้ได้ภายใน 24 ชั่วโมง"
            autoComplete="one-time-code"
            required
          />
          <Button type="submit">ตรวจสอบคำเชิญ</Button>
          {showNotice ? (
            <p
              role="status"
              className="rounded-md bg-primary-soft px-3 py-2 text-meta text-primary"
            >
              ตัวอย่างฟอร์ม: ยังไม่ส่งข้อมูลจริง — ดูตัวอย่างผลการตรวจสอบได้ที่ปุ่มด้านล่าง
            </p>
          ) : null}
        </form>
      </CardContent>
      <CardFooter className="justify-between">
        <Link
          href="/preview/auth/login"
          className="inline-flex min-h-12 items-center rounded-md px-2 text-label font-medium text-primary underline decoration-gold-decor underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          กลับหน้าเข้าสู่ระบบ
        </Link>
        <ButtonLink href="/preview/auth/invite/details" variant="ghost">
          ดูตัวอย่างผลการตรวจสอบ
        </ButtonLink>
      </CardFooter>
    </Card>
  );
}
