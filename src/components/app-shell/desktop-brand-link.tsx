import Link from "next/link";
import { BrandMark } from "./brand-mark";

export function DesktopBrandLink() {
  return (
    <Link
      href="/"
      className="flex min-h-12 items-center gap-3 rounded-md px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <BrandMark sizeClassName="size-10" />
      <span className="flex flex-col">
        <span className="font-serif text-h3 font-semibold leading-tight text-foreground">
          Our Roots
        </span>
        <span className="text-meta text-muted">สมุดครอบครัว</span>
      </span>
    </Link>
  );
}
