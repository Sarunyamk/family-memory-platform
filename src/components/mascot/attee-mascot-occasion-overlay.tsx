import type { ReactNode } from "react";
import type { MascotOccasion } from "./mascot-occasion";

const NEW_YEAR = (
  <>
    <g transform="translate(244 34)">
      <path
        d="M12 0v10"
        fill="none"
        stroke="var(--or-attee-ink)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect
        x="0"
        y="10"
        width="24"
        height="30"
        rx="11"
        fill="var(--or-accent)"
        stroke="var(--or-attee-ink)"
        strokeWidth="4"
      />
      <path d="M2 20h20M2 30h20" fill="none" stroke="var(--or-gold)" strokeWidth="3" />
      <path
        d="M12 40v14M8 50h8"
        fill="none"
        stroke="var(--or-gold)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </g>
    <path
      d="M44 66l6 16 16 6-16 6-6 16-6-16-16-6 16-6z"
      fill="var(--or-gold)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path
      d="M28 118l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"
      fill="var(--or-accent-soft)"
      stroke="var(--or-attee-ink)"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <circle cx="66" cy="116" r="4" fill="var(--or-accent)" />
    <circle cx="74" cy="42" r="3.5" fill="var(--or-gold)" />
  </>
);

const SONGKRAN = (
  <>
    <path
      d="M120 224c18 20 42 20 60 0"
      fill="none"
      stroke="var(--or-attee-ink)"
      strokeWidth="10"
      strokeLinecap="round"
    />
    <path
      d="M120 224c18 20 42 20 60 0"
      fill="none"
      stroke="var(--or-surface)"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <circle
      cx="132"
      cy="232"
      r="6"
      fill="var(--or-accent-soft)"
      stroke="var(--or-attee-ink)"
      strokeWidth="2.5"
    />
    <circle
      cx="150"
      cy="239"
      r="6"
      fill="var(--or-surface)"
      stroke="var(--or-attee-ink)"
      strokeWidth="2.5"
    />
    <circle
      cx="168"
      cy="232"
      r="6"
      fill="var(--or-accent-soft)"
      stroke="var(--or-attee-ink)"
      strokeWidth="2.5"
    />
    <circle cx="141" cy="236" r="3" fill="var(--or-gold)" />
    <circle cx="159" cy="236" r="3" fill="var(--or-gold)" />
    <path
      d="M42 72c-8 12-13 20-13 28a13 13 0 0 0 26 0c0-8-5-16-13-28z"
      fill="var(--or-focus)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
    />
    <path
      d="M50 87c2 4 3 7 3 10"
      fill="none"
      stroke="var(--or-surface)"
      strokeWidth="3"
      strokeLinecap="round"
      opacity=".8"
    />
    <path
      d="M258 96c-6 9-10 15-10 21a10 10 0 0 0 20 0c0-6-4-12-10-21z"
      fill="var(--or-focus)"
      stroke="var(--or-attee-ink)"
      strokeWidth="3.5"
    />
    <circle cx="268" cy="62" r="4" fill="var(--or-focus)" />
    <circle cx="30" cy="132" r="3.5" fill="var(--or-focus)" />
  </>
);

const LOY_KRATHONG = (
  <>
    <ellipse cx="248" cy="399" rx="46" ry="8" fill="var(--or-focus)" opacity=".22" />
    <path
      d="M204 368c9 23 22 31 44 31s35-8 44-31c-26 9-62 9-88 0z"
      fill="var(--or-attee-leaf)"
      stroke="var(--or-attee-ink)"
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M214 362c10 10 21 15 34 15s24-5 34-15c-20-9-48-9-68 0z"
      fill="var(--or-accent-soft)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <rect
      x="244"
      y="328"
      width="8"
      height="34"
      rx="3"
      fill="var(--or-surface)"
      stroke="var(--or-attee-ink)"
      strokeWidth="3.5"
    />
    <path
      d="M248 308c10 11 11 21 0 27-11-6-10-16 0-27z"
      fill="var(--or-attee-orange)"
      stroke="var(--or-attee-ink)"
      strokeWidth="3.5"
    />
    <path d="M248 318c4 5 4 10 0 14-4-4-4-9 0-14z" fill="var(--or-gold)" />
    <circle
      cx="224"
      cy="372"
      r="5"
      fill="var(--or-accent-soft)"
      stroke="var(--or-attee-ink)"
      strokeWidth="2.5"
    />
    <circle
      cx="272"
      cy="372"
      r="5"
      fill="var(--or-accent-soft)"
      stroke="var(--or-attee-ink)"
      strokeWidth="2.5"
    />
    <circle cx="44" cy="176" r="5" fill="var(--or-gold)" opacity=".8" />
    <circle cx="58" cy="146" r="3.5" fill="var(--or-accent)" opacity=".7" />
    <path d="M42 92l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="var(--or-gold)" opacity=".85" />
  </>
);

const NIGHT = (
  <>
    <path
      d="M198 52c26 2 40 22 60 24 9 1 16-3 20-11"
      fill="none"
      stroke="var(--or-attee-ink)"
      strokeWidth="14"
      strokeLinecap="round"
    />
    <path
      d="M198 52c26 2 40 22 60 24 9 1 16-3 20-11"
      fill="none"
      stroke="var(--or-attee-pajama)"
      strokeWidth="8"
      strokeLinecap="round"
    />
    <circle
      cx="281"
      cy="66"
      r="12"
      fill="var(--or-attee-pajama-star)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
    />
    <path d="M136 244l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="var(--or-attee-pajama-star)" />
    <path
      d="M164 264l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"
      fill="var(--or-attee-pajama-star)"
      opacity=".85"
    />
    <path
      d="M128 300l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"
      fill="var(--or-attee-pajama-star)"
      opacity=".8"
    />
    <path
      d="M172 314l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"
      fill="var(--or-attee-pajama-star)"
      opacity=".75"
    />
    <path
      d="M46 84c-8 5-11 15-7 24 4 9 14 13 23 10-8-3-12-9-12-17 0-7 3-13 9-17-5-2-9-2-13 0z"
      fill="var(--or-attee-pajama-star)"
      stroke="var(--or-attee-ink)"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
  </>
);

const OCCASION_NODES: Record<MascotOccasion, ReactNode> = {
  new_year: NEW_YEAR,
  songkran: SONGKRAN,
  loy_krathong: LOY_KRATHONG,
  night: NIGHT,
};

/**
 * Inline SVG seasonal/time decoration for AtteeMascot. Decorative only, fully
 * static (no animation), and built from local palette tokens with no external
 * assets or network requests.
 */
export function AtteeMascotOccasionOverlay({ occasion }: { occasion: MascotOccasion | null }) {
  return occasion ? (
    <g className="att-e-occasion" data-mascot-occasion-layer={occasion} aria-hidden="true">
      {OCCASION_NODES[occasion]}
    </g>
  ) : null;
}
