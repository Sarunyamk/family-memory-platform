import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { joinClassNames } from "@/lib/styles/join-class-names";

/**
 * Decorative empty-state cameo for Memories surfaces: Attee peeks up once
 * with the `empty` state. CSS handles the motion-safe rise with a static
 * reduced-motion fallback; the mascot stays aria-hidden (the EmptyState copy
 * carries the message).
 */
export function MemoryMascotPeek({ className }: { className?: string }) {
  return (
    <div
      data-memory-mascot-peek="empty"
      className={joinClassNames(
        "our-mascot-peek flex h-36 justify-center overflow-hidden",
        className,
      )}
    >
      <AtteeMascot size="md" state="empty" />
    </div>
  );
}
