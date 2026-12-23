export default function HomePage() {
  return (
    <main className="min-h-screen bg-background px-6 py-12 text-foreground">
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <p className="text-sm font-medium text-primary">Our Roots</p>
        <h1 className="text-3xl font-semibold tracking-tight">พื้นที่ความทรงจำของครอบครัว</h1>
        <p className="text-base text-muted">
          โครงการอยู่ในช่วงเริ่มต้นพัฒนา — ระบบบัญชีและครอบครัวจะตามมาในขั้นถัดไป
        </p>
        <div className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-lg font-medium">สถานะระบบ</h2>
          <p className="mt-2 text-sm text-muted">
            ตรวจสอบสถานะเซิร์ฟเวอร์ได้ที่{" "}
            <a className="font-medium text-primary underline" href="/api/health">
              /api/health
            </a>
          </p>
        </div>
      </div>
    </main>
  );
}
