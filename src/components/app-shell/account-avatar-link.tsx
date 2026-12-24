import Link from "next/link";
import { AccountAvatar } from "./account-avatar";

export type AccountAvatarLinkProps = {
  href: string;
  label: string;
};

export function AccountAvatarLink({ href, label }: AccountAvatarLinkProps) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="inline-flex size-12 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <AccountAvatar sizeClassName="size-12" />
    </Link>
  );
}
