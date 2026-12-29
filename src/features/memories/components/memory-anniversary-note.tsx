import { MEMORY_MOMENT_CONTENT } from "../constants/memory-moment-content";

export type MemoryAnniversaryNoteProps = {
  years: number | null;
};

/** Reflective memory-date anniversary note with a gentle heart pulse. */
export function MemoryAnniversaryNote({ years }: MemoryAnniversaryNoteProps) {
  return years !== null && years >= 1 ? (
    <aside
      aria-label={MEMORY_MOMENT_CONTENT.anniversaryAriaLabel}
      className="our-memory-anniversary"
      data-memory-anniversary={String(years)}
    >
      <span className="our-memory-anniversary__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
          <path
            d="M12 20.2C8.4 17.4 3.5 13.6 3.5 8.9 3.5 5.5 6.2 3.8 8.7 4.5 10.1 4.9 11.3 5.9 12 7.2 12.7 5.9 13.9 4.9 15.3 4.5 17.8 3.8 20.5 5.5 20.5 8.9 20.5 13.6 15.6 17.4 12 20.2Z"
            fill="currentColor"
          />
        </svg>
      </span>
      <div className="min-w-0">
        <p className="our-memory-anniversary__title">
          {`${MEMORY_MOMENT_CONTENT.anniversaryTitlePrefix} ${years} ${MEMORY_MOMENT_CONTENT.anniversaryTitleSuffix}`}
        </p>
        <p className="our-memory-anniversary__note">{MEMORY_MOMENT_CONTENT.anniversaryNote}</p>
      </div>
    </aside>
  ) : null;
}
