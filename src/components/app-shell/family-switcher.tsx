"use client";

import { usePathname, useRouter } from "next/navigation";
import { useId } from "react";
import { resolveFamilySwitchHref } from "@/features/families/utils/resolve-family-switch-href";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type FamilySwitcherOption = {
  id: string;
  name: string;
};

export type FamilySwitcherProps = {
  families: readonly FamilySwitcherOption[];
  currentFamilyId: string;
  currentRoleLabel?: string;
  variant: "header" | "rail";
};

/** URL-context family switcher; keeps the current family section when possible. */
export function FamilySwitcher({
  families,
  currentFamilyId,
  currentRoleLabel,
  variant,
}: FamilySwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const selectId = useId();
  const selectClassName = joinClassNames(
    "min-h-12 min-w-0 rounded-pill border border-border bg-surface px-3 py-1 text-meta font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
    variant === "rail" ? "w-full" : "max-w-40",
  );
  return (
    <div
      className={joinClassNames(
        "min-w-0",
        variant === "rail" ? "flex w-full flex-col gap-1" : "shrink",
      )}
    >
      <label htmlFor={selectId} className="sr-only">
        สลับครอบครัว
      </label>
      <select
        id={selectId}
        className={selectClassName}
        value={currentFamilyId}
        onChange={(event) => {
          router.push(
            resolveFamilySwitchHref({
              pathname: pathname ?? "/",
              targetFamilyId: event.target.value,
            }),
          );
        }}
      >
        {families.map((family) => (
          <option key={family.id} value={family.id}>
            {family.name}
          </option>
        ))}
      </select>
      {variant === "rail" && currentRoleLabel ? (
        <span className="truncate px-2 text-meta text-muted">{currentRoleLabel}</span>
      ) : null}
    </div>
  );
}
