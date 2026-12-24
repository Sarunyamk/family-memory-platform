import { AtteeMascot } from "@/components/mascot/attee-mascot";

/**
 * Original paper-cut welcome doorway for the login screen. Doors open to
 * reveal the mascot inside; reduced motion shows the open doorway statically.
 */
export function LoginDoorWelcome() {
  return (
    <section aria-label="ยินดีต้อนรับกลับบ้าน" className="login-door">
      <div className="login-door__frame" aria-hidden="true">
        <div className="login-door__inside">
          <AtteeMascot size="sm" state="welcome" className="login-door__mascot" />
        </div>
        <span className="login-door__leaf login-door__leaf--left" />
        <span className="login-door__leaf login-door__leaf--right" />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="font-serif text-h3 font-semibold text-foreground">ยินดีต้อนรับกลับบ้าน</p>
        <p className="text-meta text-ink-2">
          เปิดประตูเข้าสู่สมุดครอบครัวของคุณ — เรื่องราวและผู้คนของครอบครัวยังอยู่ที่นี่
        </p>
      </div>
    </section>
  );
}
