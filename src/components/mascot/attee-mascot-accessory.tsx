import type { ReactNode } from "react";
import type { AtteeMascotAccessory } from "./mascot-state";

const WAVE_LINES = (
  <g className="attee-accessory att-e-accessory--wave">
    <path
      d="M238 266c10-8 21-11 32-8M244 282c11-5 22-5 32-1"
      fill="none"
      stroke="var(--or-gold)"
      strokeWidth="6"
      strokeLinecap="round"
    />
  </g>
);

const MAGNIFIER = (
  <g className="attee-accessory" transform="rotate(-14 242 304)">
    <path
      d="M250 322l28 28"
      fill="none"
      stroke="var(--or-attee-ink)"
      strokeWidth="13"
      strokeLinecap="round"
    />
    <path
      d="M250 322l28 28"
      fill="none"
      stroke="var(--or-gold)"
      strokeWidth="7"
      strokeLinecap="round"
    />
    <circle
      cx="230"
      cy="298"
      r="28"
      fill="rgba(255,252,245,.55)"
      stroke="var(--or-attee-ink)"
      strokeWidth="7"
    />
    <circle cx="230" cy="298" r="22" fill="none" stroke="var(--or-gold)" strokeWidth="4" />
    <path
      d="M216 290c4-6 10-10 17-12"
      fill="none"
      stroke="var(--or-surface)"
      strokeWidth="4"
      strokeLinecap="round"
      opacity=".8"
    />
  </g>
);

const WATERING = (
  <g className="attee-accessory">
    <path
      d="M42 302c-10 0-17 6-17 15s7 15 17 15h6"
      fill="none"
      stroke="var(--or-attee-ink)"
      strokeWidth="8"
      strokeLinecap="round"
    />
    <rect
      x="20"
      y="292"
      width="64"
      height="44"
      rx="10"
      fill="var(--or-attee-gold)"
      stroke="var(--or-attee-ink)"
      strokeWidth="6"
    />
    <path
      d="M83 302l34-17"
      fill="none"
      stroke="var(--or-attee-ink)"
      strokeWidth="12"
      strokeLinecap="round"
    />
    <path
      d="M83 302l34-17"
      fill="none"
      stroke="var(--or-attee-gold)"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      d="M126 292c2 7 2 13 0 19M137 289c2 7 2 13 0 19M148 292c2 6 2 11 0 16"
      fill="none"
      stroke="var(--or-focus)"
      strokeWidth="4"
      strokeLinecap="round"
      className="att-e-water-drops"
    />
    <path
      d="M164 388c0-16 3-29 9-40"
      fill="none"
      stroke="var(--or-attee-leaf)"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      d="M173 354c-14-5-24-1-30 10 13 4 24 1 30-10ZM173 352c7-13 18-18 31-15-3 14-14 21-31 15Z"
      fill="var(--or-attee-leaf)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
      strokeLinejoin="round"
    />
  </g>
);

const PHOTO = (
  <g className="attee-accessory" transform="rotate(7 238 286)">
    <rect
      x="204"
      y="242"
      width="66"
      height="80"
      rx="6"
      fill="var(--or-surface)"
      stroke="var(--or-attee-ink)"
      strokeWidth="6"
    />
    <rect x="213" y="251" width="48" height="38" rx="3" fill="var(--or-gold-pale)" />
    <circle cx="226" cy="265" r="6" fill="var(--or-attee-gold)" />
    <path d="M214 288l14-15 10 9 9-11 14 17z" fill="var(--or-attee-leaf)" opacity=".85" />
    <path
      d="M216 302h42M216 312h27"
      fill="none"
      stroke="var(--or-gold-decor)"
      strokeWidth="4"
      strokeLinecap="round"
      opacity=".7"
    />
  </g>
);

const BOOK = (
  <g className="attee-accessory">
    <path
      d="M72 356c26-12 52-12 78 0 26-12 52-12 78 0v44c-26-10-52-10-78 2-26-12-52-12-78-2z"
      fill="var(--or-surface)"
      stroke="var(--or-attee-ink)"
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path d="M150 356v46" fill="none" stroke="var(--or-attee-ink)" strokeWidth="5" />
    <path
      d="M88 368c18-5 34-5 50 0M162 368c16-5 32-5 50 0M88 382c18-5 34-5 50 0M162 382c16-5 32-5 50 0"
      fill="none"
      stroke="var(--or-gold-decor)"
      strokeWidth="4"
      strokeLinecap="round"
      opacity=".7"
    />
    <path
      d="M224 306l22 22-8 8-22-22z"
      fill="var(--or-accent)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path
      d="M218 336l6-22 14 14z"
      fill="var(--or-attee-skin)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
      strokeLinejoin="round"
    />
  </g>
);

const SPARKLES = (
  <g className="attee-accessory att-e-accessory--sparkles">
    <path d="M68 104l7 17 17 7-17 7-7 17-7-17-17-7 17-7z" fill="var(--or-gold)" />
    <path d="M240 78l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="var(--or-accent)" />
    <path d="M262 180l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="var(--or-attee-leaf)" />
  </g>
);

const QUESTION = (
  <text
    x="224"
    y="120"
    fontFamily="serif"
    fontSize="72"
    fontWeight="700"
    fill="var(--or-gold)"
    stroke="var(--or-attee-ink)"
    strokeWidth="2"
  >
    ?
  </text>
);

const POINT = (
  <g className="attee-accessory">
    <path
      d="M236 300c34 2 52 16 56 40"
      fill="none"
      stroke="var(--or-gold)"
      strokeWidth="7"
      strokeLinecap="round"
      strokeDasharray="2 12"
    />
    <path
      d="M286 324l12 20-23 2z"
      fill="var(--or-gold)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
      strokeLinejoin="round"
    />
  </g>
);

const CAKE = (
  <g className="attee-accessory">
    <ellipse
      cx="150"
      cy="392"
      rx="62"
      ry="8"
      fill="var(--or-surface)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
    />
    <rect
      x="104"
      y="352"
      width="92"
      height="38"
      rx="8"
      fill="var(--or-accent-soft)"
      stroke="var(--or-attee-ink)"
      strokeWidth="6"
    />
    <path
      d="M105 360c12 10 22 2 30 10 8 7 16 0 24 6 8 5 16-2 24-6 6-3 10-4 13-3"
      fill="none"
      stroke="var(--or-surface)"
      strokeWidth="7"
      strokeLinecap="round"
    />
    <rect
      x="121"
      y="326"
      width="8"
      height="28"
      rx="3"
      fill="var(--or-accent)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
    />
    <rect
      x="171"
      y="326"
      width="8"
      height="28"
      rx="3"
      fill="var(--or-accent)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
    />
    <ellipse cx="125" cy="318" rx="6" ry="10" fill="var(--or-attee-orange)" />
    <ellipse cx="175" cy="318" rx="6" ry="10" fill="var(--or-attee-orange)" />
  </g>
);

const GIFT = (
  <g className="attee-accessory">
    <rect
      x="102"
      y="344"
      width="96"
      height="50"
      rx="8"
      fill="var(--or-gold-pale)"
      stroke="var(--or-attee-ink)"
      strokeWidth="6"
    />
    <rect x="140" y="344" width="20" height="50" fill="var(--or-accent)" opacity=".85" />
    <path
      d="M150 344c-22-4-34-16-26-27 8-9 24 1 26 27ZM150 344c22-4 34-16 26-27-8-9-24 1-26 27Z"
      fill="var(--or-accent-soft)"
      stroke="var(--or-attee-ink)"
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <circle
      cx="150"
      cy="344"
      r="7"
      fill="var(--or-gold)"
      stroke="var(--or-attee-ink)"
      strokeWidth="4"
    />
  </g>
);

const ZZZ = (
  <g
    className="attee-accessory att-e-accessory--zzz"
    fill="var(--or-gold)"
    fontFamily="serif"
    fontWeight="700"
  >
    <text x="228" y="130" fontSize="34">
      z
    </text>
    <text x="250" y="102" fontSize="44">
      z
    </text>
    <text x="274" y="70" fontSize="54">
      Z
    </text>
  </g>
);

const ACCESSORY_NODES: Record<Exclude<AtteeMascotAccessory, null>, ReactNode> = {
  wave: WAVE_LINES,
  magnifier: MAGNIFIER,
  watering: WATERING,
  photo: PHOTO,
  book: BOOK,
  sparkles: SPARKLES,
  question: QUESTION,
  point: POINT,
  cake: CAKE,
  gift: GIFT,
  zzz: ZZZ,
};

export function AtteeMascotAccessory({ accessory }: { accessory: AtteeMascotAccessory }) {
  return <>{accessory ? ACCESSORY_NODES[accessory] : null}</>;
}
