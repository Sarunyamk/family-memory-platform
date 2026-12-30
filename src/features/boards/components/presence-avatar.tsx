import { joinClassNames } from "@/lib/styles/join-class-names";
import { presenceInitials } from "../utils/presence-initials";

export type PresenceAvatarProps = {
  displayName: string;
  avatarUrl?: string | null;
  className?: string;
};

/** Small presence avatar: profile image layer when available, initials fallback underneath. */
export function PresenceAvatar({ displayName, avatarUrl = null, className }: PresenceAvatarProps) {
  return (
    <span className={joinClassNames("our-board-presence-avatar", className)} aria-hidden="true">
      <span className="our-board-presence-avatar-fallback">{presenceInitials(displayName)}</span>
      {avatarUrl ? (
        <span
          className="our-board-presence-avatar-image"
          style={{ backgroundImage: `url("${avatarUrl}")` }}
        />
      ) : null}
    </span>
  );
}
