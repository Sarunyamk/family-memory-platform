"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { usePreviewFormSubmit } from "../hooks/use-preview-form-submit";
import { PassphraseField } from "./passphrase-field";

export type InviteRedeemFormProps = {
  familyName: string;
  memberNickname: string;
};

export function InviteRedeemForm({ familyName, memberNickname }: InviteRedeemFormProps) {
  const { showNotice, handleSubmit } = usePreviewFormSubmit();
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">ตอบรับคำเชิญและสร้างบัญชี</CardTitle>
        <CardDescription>
          คำเชิญสำหรับ {memberNickname} ใน {familyName} — ตั้งรหัสผ่านสำหรับเข้าใช้ครั้งแรก
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <PassphraseField
            id="invite-new-passphrase"
            name="newPassphrase"
            label="ตั้งรหัสผ่านใหม่"
            hint="15–128 ตัวอักษร รองรับภาษาไทย หลีกเลี่ยงรหัสที่เดาง่าย"
            autoComplete="new-password"
            placeholder="รหัสผ่านใหม่"
          />
          <PassphraseField
            id="invite-confirm-passphrase"
            name="confirmPassphrase"
            label="ยืนยันรหัสผ่านใหม่"
            autoComplete="new-password"
            placeholder="พิมพ์รหัสผ่านอีกครั้ง"
          />
          <Button type="submit">ตอบรับคำเชิญ</Button>
          {showNotice ? (
            <p
              role="status"
              className="rounded-md bg-primary-soft px-3 py-2 text-meta text-primary"
            >
              ตัวอย่างฟอร์ม: ยังไม่ส่งข้อมูลจริงและยังไม่ผูกระบบรับคำเชิญ
            </p>
          ) : null}
        </form>
      </CardContent>
      <CardFooter>
        <p className="text-meta text-muted">
          หากมีบัญชีอยู่แล้ว ให้{" "}
          <Link
            href="/preview/auth/login"
            className="inline-flex min-h-12 items-center rounded-md px-1 font-medium text-primary underline decoration-gold-decor underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            เข้าสู่ระบบก่อนรับคำเชิญ
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
