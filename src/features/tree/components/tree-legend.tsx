import { joinClassNames } from "@/lib/styles/join-class-names";
import { TREE_CONTENT } from "../constants/tree-content";
import { TREE_LEGEND_ITEMS, type TreeLegendItemId } from "../constants/tree-display";

const LEGEND_LEAF_PATH = "M0 0 C9 -18 30 -21 38 -8 C26 6 11 9 0 0 Z";
const LEGEND_BRANCH_PATH = "M3 15 C14 9 29 18 48 11";

function TreeLegendIcon({ id }: { id: TreeLegendItemId }) {
  return (
    <svg
      width="52"
      height="24"
      viewBox="0 0 52 24"
      aria-hidden="true"
      className="shrink-0 text-primary"
    >
      <path
        d={LEGEND_BRANCH_PATH}
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <g transform="translate(18 10) rotate(-48) scale(0.28)">
        <path
          d={LEGEND_LEAF_PATH}
          fill="var(--or-attee-leaf)"
          stroke="var(--or-primary)"
          strokeWidth="1.4"
          opacity="0.82"
        />
      </g>
      <g transform="translate(31 15) rotate(122) scale(0.28)">
        <path
          d={LEGEND_LEAF_PATH}
          fill="var(--or-attee-leaf)"
          stroke="var(--or-primary)"
          strokeWidth="1.4"
          opacity="0.6"
        />
      </g>
      {id === "partner" ? (
        <>
          <g transform="translate(7 12) rotate(-52) scale(0.22)">
            <path
              d={LEGEND_LEAF_PATH}
              fill="var(--or-attee-leaf)"
              stroke="var(--or-primary)"
              strokeWidth="1.4"
              opacity="0.72"
            />
          </g>
          <g transform="translate(43 14) rotate(126) scale(0.22)">
            <path
              d={LEGEND_LEAF_PATH}
              fill="var(--or-attee-leaf)"
              stroke="var(--or-primary)"
              strokeWidth="1.4"
              opacity="0.72"
            />
          </g>
          <circle
            cx="26"
            cy="12.5"
            r="9.8"
            fill="var(--or-surface)"
            stroke="var(--or-gold-decor)"
            strokeWidth="1.3"
          />
          <path
            d="M26 16.5 C24.2 14.9 20.9 12.8 20.9 10.1 C20.9 7.2 24.2 7.1 26 9.7 C27.8 7.1 31.1 7.2 31.1 10.1 C31.1 12.8 27.8 14.9 26 16.5 Z"
            fill="var(--or-gold-decor)"
          />
        </>
      ) : null}
      {id === "former" ? (
        <>
          <g transform="translate(7 12) rotate(-52) scale(0.22)">
            <path
              d={LEGEND_LEAF_PATH}
              fill="var(--or-attee-leaf)"
              stroke="var(--or-primary)"
              strokeWidth="1.4"
              opacity="0.72"
            />
          </g>
          <g transform="translate(43 14) rotate(126) scale(0.22)">
            <path
              d={LEGEND_LEAF_PATH}
              fill="var(--or-attee-leaf)"
              stroke="var(--or-primary)"
              strokeWidth="1.4"
              opacity="0.72"
            />
          </g>
          <circle
            cx="26"
            cy="12.5"
            r="9.8"
            fill="var(--or-surface)"
            stroke="var(--or-accent)"
            strokeWidth="1.3"
          />
          <g transform="translate(24.8 12.5) rotate(-16)">
            <path
              d="M0 4.9 C-1.5 3.4 -4.9 1.2 -4.9 -1.7 C-4.9 -4.5 -2.4 -5.1 -0.8 -3.4 L0.4 -1.7 L-1 0 L0.1 1.4 L-0.6 2.6 Z"
              fill="var(--or-accent)"
            />
          </g>
          <g transform="translate(27.2 12.5) rotate(16)">
            <path
              d="M0 4.9 C1.5 3.4 4.9 1.2 4.9 -1.7 C4.9 -4.5 2.4 -5.1 0.8 -3.4 L-0.4 -1.7 L1 0 L-0.1 1.4 L0.6 2.6 Z"
              fill="var(--or-accent)"
            />
          </g>
        </>
      ) : null}
    </svg>
  );
}

/**
 * Compact legend below the canvas: three living-tree relationship forms
 * (parent branch + leaves, partner branch + heart, former branch + broken
 * heart) so meaning never relies on color alone.
 */
export function TreeLegend({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="tree-legend-heading"
      className={joinClassNames("px-3 py-2.5 sm:px-4", className)}
    >
      <h2 id="tree-legend-heading" className="sr-only">
        {TREE_CONTENT.legendTitle}
      </h2>
      <p className="sr-only">{TREE_CONTENT.legendDescription}</p>
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {TREE_LEGEND_ITEMS.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-1.5 text-meta leading-tight text-ink-2"
          >
            <TreeLegendIcon id={item.id} />
            <span className="whitespace-nowrap">{item.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
