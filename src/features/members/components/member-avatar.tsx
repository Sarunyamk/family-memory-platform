import { MediaImage } from "@/features/media/components/media-image";
import { joinClassNames } from "@/lib/styles/join-class-names";
import type { MemberDisplayImageView } from "../types";

const AVATAR_SIZE_CLASSES = {
  sm: "size-12",
  md: "size-14",
  lg: "size-16",
} as const;

const AVATAR_FONT_CLASSES = {
  sm: "text-label",
  md: "text-h3",
  lg: "text-h2",
} as const;

export type MemberAvatarProps = {
  familyId: string;
  image: MemberDisplayImageView;
  initial: string;
  nickname: string;
  size?: keyof typeof AVATAR_SIZE_CLASSES;
  className?: string;
};

/**
 * Member portrait/card thumbnail with signed-URL loading and the original
 * initial-circle fallback for missing, hidden, or not-ready media.
 */
export function MemberAvatar({
  familyId,
  image,
  initial,
  nickname,
  size = "md",
  className,
}: MemberAvatarProps) {
  const fallback = (
    <span
      aria-hidden="true"
      className={joinClassNames(
        "grid h-full w-full place-items-center font-serif font-semibold text-foreground",
        AVATAR_FONT_CLASSES[size],
      )}
    >
      {initial}
    </span>
  );

  return (
    <span
      className={joinClassNames(
        "relative inline-flex shrink-0 overflow-hidden rounded-full border border-border bg-gold-soft",
        AVATAR_SIZE_CLASSES[size],
        className,
      )}
    >
      {image.mediaId ? (
        <MediaImage
          familyId={familyId}
          mediaId={image.mediaId}
          variant="thumbnail"
          alt={`รูปของ ${nickname}`}
          className="h-full w-full object-cover"
          fallback={fallback}
          loading="eager"
        />
      ) : (
        fallback
      )}
    </span>
  );
}
