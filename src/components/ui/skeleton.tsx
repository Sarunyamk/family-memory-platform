import { joinClassNames } from "@/lib/styles/join-class-names";

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={joinClassNames(
        "block rounded-md bg-primary-soft/70 motion-safe:animate-pulse motion-reduce:animate-none",
        className,
      )}
    />
  );
}
