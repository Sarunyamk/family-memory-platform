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
        "inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-primary-soft font-semibold text-primary",
        sizeClassName,
        className,
      )}
    >
      บ
    </span>
  );
}
