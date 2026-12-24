"use client";

import { motion, useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MOTION_EASING } from "@/lib/constants/ui/motion";
import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeMemberView } from "../types";
import { buildTreeMemberCardDisplay } from "../utils/build-tree-member-card-view";
import { TreeMemberPortrait } from "./tree-member-portrait";

export type TreeSearchResultsProps = {
  matches: readonly TreeMemberView[];
  rootMemberIds: readonly string[];
  selectedMemberId: string | null;
  onFocusMember: (memberId: string) => void;
};

/** Search results inside the visible branch; choosing one focuses its card. */
export function TreeSearchResults({
  matches,
  rootMemberIds,
  selectedMemberId,
  onFocusMember,
}: TreeSearchResultsProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.section
      aria-label={TREE_CONTENT.searchResultsLabel}
      initial={reduceMotion ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2, ease: MOTION_EASING.out }}
      className="flex flex-col gap-2 rounded-[22px] border border-gold-soft/70 bg-surface/95 p-4 shadow-soft backdrop-blur"
    >
      <p role="status" aria-live="polite" className="text-label font-semibold text-foreground">
        {TREE_CONTENT.searchResultCountPrefix} {matches.length}{" "}
        {TREE_CONTENT.searchResultCountSuffix}
      </p>
      {matches.length === 0 ? (
        <p className="text-body text-muted">{TREE_CONTENT.searchNoResults}</p>
      ) : (
        <ul className="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
          {matches.map((member) => {
            const display = buildTreeMemberCardDisplay(member, {
              rootMemberIds,
              selectedMemberId,
            });
            return (
              <li
                key={member.memberId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/50 px-2.5 py-2 transition-colors hover:bg-gold-pale/40"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <TreeMemberPortrait
                    initial={display.initial}
                    variant={display.portraitVariant}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-label font-semibold text-foreground">
                        {display.nickname}
                      </p>
                      {display.isRoot ? (
                        <Badge tone="accent">{TREE_CONTENT.rootBadgeLabel}</Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-meta text-muted">
                      {display.alias ? `${display.alias} · ` : ""}
                      {display.generationLabel} · {display.lifeYearsLabel}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => onFocusMember(member.memberId)}
                >
                  {TREE_CONTENT.focusInTreeLabel}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </motion.section>
  );
}
