import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeMemberView } from "../types";
import { buildTreeMemberCardDisplay } from "../utils/build-tree-member-card-view";
import { groupTreeMembersByGeneration } from "../utils/group-tree-members-by-generation";
import { TreeMemberPortrait } from "./tree-member-portrait";

export type TreeMemberListProps = {
  familyId: string;
  members: readonly TreeMemberView[];
  rootMemberIds: readonly string[];
  selectedMemberId: string | null;
  onShowInTree: (memberId: string) => void;
  onClearFilters: () => void;
};

/** Prototype-style generation-grouped list fallback with search/filter actions. */
export function TreeMemberList({
  familyId,
  members,
  rootMemberIds,
  selectedMemberId,
  onShowInTree,
  onClearFilters,
}: TreeMemberListProps) {
  const groups = groupTreeMembersByGeneration(members);
  return (
    <section aria-labelledby="tree-list-heading" className="flex flex-col gap-4">
      <h2 id="tree-list-heading" className="font-serif text-h2 font-semibold text-foreground">
        {TREE_CONTENT.listsTitle}
      </h2>
      {members.length === 0 ? (
        <EmptyState
          illustration={<AtteeMascot size="md" state="empty" className="mx-auto" />}
          title={TREE_CONTENT.listNoResultsTitle}
          description={TREE_CONTENT.listNoResultsDescription}
          action={
            <Button type="button" variant="secondary" onClick={onClearFilters}>
              {TREE_CONTENT.listClearFiltersLabel}
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map((group) => (
            <div key={group.generation} className="flex flex-col gap-2.5">
              <h3 className="flex items-center gap-2 font-serif text-label font-semibold text-gold">
                <span>{group.heading}</span>
                <span aria-hidden="true" className="h-px flex-1 bg-gold-soft" />
              </h3>
              <ul className="grid gap-2.5 md:grid-cols-2">
                {group.members.map((member) => {
                  const display = buildTreeMemberCardDisplay(member, {
                    rootMemberIds,
                    selectedMemberId,
                  });
                  return (
                    <li key={member.memberId}>
                      <article
                        className={joinClassNames(
                          "flex h-full flex-col justify-between gap-3 rounded-2xl border bg-surface p-3 shadow-soft transition-shadow hover:shadow-card sm:flex-row sm:items-center",
                          display.isSelected ? "border-accent" : "border-border",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <TreeMemberPortrait
                            initial={display.initial}
                            variant={display.portraitVariant}
                            size="md"
                            familyId={familyId}
                            mediaId={display.imageMediaId}
                            imageAlt={display.nickname}
                          />
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="truncate font-serif text-h3 font-semibold text-foreground">
                                {display.nickname}
                              </h4>
                              {display.isRoot ? (
                                <Badge tone="accent">{TREE_CONTENT.rootBadgeLabel}</Badge>
                              ) : null}
                            </div>
                            {display.alias ? (
                              <p className="truncate text-meta text-muted">ฉายา: {display.alias}</p>
                            ) : null}
                            <p className="flex items-center gap-1.5 text-meta text-ink-2">
                              {display.isDeceased ? (
                                <span className="our-tree-card__memorial" aria-hidden="true">
                                  ✦
                                </span>
                              ) : null}
                              <span>{display.lifeYearsLabel}</span>
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <Badge tone={display.lifeStatusTone}>{display.lifeStatusLabel}</Badge>
                              <Badge tone={display.generationTone}>{display.generationLabel}</Badge>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            onClick={() => onShowInTree(member.memberId)}
                          >
                            {TREE_CONTENT.focusInTreeLabel}
                          </Button>
                          <ButtonLink
                            href={`/families/${familyId}/members/${member.memberId}`}
                            variant="secondary"
                          >
                            {TREE_CONTENT.openProfileLabel}
                          </ButtonLink>
                        </div>
                      </article>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
