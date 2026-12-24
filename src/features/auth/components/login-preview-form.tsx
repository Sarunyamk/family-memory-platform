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
import { RememberDeviceField } from "./remember-device-field";

export function LoginPreviewForm() {
  const { showNotice, handleSubmit } = usePreviewFormSubmit();
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">เข้าสู่ระบบด้วยชื่อเข้าใช้</CardTitle>
        <CardDescription>
          ใช้อุปกรณ์ส่วนตัวเพื่อความปลอดภัย ระบบจะไม่บอกว่าชื่อเข้าใช้มีอยู่หรือไม่เมื่อเข้าสู่ระบบไม่สำเร็จ
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField
            id="login-username"
            name="username"
            label="ชื่อเข้าใช้"
            autoComplete="username"
            placeholder="ชื่อเข้าใช้ที่ได้รับ"
            required
          />
          <PassphraseField
            id="login-passphrase"
            name="passphrase"
            label="รหัสผ่าน"
            autoComplete="current-password"
            placeholder="รหัสผ่านของคุณ"
          />
          <RememberDeviceField id="login-remember-device" />
          <Button type="submit">เข้าสู่ระบบ</Button>
          {showNotice ? (
            <p
              role="status"
              className="rounded-md bg-primary-soft px-3 py-2 text-meta text-primary"
            >
              ตัวอย่างฟอร์ม: ยังไม่ส่งข้อมูลจริงและยังไม่ผูกระบบเข้าสู่ระบบ
            </p>
          ) : null}
        </form>
      </CardContent>
      <CardFooter className="justify-between">
        <Link
          href="/preview/auth/invite"
          className="inline-flex min-h-12 items-center rounded-md px-2 text-label font-medium text-primary underline decoration-gold-decor underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          มีคำเชิญ? ตรวจสอบคำเชิญ
        </Link>
        <Link
          href="/preview/auth/recovery"
          className="inline-flex min-h-12 items-center rounded-md px-2 text-label font-medium text-primary underline decoration-gold-decor underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          กู้คืนบัญชี
        </Link>
      </CardFooter>
    </Card>
  );
}
