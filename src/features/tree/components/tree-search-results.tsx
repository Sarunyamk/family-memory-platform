"use client";

import { motion, useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MOTION_MOODS } from "@/lib/constants/ui/motion";
import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeDirectoryMember, TreeMemberView } from "../types";
import { buildTreeMemberCardDisplay } from "../utils/build-tree-member-card-view";
import { TreeMemberPortrait } from "./tree-member-portrait";

export type TreeSearchResultsProps = {
  familyId: string;
  matches: readonly TreeMemberView[];
  outsideMatches: readonly TreeDirectoryMember[];
  rootMemberIds: readonly string[];
  selectedMemberId: string | null;
  onFocusMember: (memberId: string) => void;
  onOpenTemporaryMember: (memberId: string) => void;
};

function buildSearchCountText(
  insideCount: number,
  outsideCount: number,
): { total: number; text: string } {
  const total = insideCount + outsideCount;
  const segments = [
    insideCount > 0 ? `${insideCount} ${TREE_CONTENT.searchResultInBranchLabel}` : null,
    outsideCount > 0 ? `${outsideCount} ${TREE_CONTENT.searchResultOutsideLabel}` : null,
  ].filter((segment): segment is string => segment !== null);
  const detail = segments.length > 0 ? ` (${segments.join(" · ")})` : "";
  return {
    total,
    text: `${TREE_CONTENT.searchResultCountPrefix} ${total} ${TREE_CONTENT.searchResultCountSuffix}${detail}`,
  };
}

/**
 * Family-wide search: selects branch cards directly, or opens a temporary
 * read-only view for people outside the active branch without changing root.
 */
export function TreeSearchResults({
  familyId,
  matches,
  outsideMatches,
  rootMemberIds,
  selectedMemberId,
  onFocusMember,
  onOpenTemporaryMember,
}: TreeSearchResultsProps) {
  const reduceMotion = useReducedMotion();
  const count = buildSearchCountText(matches.length, outsideMatches.length);

  return (
    <motion.section
      aria-label={TREE_CONTENT.searchResultsLabel}
      initial={reduceMotion ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : MOTION_MOODS.neutral.seconds,
        ease: MOTION_MOODS.neutral.ease,
      }}
      className="flex flex-col gap-3 rounded-[22px] border border-gold-soft/70 bg-surface/95 p-4 shadow-soft backdrop-blur"
    >
      <p role="status" aria-live="polite" className="text-label font-semibold text-foreground">
        {count.text}
      </p>
      {count.total === 0 ? (
        <p className="text-body text-muted">{TREE_CONTENT.searchNoResults}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {matches.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <h3 className="text-meta font-semibold text-muted">
                {TREE_CONTENT.searchInsideHeading}
              </h3>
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
                          familyId={familyId}
                          mediaId={display.imageMediaId}
                          imageAlt={display.nickname}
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
            </div>
          ) : null}
          {outsideMatches.length > 0 ? (
            <div className="flex flex-col gap-1.5 border-t border-gold-soft/60 pt-3">
              <div className="flex flex-col gap-1">
                <h3 className="text-meta font-semibold text-muted">
                  {TREE_CONTENT.searchOutsideHeading}
                </h3>
                <p className="text-meta text-muted">{TREE_CONTENT.searchOutsideNote}</p>
              </div>
              <ul className="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
                {outsideMatches.map((member) => {
                  const display = buildTreeMemberCardDisplay(member, {
                    rootMemberIds,
                    selectedMemberId: null,
                  });
                  return (
                    <li
                      key={member.memberId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-background/50 px-2.5 py-2 transition-colors hover:bg-gold-pale/40"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <TreeMemberPortrait
                          initial={display.initial}
                          variant={display.portraitVariant}
                          size="sm"
                          familyId={familyId}
                          mediaId={display.imageMediaId}
                          imageAlt={display.nickname}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-label font-semibold text-foreground">
                              {display.nickname}
                            </p>
                            <Badge tone="warning">{TREE_CONTENT.searchOutsideBadgeLabel}</Badge>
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
                        onClick={() => onOpenTemporaryMember(member.memberId)}
                      >
                        {TREE_CONTENT.searchOutsideActionLabel}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </motion.section>
  );
}
