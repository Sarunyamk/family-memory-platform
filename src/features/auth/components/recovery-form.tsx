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
import { TextField } from "@/components/ui/text-field";
import { usePreviewFormSubmit } from "../hooks/use-preview-form-submit";
import { PassphraseField } from "./passphrase-field";

export function RecoveryForm() {
  const { showNotice, handleSubmit } = usePreviewFormSubmit();
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">กู้คืนบัญชี</CardTitle>
        <CardDescription>ใช้ลิงก์และรหัสกู้คืนที่ได้รับจากผู้ดูแลระบบเพื่อตั้งรหัสผ่านใหม่</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField
            id="recovery-link"
            name="recoveryLink"
            label="ลิงก์กู้คืนบัญชี"
            placeholder="วางลิงก์ที่ได้รับจากผู้ดูแลระบบ"
            autoComplete="off"
            required
          />
          <TextField
            id="recovery-code"
            name="recoveryCode"
            label="รหัสกู้คืน"
            placeholder="รหัสกู้คืนที่ออกให้ครั้งเดียว"
            hint="รหัสใช้ได้ครั้งเดียวและมีอายุตามที่ผู้ดูแลระบบกำหนด"
            autoComplete="one-time-code"
            required
          />
          <PassphraseField
            id="recovery-new-passphrase"
            name="newPassphrase"
            label="ตั้งรหัสผ่านใหม่"
            hint="15–128 ตัวอักษร รองรับภาษาไทย หลีกเลี่ยงรหัสที่เดาง่าย"
            autoComplete="new-password"
            placeholder="รหัสผ่านใหม่"
          />
          <Button type="submit">ตั้งรหัสผ่านใหม่</Button>
          {showNotice ? (
            <p
              role="status"
              className="rounded-md bg-primary-soft px-3 py-2 text-meta text-primary"
            >
              ตัวอย่างฟอร์ม: ยังไม่ส่งข้อมูลจริงและยังไม่ผูกระบบกู้คืนบัญชี
            </p>
          ) : null}
        </form>
      </CardContent>
      <CardFooter>
        <Link
          href="/preview/auth/login"
          className="inline-flex min-h-12 items-center rounded-md px-2 text-label font-medium text-primary underline decoration-gold-decor underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          กลับหน้าเข้าสู่ระบบ
        </Link>
      </CardFooter>
    </Card>
  );
}
