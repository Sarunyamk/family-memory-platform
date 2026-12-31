import { AccountAvatarLink } from "./account-avatar-link";
import { FamilyChip } from "./family-chip";
import { FamilySwitcher, type FamilySwitcherOption } from "./family-switcher";
import { HeaderBrandLink } from "./header-brand-link";

export type HeaderProps = {
  familyName?: string;
  familyRoleLabel?: string;
  familyOptions?: readonly FamilySwitcherOption[];
  currentFamilyId?: string;
  accountLabel: string;
  accountHref: string;
};

export function Header({
  familyName,
  familyRoleLabel,
  familyOptions = [],
  currentFamilyId,
  accountLabel,
  accountHref,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur md:hidden">
      <div className="flex min-h-16 items-center justify-between gap-2 px-4">
        <HeaderBrandLink />
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
          {familyName ? (
            familyOptions.length > 1 && currentFamilyId ? (
              <FamilySwitcher
                families={familyOptions}
                currentFamilyId={currentFamilyId}
                variant="header"
              />
            ) : (
              <FamilyChip familyName={familyName} familyRoleLabel={familyRoleLabel} />
            )
          ) : null}
          <AccountAvatarLink href={accountHref} label={accountLabel} />
        </div>
      </div>
    </header>
  );
}
