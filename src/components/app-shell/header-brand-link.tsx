import Link from "next/link";
import { BrandMark } from "./brand-mark";

export function HeaderBrandLink() {
  return (
    <Link
      href="/"
      className="flex min-h-12 shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <BrandMark sizeClassName="size-9" />
      <span className="font-serif text-h3 font-semibold text-foreground">Our Roots</span>
    </Link>
  );
}
