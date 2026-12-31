import { AccountOverviewCard } from "@/features/auth/components/account-overview-card";
import { ChangePasswordCard } from "@/features/auth/components/change-password-card";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import type { ViewerContext } from "@/server/families/viewer-context";
import { FAMILY_CONTENT } from "../constants/family-content";
import { canManageFamilySettings } from "../utils/can-manage-family-settings";
import { FamilyCard } from "./family-card";

export type AccountPageViewProps = {
  viewer: ViewerContext;
  displayName: string;
};

export function AccountPageView({ viewer, displayName }: AccountPageViewProps) {
  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-meta font-medium text-primary">{FAMILY_CONTENT.accountTitle}</p>
        <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
          {FAMILY_CONTENT.accountTitle}
        </h1>
      </header>
      <AccountOverviewCard viewer={viewer} displayName={displayName} />
      <ChangePasswordCard />
      <section aria-labelledby="account-families-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="account-families-heading"
            className="font-serif text-h2 font-semibold text-foreground"
          >
            {FAMILY_CONTENT.accountFamiliesTitle}
          </h2>
          <p className="text-body text-muted">{FAMILY_CONTENT.accountFamiliesDescription}</p>
        </div>
        {viewer.families.length === 0 ? (
          <EmptyState
            title={FAMILY_CONTENT.noFamiliesTitle}
            description={FAMILY_CONTENT.noFamiliesDescription}
            action={
              <ButtonLink href="/invite" variant="secondary">
                {FAMILY_CONTENT.inviteLinkLabel}
              </ButtonLink>
            }
          />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {viewer.families.map((family) => (
              <li key={family.id}>
                <FamilyCard
                  family={family}
                  canManageSettings={canManageFamilySettings({
                    roles: family.roles,
                    platformRole: viewer.user.platformRole,
                  })}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
