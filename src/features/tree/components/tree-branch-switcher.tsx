"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { TEXT_FIELD_INPUT_CLASSES } from "@/lib/constants/ui/text-field";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { TREE_CONTENT } from "../constants/tree-content";
import type { TreeBranchOption } from "../types";

export type TreeBranchSwitcherProps = {
  familyId: string;
  options: readonly TreeBranchOption[];
  activeGroupId: string | null;
};

/**
 * Switches between the whole-family tree and group branches through the URL
 * (`?group=<groupId>`), so each branch keeps its own viewport/fold storage.
 */
export function TreeBranchSwitcher({ familyId, options, activeGroupId }: TreeBranchSwitcherProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const activeValue = activeGroupId ?? "family";

  function handleChange(value: string): void {
    const href =
      value === "family"
        ? `/families/${familyId}/tree`
        : `/families/${familyId}/tree?group=${encodeURIComponent(value)}`;
    startTransition(() => {
      router.push(href);
    });
  }

  return options.length > 1 ? (
    <div className="flex flex-wrap items-center gap-3 rounded-[18px] border border-gold-soft/70 bg-surface/90 px-4 py-2.5 shadow-soft">
      <label htmlFor="tree-branch" className="text-label font-medium text-foreground">
        {TREE_CONTENT.branchSwitcherLabel}
      </label>
      <select
        id="tree-branch"
        value={activeValue}
        disabled={pending}
        onChange={(event) => handleChange(event.target.value)}
        className={joinClassNames(
          TEXT_FIELD_INPUT_CLASSES,
          "max-w-full border-input-border sm:max-w-xs",
        )}
      >
        {options.map((option) => (
          <option key={option.id ?? "family"} value={option.id ?? "family"}>
            {option.label}
          </option>
        ))}
      </select>
      {pending ? (
        <span role="status" className="text-meta text-muted">
          {TREE_CONTENT.branchSwitcherLoading}
        </span>
      ) : null}
    </div>
  ) : null;
}
