import { joinClassNames } from "@/lib/styles/join-class-names";

export type AccountAvatarProps = {
  sizeClassName: string;
  className?: string;
};

export function AccountAvatar({ sizeClassName, className }: AccountAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={joinClassNames(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-primary-soft text-primary",
        sizeClassName,
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-[60%]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="8.5" r="3.25" />
        <path d="M5.75 19c.9-3 3.2-4.75 6.25-4.75s5.35 1.75 6.25 4.75" />
      </svg>
    </span>
  );
}
