"use client";

import { FilterChip } from "@/components/ui/filter-chip";
import { joinClassNames } from "@/lib/styles/join-class-names";
import type { MemoryLikeBloom } from "../utils/memory-like-bloom";

export type MemoryLikeChipProps = {
  pressed: boolean;
  label: string;
  onToggle: () => void;
  bloom: MemoryLikeBloom | null;
  disabled?: boolean;
  busy?: boolean;
};

/**
 * Shared like toggle chip for list cards and the detail control. The heart
 * icon re-mounts with a new key/nonce only when a confirmed server response
 * advances `bloom`, replaying the CSS bloom without moving focus off the chip.
 */
export function MemoryLikeChip({
  pressed,
  label,
  onToggle,
  bloom,
  disabled = false,
  busy = false,
}: MemoryLikeChipProps) {
  const bloomState = bloom ? (bloom.liked ? "liked" : "unliked") : "idle";
  return (
    <FilterChip pressed={pressed} onClick={onToggle} disabled={disabled} aria-busy={busy}>
      <span
        className="inline-flex items-center gap-1.5"
        data-like-state={pressed ? "liked" : "unliked"}
      >
        <span
          key={bloom?.nonce ?? 0}
          aria-hidden="true"
          data-like-bloom={bloomState}
          data-like-bloom-nonce={bloom?.nonce ?? 0}
          className={joinClassNames("our-like-bloom", bloom && "our-like-bloom--active")}
        >
          <svg viewBox="0 0 24 24" className="our-like-heart">
            <path
              d="M12 20.4c-.3 0-.6-.1-.9-.3C8.2 18.3 3 14.2 3 9.4 3 6.6 5.2 4.5 8 4.5c1.6 0 3.1.8 4 2 .9-1.2 2.4-2 4-2 2.8 0 5 2.1 5 4.9 0 4.8-5.2 8.9-8.1 10.7-.3.2-.6.3-.9.3Z"
              fill="currentColor"
            />
          </svg>
          <span className="our-like-spark our-like-spark--one" />
          <span className="our-like-spark our-like-spark--two" />
          <span className="our-like-spark our-like-spark--three" />
        </span>
        <span>{label}</span>
      </span>
    </FilterChip>
  );
}
