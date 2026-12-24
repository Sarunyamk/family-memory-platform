"use client";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function FamilyError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-dvh px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle as="h2">โหลดข้อมูลครอบครัวไม่สำเร็จ</CardTitle>
            <CardDescription>ไม่สามารถเชื่อมต่อข้อมูลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button type="button" onClick={reset}>
              ลองใหม่
            </Button>
            <ButtonLink href="/" variant="secondary">
              กลับหน้าหลัก
            </ButtonLink>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
