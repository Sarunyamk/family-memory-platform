import type { BoardTheme } from "../types";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type BoardThemeArtProps = {
  theme: BoardTheme;
  className?: string;
};

/**
 * Original paper-cut theme artwork shared by wall sheets, theme pickers, and
 * the read-only board stage. Each theme layer uses CSS custom properties from
 * globals.css so no raw colors live in TSX and all three themes stay in sync.
 */
export function BoardThemeArt({ theme, className }: BoardThemeArtProps) {
  return (
    <svg
      viewBox="0 0 420 300"
      preserveAspectRatio="xMidYMid slice"
      className={joinClassNames("our-board-art", className)}
      data-board-theme={theme}
      aria-hidden="true"
      focusable="false"
    >
      <g className="our-board-art-layer our-board-art-layer--memory">
        <rect width="420" height="300" fill="var(--our-board-paper)" />
        <circle cx="28" cy="34" r="46" fill="var(--our-board-wash)" opacity="0.8" />
        <circle cx="394" cy="270" r="58" fill="var(--our-board-wash-2)" opacity="0.8" />
        <path
          d="M84 148C80 98 112 54 170 44C220 35 272 48 314 58C360 68 386 104 376 152C367 198 334 236 282 244C230 252 196 238 148 247C98 256 66 222 72 182C75 168 85 160 84 148Z"
          fill="var(--our-board-blob-b)"
          opacity="0.35"
          transform="translate(4 7)"
        />
        <path
          className="our-board-art-blob"
          d="M84 148C80 98 112 54 170 44C220 35 272 48 314 58C360 68 386 104 376 152C367 198 334 236 282 244C230 252 196 238 148 247C98 256 66 222 72 182C75 168 85 160 84 148Z"
          fill="var(--our-board-blob-a)"
          stroke="var(--our-board-cream)"
          strokeWidth="12"
          strokeLinejoin="round"
        />
        <g fill="var(--our-board-cream)" opacity="0.24">
          <circle cx="150" cy="82" r="2" />
          <circle cx="236" cy="72" r="1.6" />
          <circle cx="302" cy="98" r="2.1" />
          <circle cx="330" cy="160" r="1.5" />
          <circle cx="142" cy="210" r="1.7" />
          <circle cx="214" cy="220" r="1.4" />
          <circle cx="296" cy="204" r="2" />
          <path d="M270 82c5-6 11-6 16-2-5 5-11 5-16 2z" opacity="0.7" />
          <path d="M118 176c0-6 3-10 9-11-1 6-4 10-9 11z" opacity="0.7" />
        </g>
        <g>
          <path
            d="M34 92c14-22 28-40 48-50"
            fill="none"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M42 76c-11-4-18-11-21-21 11 1 19 8 21 21z"
            fill="var(--our-board-leaf)"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="1.6"
          />
          <path
            d="M51 62c6-12 16-18 29-19-3 12-13 20-29 19z"
            fill="var(--our-board-leaf-dark)"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="1.6"
          />
          <path
            d="M61 50c-5-8-5-15-2-22 8 5 11 13 2 22z"
            fill="var(--our-board-leaf-light)"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="1.6"
          />
          <circle
            cx="32"
            cy="94"
            r="10.5"
            fill="var(--our-board-gold)"
            stroke="var(--our-board-accent-deep)"
            strokeWidth="2"
          />
          <path
            d="M32 84c4-6 10-7 15-4-4 5-9 7-15 4z"
            fill="var(--our-board-leaf)"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="1.5"
          />
          <path
            d="M27 92c4-2 7-2 10 0"
            fill="none"
            stroke="var(--our-board-gold-deep)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
        <g transform="translate(344 18) rotate(7)">
          <rect
            x="0"
            y="0"
            width="46"
            height="55"
            rx="4"
            fill="var(--our-board-cream)"
            stroke="var(--our-board-frame)"
            strokeWidth="1.5"
          />
          <rect x="6" y="7" width="34" height="33" rx="2" fill="var(--our-board-paper)" />
          <circle cx="14" cy="15" r="4.5" fill="var(--our-board-gold)" />
          <path d="M6 33c7-9 12-12 19-6 4 3 8 2 15-3v16H6z" fill="var(--our-board-leaf)" />
          <rect
            x="13"
            y="-3"
            width="22"
            height="7"
            rx="1"
            fill="var(--our-board-gold)"
            opacity="0.85"
          />
          <circle cx="22" cy="49" r="1.5" fill="var(--our-board-muted)" />
        </g>
        <g transform="translate(11 222) rotate(-7)">
          <rect
            x="0"
            y="0"
            width="45"
            height="43"
            rx="4"
            fill="var(--our-board-gold)"
            opacity="0.55"
            stroke="var(--our-board-gold-deep)"
            strokeWidth="1.5"
          />
          <circle
            cx="22"
            cy="20"
            r="7"
            fill="none"
            stroke="var(--our-board-accent)"
            strokeWidth="2"
          />
          <path
            d="M22 13c0 5 0 9 0 14M15 20h14"
            stroke="var(--our-board-accent)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
        <g transform="translate(29 238) rotate(6)">
          <rect
            x="0"
            y="0"
            width="47"
            height="41"
            rx="4"
            fill="var(--our-board-cream)"
            stroke="var(--our-board-frame)"
            strokeWidth="1.5"
          />
          <rect x="5" y="5" width="37" height="22" rx="2" fill="var(--our-board-blob-a)" />
          <circle cx="32" cy="12" r="4" fill="var(--our-board-gold)" />
          <path d="M7 25c8-10 15-12 22-4 4 4 8 3 13-2v8H7z" fill="var(--our-board-leaf)" />
          <rect x="15" y="32" width="17" height="2.5" rx="1.2" fill="var(--our-board-muted)" />
        </g>
        <g>
          <path
            d="M378 252c10-22 20-36 34-44"
            fill="none"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M379 252c-7-12-16-18-28-20 3 12 13 20 28 20z"
            fill="var(--our-board-leaf)"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="1.5"
          />
          <path
            d="M390 224c4-11 11-17 22-19-2 11-9 18-22 19z"
            fill="var(--our-board-gold)"
            stroke="var(--our-board-accent-deep)"
            strokeWidth="1.5"
          />
          <path
            d="M372 268l4 7 7 1-5 5 1 7-7-3-6 3 1-7-5-5 7-1z"
            fill="var(--our-board-gold-deep)"
            opacity="0.9"
          />
        </g>
        <g fill="var(--our-board-gold-deep)" opacity="0.85">
          <circle cx="332" cy="20" r="2" />
          <circle cx="392" cy="94" r="1.8" />
          <circle cx="94" cy="22" r="1.5" />
          <circle cx="18" cy="184" r="1.8" />
          <path d="M88 14l1.5 4.5L94 20l-4.5 1.5L88 26l-1.5-4.5L82 20l4.5-1.5z" />
          <path d="M366 208l1.2 3.6 3.6 1.2-3.6 1.2-1.2 3.6-1.2-3.6-3.6-1.2 3.6-1.2z" />
        </g>
      </g>

      <g className="our-board-art-layer our-board-art-layer--good_day">
        <rect width="420" height="300" fill="var(--our-board-paper)" />
        <circle cx="30" cy="278" r="58" fill="var(--our-board-wash)" opacity="0.8" />
        <circle cx="392" cy="38" r="48" fill="var(--our-board-wash-2)" opacity="0.85" />
        <path
          d="M86 150C80 100 116 56 174 46C224 37 274 50 316 60C360 71 386 106 375 154C366 200 332 236 280 244C228 252 194 238 148 247C98 256 68 222 74 182C77 168 88 162 86 150Z"
          fill="var(--our-board-blob-b)"
          opacity="0.35"
          transform="translate(4 7)"
        />
        <path
          className="our-board-art-blob"
          d="M86 150C80 100 116 56 174 46C224 37 274 50 316 60C360 71 386 106 375 154C366 200 332 236 280 244C228 252 194 238 148 247C98 256 68 222 74 182C77 168 88 162 86 150Z"
          fill="var(--our-board-blob-a)"
          stroke="var(--our-board-cream)"
          strokeWidth="12"
          strokeLinejoin="round"
        />
        <g fill="var(--our-board-cream)" opacity="0.22">
          <circle cx="150" cy="84" r="2" />
          <circle cx="228" cy="72" r="1.6" />
          <circle cx="298" cy="96" r="2" />
          <circle cx="336" cy="150" r="1.6" />
          <circle cx="140" cy="208" r="1.8" />
          <circle cx="212" cy="220" r="1.4" />
          <path d="M238 90c6-5 12-4 16 0-5 4-11 4-16 0z" opacity="0.75" />
          <path d="M116 170c8-3 14-2 20 2-7 4-14 3-20-2z" opacity="0.75" />
        </g>
        <g>
          <circle
            cx="38"
            cy="42"
            r="15"
            fill="var(--our-board-gold)"
            stroke="var(--our-board-gold-deep)"
            strokeWidth="1.8"
          />
          <g stroke="var(--our-board-gold-deep)" strokeWidth="2.4" strokeLinecap="round">
            <path d="M38 17v-6M38 67v6M13 42H7M63 42h6M20 24l-4-4M56 24l4-4M20 60l-4 4M56 60l4 4" />
          </g>
          <path
            d="M24 78c10-10 19-12 28-6-7 9-16 11-28 6z"
            fill="var(--our-board-leaf)"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="1.5"
          />
        </g>
        <g>
          <path
            d="M366 26l12 24-14 20-12-22z"
            fill="var(--our-board-cream)"
            stroke="var(--our-board-accent)"
            strokeWidth="1.8"
          />
          <path d="M366 26l-2 44M352 48l26-2" stroke="var(--our-board-accent)" strokeWidth="1.5" />
          <path
            d="M362 74c-14 15-8 24-20 35"
            fill="none"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
            strokeLinecap="round"
          />
          <path d="M354 87l-7-3 1 8zM352 99l6-4-4-5z" fill="var(--our-board-gold)" />
        </g>
        <g>
          <path
            d="M372 240c-5-13-1-22 9-24 10 2 14 11 9 24-3 8-6 10-9 12-3-2-6-4-9-12z"
            fill="var(--our-board-accent)"
            stroke="var(--our-board-accent-deep)"
            strokeWidth="1.5"
          />
          <path
            d="M392 251c-4-10-1-17 7-18 8 1 11 8 7 18-2 6-4 8-7 9-3-1-5-3-7-9z"
            fill="var(--our-board-gold)"
            stroke="var(--our-board-gold-deep)"
            strokeWidth="1.5"
          />
          <path
            d="M381 253c0 13-4 22 3 36M399 261c1 9 4 17-1 27"
            fill="none"
            stroke="var(--our-board-accent-deep)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="381" cy="265" r="2.4" fill="var(--our-board-gold)" />
          <circle cx="383" cy="277" r="2.2" fill="var(--our-board-accent)" />
        </g>
        <g>
          <path
            d="M36 286c-1-16 1-31 6-45M54 288c0-12-1-23-6-34"
            fill="none"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <g transform="translate(42 236)">
            <circle cx="0" cy="-8" r="5" fill="var(--our-board-cream)" />
            <circle cx="8" cy="-3" r="5" fill="var(--our-board-cream)" />
            <circle cx="5" cy="7" r="5" fill="var(--our-board-cream)" />
            <circle cx="-5" cy="7" r="5" fill="var(--our-board-cream)" />
            <circle cx="-8" cy="-3" r="5" fill="var(--our-board-cream)" />
            <circle cx="0" cy="1" r="4" fill="var(--our-board-gold)" />
          </g>
          <g transform="translate(60 250) scale(.8)">
            <circle cx="0" cy="-8" r="5" fill="var(--our-board-gold)" />
            <circle cx="8" cy="-3" r="5" fill="var(--our-board-gold)" />
            <circle cx="5" cy="7" r="5" fill="var(--our-board-gold)" />
            <circle cx="-5" cy="7" r="5" fill="var(--our-board-gold)" />
            <circle cx="-8" cy="-3" r="5" fill="var(--our-board-gold)" />
            <circle cx="0" cy="1" r="4" fill="var(--our-board-accent)" />
          </g>
          <path
            d="M27 260c-7-3-12-7-15-14 8 1 13 6 15 14zM25 274c7-3 12-8 14-15-8 2-12 8-14 15z"
            fill="var(--our-board-leaf)"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="1.3"
          />
        </g>
        <g fill="var(--our-board-gold-deep)" opacity="0.9">
          <circle cx="316" cy="20" r="2" />
          <circle cx="18" cy="150" r="1.8" />
          <circle cx="398" cy="182" r="1.7" />
          <circle cx="104" cy="18" r="1.5" />
          <path d="M340 264l1.3 4 4 1.3-4 1.3-1.3 4-1.3-4-4-1.3 4-1.3z" />
        </g>
      </g>

      <g className="our-board-art-layer our-board-art-layer--travel">
        <rect width="420" height="300" fill="var(--our-board-paper)" />
        <circle cx="28" cy="32" r="52" fill="var(--our-board-wash)" opacity="0.8" />
        <circle cx="386" cy="272" r="62" fill="var(--our-board-wash-2)" opacity="0.85" />
        <path
          d="M82 150C80 100 112 56 172 46C224 37 274 50 316 60C360 71 386 106 375 154C366 200 332 236 280 244C228 252 194 238 148 247C98 256 68 222 74 182C77 168 88 162 82 150Z"
          fill="var(--our-board-blob-b)"
          opacity="0.35"
          transform="translate(4 7)"
        />
        <path
          className="our-board-art-blob"
          d="M82 150C80 100 112 56 172 46C224 37 274 50 316 60C360 71 386 106 375 154C366 200 332 236 280 244C228 252 194 238 148 247C98 256 68 222 74 182C77 168 88 162 82 150Z"
          fill="var(--our-board-blob-a)"
          stroke="var(--our-board-cream)"
          strokeWidth="12"
          strokeLinejoin="round"
        />
        <g fill="none" stroke="var(--our-board-cream)" opacity="0.14" strokeWidth="1.2">
          <path d="M92 182c34-44 82-52 124-22 40 28 80 16 120-18" />
          <path d="M84 198c42-50 94-60 143-25 38 27 78 18 120-14" />
          <path d="M262 230c28-28 58-36 94-24" />
        </g>
        <path
          d="M100 118c52-38 108-42 170-12 34 16 64 14 96-4"
          fill="none"
          stroke="var(--our-board-gold)"
          strokeWidth="1.5"
          opacity="0.28"
          strokeDasharray="2 6"
          strokeLinecap="round"
        />
        <g fill="var(--our-board-cream)" opacity="0.22">
          <circle cx="152" cy="86" r="1.8" />
          <circle cx="232" cy="70" r="1.5" />
          <circle cx="300" cy="100" r="2" />
          <circle cx="334" cy="156" r="1.6" />
          <circle cx="144" cy="212" r="1.7" />
          <circle cx="216" cy="222" r="1.4" />
          <path d="M286 226c6-6 12-7 18-3-5 5-11 6-18 3z" opacity="0.7" />
        </g>
        <g>
          <path
            d="M34 66c10-20 27-30 48-28 18 2 26 12 20 24-6 13-26 18-46 14"
            fill="none"
            stroke="var(--our-board-accent)"
            strokeWidth="1.8"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
          <path
            d="M48 48l29-14-12 27-6-9z"
            fill="var(--our-board-cream)"
            stroke="var(--our-board-accent-deep)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M65 52l12-18-12 27z"
            fill="var(--our-board-gold)"
            stroke="var(--our-board-accent-deep)"
            strokeWidth="1.2"
          />
        </g>
        <g transform="translate(342 16) rotate(7)">
          <rect
            x="0"
            y="0"
            width="48"
            height="56"
            rx="3"
            fill="var(--our-board-wash-2)"
            stroke="var(--our-board-frame)"
            strokeWidth="1.3"
            strokeDasharray="2 2"
          />
          <rect
            x="4"
            y="4"
            width="40"
            height="48"
            rx="2"
            fill="var(--our-board-cream)"
            stroke="var(--our-board-frame)"
          />
          <circle cx="34" cy="15" r="5" fill="var(--our-board-gold)" />
          <path d="M8 40l10-13 7 7 6-9 10 15z" fill="var(--our-board-leaf)" />
          <path d="M8 40h34" stroke="var(--our-board-leaf-dark)" strokeWidth="1.5" />
          <rect x="12" y="45" width="22" height="2.5" rx="1" fill="var(--our-board-frame)" />
        </g>
        <g transform="translate(382 42) rotate(-8)">
          <rect
            x="0"
            y="0"
            width="29"
            height="33"
            rx="3"
            fill="var(--our-board-accent)"
            opacity="0.92"
          />
          <path d="M5 22l7-10 5 5 5-8 4 13z" fill="var(--our-board-cream)" opacity="0.9" />
          <circle cx="21" cy="9" r="3" fill="var(--our-board-gold)" />
        </g>
        <g transform="translate(40 250)">
          <circle
            cx="0"
            cy="0"
            r="22"
            fill="var(--our-board-cream)"
            stroke="var(--our-board-leaf-dark)"
            strokeWidth="2.2"
          />
          <circle
            cx="0"
            cy="0"
            r="17"
            fill="none"
            stroke="var(--our-board-gold-deep)"
            strokeWidth="1.4"
            strokeDasharray="2 3"
          />
          <path d="M0-14l4 10-4 4-4-4z" fill="var(--our-board-accent)" />
          <path d="M0 14l-4-10 4-4 4 4z" fill="var(--our-board-leaf-dark)" />
          <circle cx="0" cy="0" r="2.2" fill="var(--our-board-ink)" />
          <path
            d="M-26-8l4-4M26-8l-4-4"
            stroke="var(--our-board-gold-deep)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
        <g transform="translate(328 240) rotate(-6)">
          <rect
            x="0"
            y="0"
            width="72"
            height="33"
            rx="4"
            fill="var(--our-board-cream)"
            stroke="var(--our-board-frame)"
            strokeWidth="1.4"
          />
          <circle cx="0" cy="16.5" r="4" fill="var(--our-board-paper)" />
          <circle cx="72" cy="16.5" r="4" fill="var(--our-board-paper)" />
          <path
            d="M20 5v23"
            stroke="var(--our-board-frame)"
            strokeWidth="1.2"
            strokeDasharray="2 3"
          />
          <rect x="26" y="9" width="34" height="4" rx="2" fill="var(--our-board-leaf-dark)" />
          <rect x="26" y="17" width="22" height="3" rx="1.5" fill="var(--our-board-frame)" />
          <circle cx="65" cy="23" r="3" fill="var(--our-board-gold)" />
        </g>
        <g fill="var(--our-board-gold-deep)" opacity="0.9">
          <circle cx="312" cy="24" r="1.8" />
          <circle cx="16" cy="132" r="1.6" />
          <circle cx="404" cy="204" r="1.8" />
          <path d="M106 20l1.2 3.6 3.6 1.2-3.6 1.2-1.2 3.6-1.2-3.6-3.6-1.2 3.6-1.2z" />
          <path d="M398 144l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
        </g>
      </g>
    </svg>
  );
}
