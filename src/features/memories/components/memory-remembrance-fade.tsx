import { MEMORY_MOMENT_CONTENT } from "../constants/memory-moment-content";

export type MemoryRemembranceFadeProps = {
  names: readonly string[];
};

/**
 * Soft-fade remembrance banner for stories tagged with a deceased member.
 * Reflective, decorative and non-blocking; reduced motion renders it static.
 */
export function MemoryRemembranceFade({ names }: MemoryRemembranceFadeProps) {
  return names.length > 0 ? (
    <aside
      role="note"
      aria-label={MEMORY_MOMENT_CONTENT.remembranceAriaLabel}
      className="our-memory-remembrance"
      data-memory-remembrance="true"
    >
      <span aria-hidden="true" className="our-memory-remembrance__veil" />
      <div className="our-memory-remembrance__content">
        <p className="our-memory-remembrance__eyebrow">
          {MEMORY_MOMENT_CONTENT.remembranceEyebrow}
        </p>
        <p className="our-memory-remembrance__message">
          {`${MEMORY_MOMENT_CONTENT.remembrancePrefix} ${names.join(" · ")} ${MEMORY_MOMENT_CONTENT.remembranceSuffix}`}
        </p>
      </div>
    </aside>
  ) : null;
}
