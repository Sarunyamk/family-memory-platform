import { MediaImage } from "@/features/media/components/media-image";
import { joinClassNames } from "@/lib/styles/join-class-names";

const PORTRAIT_SIZE_CLASSES = {
  sm: "h-14 w-12 rounded-[16px_16px_8px_8px]",
  md: "h-20 w-[68px] rounded-[26px_26px_10px_10px]",
  lg: "h-36 w-[124px] rounded-[54px_54px_14px_14px]",
  card: "h-full w-full rounded-[36px_36px_10px_10px]",
} as const;

export type TreeMemberPortraitSize = keyof typeof PORTRAIT_SIZE_CLASSES;

export type TreeMemberPortraitProps = {
  initial: string;
  variant?: number;
  size?: TreeMemberPortraitSize;
  className?: string;
  familyId?: string;
  mediaId?: string | null;
  imageAlt?: string;
  imageVariant?: "thumbnail" | "preview";
};

/**
 * Heritage portrait frame: real member image through a signed URL when ready,
 * otherwise the original decorative paper-cut silhouette + monogram placeholder.
 */
export function TreeMemberPortrait({
  initial,
  variant = 0,
  size = "md",
  className,
  familyId,
  mediaId,
  imageAlt = "",
  imageVariant = "thumbnail",
}: TreeMemberPortraitProps) {
  const placeholder = (
    <>
      <svg
        viewBox="0 0 160 150"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        className="our-portrait__art"
      >
        <path className="our-portrait__arch" d="M16 150V64a64 64 0 0 1 128 0v86Z" />
        <path className="our-portrait__halo" d="M40 150V72a40 40 0 0 1 80 0v78Z" />
        <path
          className="our-portrait__leaf"
          d="M119 38c12-8 22-7 28-2-8 8-18 9-28 2Zm0 0c-2-10 1-18 7-23 4 9 2 17-7 23Z"
        />
        <path className="our-portrait__garment" d="M22 150c6-30 27-46 58-46s52 16 58 46Z" />
        <circle className="our-portrait__skin" cx="80" cy="68" r="27" />
        <path
          className="our-portrait__hair"
          d="M51 68c0-22 13-39 29-39s29 17 29 39c-8-10-17-14-29-14s-21 4-29 14Z"
        />
        <circle className="our-portrait__glass" cx="70" cy="69" r="10" />
        <circle className="our-portrait__glass" cx="90" cy="69" r="10" />
        <path className="our-portrait__glass-bridge" d="M80 69h0" />
        <circle className="our-portrait__eye" cx="70" cy="69" r="2.5" />
        <circle className="our-portrait__eye" cx="90" cy="69" r="2.5" />
        <path className="our-portrait__smile" d="M73 82c4 4 10 4 14 0" />
      </svg>
      <span className="our-portrait__initial">{initial}</span>
    </>
  );

  return (
    <span
      aria-hidden="true"
      data-variant={variant % 5}
      className={joinClassNames("our-portrait", PORTRAIT_SIZE_CLASSES[size], className)}
    >
      {familyId && mediaId ? (
        <MediaImage
          familyId={familyId}
          mediaId={mediaId}
          variant={imageVariant}
          alt={imageAlt}
          className="our-portrait__image"
          fallback={placeholder}
        />
      ) : (
        placeholder
      )}
    </span>
  );
}
