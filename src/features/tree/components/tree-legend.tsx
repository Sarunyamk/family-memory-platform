import { joinClassNames } from "@/lib/styles/join-class-names";
import { TREE_CONTENT } from "../constants/tree-content";
import { TREE_EDGE_DASH, TREE_LEGEND_ITEMS } from "../constants/tree-display";

/**
 * Compact legend below the canvas: text + dash/label samples so relationship
 * meaning never relies on color alone.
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
      <ul className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {TREE_LEGEND_ITEMS.map((item) => (
          <li
            key={`${item.kind}:${item.subtype}`}
            className="flex items-center gap-1.5 text-meta leading-tight text-ink-2"
          >
            <svg
              width="34"
              height="12"
              viewBox="0 0 34 12"
              aria-hidden="true"
              className={joinClassNames(
                "shrink-0",
                item.kind === "parent_child" ? "text-gold" : "text-accent",
              )}
            >
              <line
                x1="2"
                y1="6"
                x2={item.kind === "parent_child" ? "25" : "32"}
                y2="6"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeDasharray={TREE_EDGE_DASH[item.subtype]}
              />
              {item.kind === "parent_child" ? (
                <path
                  d="M26 2.5 L32 6 L26 9.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}
            </svg>
            <span className="whitespace-nowrap">{item.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
