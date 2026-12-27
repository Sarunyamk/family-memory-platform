"use client";

import { motion, useReducedMotion } from "motion/react";
import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { MOTION_MOODS } from "@/lib/constants/ui/motion";
import { TREE_CONTENT } from "../constants/tree-content";
import type { FamilyTreeData, TreeBranchFoldControl } from "../types";
import { handleTreeCardProfileLinkClick } from "@/features/members/utils/card-to-book-intent";
import { buildTreeMemberCardDisplay } from "../utils/build-tree-member-card-view";
import { buildTreeRelationshipSummaries } from "../utils/build-tree-relationship-summaries";
import { TreeMemberPortrait } from "./tree-member-portrait";

export type TreeMemberDetailProps = {
  familyId: string;
  tree: FamilyTreeData;
  selectedMemberId: string | null;
  foldControls: readonly TreeBranchFoldControl[];
  onToggleFold: (branchKey: string) => void;
  onClose: () => void;
};

/** Selected-member paper card with facts, readable relationships, and profile link. */
export function TreeMemberDetail({
  familyId,
  tree,
  selectedMemberId,
  foldControls,
  onToggleFold,
  onClose,
}: TreeMemberDetailProps) {
  const reduceMotion = useReducedMotion();
  const member = tree.members.find((item) => item.memberId === selectedMemberId) ?? null;
  const display = member
    ? buildTreeMemberCardDisplay(member, {
        rootMemberIds: tree.context.rootMemberIds,
        selectedMemberId,
      })
    : null;
  const summaries = member ? buildTreeRelationshipSummaries(tree, member.memberId) : [];

  return display && member ? (
    <motion.aside
      aria-label={TREE_CONTENT.profileFactsHeading}
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : MOTION_MOODS.neutral.seconds,
        ease: MOTION_MOODS.neutral.ease,
      }}
      className="flex flex-col gap-4 rounded-[22px] border border-gold-soft/70 bg-surface p-4 shadow-soft sm:flex-row sm:items-start sm:p-5"
    >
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
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="break-words font-serif text-h2 font-semibold leading-tight text-foreground">
              {display.nickname}
            </h2>
            {display.alias ? <p className="text-meta text-muted">ฉายา: {display.alias}</p> : null}
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={display.lifeStatusTone}>{display.lifeStatusLabel}</Badge>
              <Badge tone={display.generationTone}>{display.generationLabel}</Badge>
              {display.isRoot ? <Badge tone="accent">{TREE_CONTENT.rootBadgeLabel}</Badge> : null}
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label={TREE_CONTENT.closeDetailLabel}
            title={TREE_CONTENT.closeDetailLabel}
            onClick={onClose}
          >
            <span aria-hidden="true" className="text-h3">
              ×
            </span>
          </Button>
        </div>
        {foldControls.length > 0 ? (
          <div className="flex flex-col gap-2 rounded-xl border border-gold-soft/70 bg-background/50 p-3">
            <h3 className="font-serif text-label font-semibold text-foreground">
              {TREE_CONTENT.foldSectionHeading}
            </h3>
            <div className="flex flex-wrap gap-2">
              {foldControls.map((control) => (
                <Button
                  key={control.key}
                  type="button"
                  variant="secondary"
                  onClick={() => onToggleFold(control.key)}
                >
                  {control.collapsed
                    ? `${TREE_CONTENT.foldShowActionPrefix} ${control.toggleCount} ${TREE_CONTENT.foldActionSuffix}`
                    : `${TREE_CONTENT.foldHideActionPrefix} ${control.toggleCount} ${TREE_CONTENT.foldActionSuffix}`}
                </Button>
              ))}
            </div>
            <p className="text-meta text-muted">{TREE_CONTENT.foldFoldedDescendantsHint}</p>
          </div>
        ) : null}
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="flex flex-col gap-3">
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
            <ButtonLink
              href={`/families/${familyId}/members/${member.memberId}`}
              variant="secondary"
              className="w-full"
              onClick={(event) =>
                handleTreeCardProfileLinkClick(event, {
                  familyId,
                  memberId: member.memberId,
                })
              }
            >
              {TREE_CONTENT.profileLinkLabel}
            </ButtonLink>
          </div>
          {summaries.length > 0 ? (
            <div className="flex flex-col gap-1.5 border-t border-gold-soft/60 pt-3 md:border-l md:border-t-0 md:pl-4 md:pt-0">
              <h3 className="font-serif text-label font-semibold text-foreground">
                {TREE_CONTENT.relationshipsHeading}
              </h3>
              <ul className="flex list-disc flex-col gap-1 pl-5 text-meta text-ink-2">
                {summaries.map((summary, index) => (
                  <li key={`${member.memberId}-${index}`}>{summary}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </motion.aside>
  ) : (
    <aside
      aria-label={TREE_CONTENT.profileFactsHeading}
      className="rounded-[22px] border border-dashed border-gold-soft bg-surface/70 p-3"
    >
      <EmptyState
        illustration={<AtteeMascot size="sm" state="empty" className="mx-auto" />}
        title={TREE_CONTENT.selectMemberPromptTitle}
        description={TREE_CONTENT.selectMemberPromptDescription}
        className="border-0 bg-transparent px-2 py-3"
      />
    </aside>
  );
}
