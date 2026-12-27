"use client";

import { useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeDirectoryMember } from "../types";
import { buildTreeMemberCardDisplay } from "../utils/build-tree-member-card-view";
import { buildTreeTemporaryViewMotion } from "../utils/tree-temporary-view-motion";
import { TreeMemberPortrait } from "./tree-member-portrait";

export type TreeTemporaryMemberViewProps = {
  familyId: string;
  member: TreeDirectoryMember;
  onBack: () => void;
};

/**
 * Temporary read-only view for a member outside the active branch. The branch
 * canvas stays mounted (hidden) underneath, so returning restores the exact
 * viewport, folding, and selected member without changing the configured root.
 */
export function TreeTemporaryMemberView({
  familyId,
  member,
  onBack,
}: TreeTemporaryMemberViewProps) {
  const reduceMotion = useReducedMotion();
  const motionSpec = buildTreeTemporaryViewMotion(Boolean(reduceMotion));
  const display = buildTreeMemberCardDisplay(member, {
    rootMemberIds: [],
    selectedMemberId: null,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      document.getElementById("tree-temporary-view")?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [member.memberId]);

  return (
    <motion.section
      id="tree-temporary-view"
      tabIndex={-1}
      aria-labelledby="tree-temporary-heading"
      initial={motionSpec.initial}
      animate={motionSpec.animate}
      exit={{ ...motionSpec.exit, transition: motionSpec.exitTransition }}
      transition={motionSpec.transition}
      className="our-tree-temp-panel flex scroll-mt-20 flex-col gap-4 rounded-[22px] border border-gold-soft/70 p-4 shadow-soft outline-none focus-visible:ring-2 focus-visible:ring-focus sm:p-5 md:scroll-mt-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-[1_1_15rem] flex-col gap-1">
          <p className="text-meta font-medium text-primary">{TREE_CONTENT.temporaryViewEyebrow}</p>
          <h2
            id="tree-temporary-heading"
            className="break-words font-serif text-h2 font-semibold text-foreground"
          >
            {display.nickname}
          </h2>
          <p className="text-body text-ink-2">{TREE_CONTENT.temporaryViewDescription}</p>
        </div>
        <Button type="button" variant="secondary" onClick={onBack} className="shrink-0">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4">
            <path
              d="M15 5l-7 7 7 7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {TREE_CONTENT.temporaryViewBackLabel}
        </Button>
      </div>
      <div className="our-tree-temp-sheet flex flex-col gap-4 rounded-2xl p-3 sm:flex-row sm:items-start sm:p-4">
        <TreeMemberPortrait
          initial={display.initial}
          variant={display.portraitVariant}
          size="lg"
          className="mx-auto shrink-0 sm:mx-0"
          familyId={familyId}
          mediaId={display.imageMediaId}
          imageAlt={display.nickname}
          imageVariant="preview"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            {display.alias ? <p className="text-meta text-muted">ฉายา: {display.alias}</p> : null}
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="warning">{TREE_CONTENT.searchOutsideBadgeLabel}</Badge>
              <Badge tone={display.lifeStatusTone}>{display.lifeStatusLabel}</Badge>
              <Badge tone={display.generationTone}>{display.generationLabel}</Badge>
            </div>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-meta">
            <dt className="font-medium text-muted">{TREE_CONTENT.factsBirthLabel}</dt>
            <dd className="text-foreground">{display.birthYearLabel}</dd>
            {member.deathYear !== null ? (
              <>
                <dt className="font-medium text-muted">{TREE_CONTENT.factsDeathLabel}</dt>
                <dd className="text-foreground">พ.ศ. {member.deathYear}</dd>
              </>
            ) : null}
            {member.generationConflict ? (
              <>
                <dt className="font-medium text-muted">{TREE_CONTENT.factsGenerationLabel}</dt>
                <dd className="text-danger">
                  {TREE_CONTENT.generationConflictPrefix} {member.computedGeneration}
                  {TREE_CONTENT.generationConflictSuffix}
                </dd>
              </>
            ) : member.hasOverride ? (
              <>
                <dt className="font-medium text-muted">{TREE_CONTENT.factsGenerationLabel}</dt>
                <dd className="text-foreground">{TREE_CONTENT.generationOverrideLabel}</dd>
              </>
            ) : null}
          </dl>
          <div className="flex flex-col gap-1.5">
            <ButtonLink
              href={`/families/${familyId}/members/${member.memberId}`}
              variant="secondary"
              className="w-full"
            >
              {TREE_CONTENT.profileLinkLabel}
            </ButtonLink>
            <p className="text-meta text-muted">{TREE_CONTENT.temporaryViewProfileNote}</p>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
