import Link from "next/link";
import { AccountAvatar } from "./account-avatar";

export type AccountLinkProps = {
  href: string;
  label: string;
};

export function AccountLink({ href, label }: AccountLinkProps) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex min-h-12 items-center gap-3 rounded-md px-3 text-label font-medium text-foreground hover:bg-gold-pale/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <AccountAvatar sizeClassName="size-9" />
      <span>{label}</span>
    </Link>
  );
}
