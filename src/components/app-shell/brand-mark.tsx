import { joinClassNames } from "@/lib/styles/join-class-names";

export type BrandMarkProps = {
  sizeClassName: string;
};

export function BrandMark({ sizeClassName }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={joinClassNames(
        "grid shrink-0 place-items-center rounded-md bg-primary font-serif text-label font-semibold text-primary-foreground",
        sizeClassName,
      )}
    >
      OR
    </span>
  );
}
