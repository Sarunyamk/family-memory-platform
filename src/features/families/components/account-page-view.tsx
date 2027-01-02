import { AccountSessionsCard } from "@/features/account-sessions/components/account-sessions-card";
import { AccountOverviewCard } from "@/features/auth/components/account-overview-card";
import { ChangePasswordCard } from "@/features/auth/components/change-password-card";
import { ButtonLink } from "@/components/ui/button-link";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ViewerContext } from "@/server/families/viewer-context";
import { FAMILY_CONTENT } from "../constants/family-content";
import { canManageFamilySettings } from "../utils/can-manage-family-settings";
import { FamilyCard } from "./family-card";
import { FamilyCreationCard } from "./family-creation-card";

export type AccountPageViewProps = {
  viewer: ViewerContext;
  displayName: string;
  availableCreationGrants?: number;
};

export function AccountPageView({
  viewer,
  displayName,
  availableCreationGrants = 0,
}: AccountPageViewProps) {
  const isFirstFamily = viewer.families.length === 0;
  const canCreateFamily = isFirstFamily || availableCreationGrants > 0;

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-meta font-medium text-primary">{FAMILY_CONTENT.accountTitle}</p>
        <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
          {FAMILY_CONTENT.accountTitle}
        </h1>
      </header>
      <AccountOverviewCard viewer={viewer} displayName={displayName} />
      {viewer.user.platformRole === "platform_super_admin" ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle as="h2">{FAMILY_CONTENT.adminAccountsTitle}</CardTitle>
              <CardDescription>{FAMILY_CONTENT.adminAccountsDescription}</CardDescription>
            </CardHeader>
            <CardFooter>
              <ButtonLink href="/admin/accounts" variant="secondary">
                {FAMILY_CONTENT.adminAccountsLinkLabel}
              </ButtonLink>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle as="h2">{FAMILY_CONTENT.adminStorageTitle}</CardTitle>
              <CardDescription>{FAMILY_CONTENT.adminStorageDescription}</CardDescription>
            </CardHeader>
            <CardFooter>
              <ButtonLink href="/admin/storage" variant="secondary">
                {FAMILY_CONTENT.adminStorageLinkLabel}
              </ButtonLink>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle as="h2">{FAMILY_CONTENT.adminPrivacyRequestsTitle}</CardTitle>
              <CardDescription>{FAMILY_CONTENT.adminPrivacyRequestsDescription}</CardDescription>
            </CardHeader>
            <CardFooter>
              <ButtonLink href="/admin/privacy-requests" variant="secondary">
                {FAMILY_CONTENT.adminPrivacyRequestsLinkLabel}
              </ButtonLink>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle as="h2">{FAMILY_CONTENT.adminAuditTitle}</CardTitle>
              <CardDescription>{FAMILY_CONTENT.adminAuditDescription}</CardDescription>
            </CardHeader>
            <CardFooter>
              <ButtonLink href="/admin/audit" variant="secondary">
                {FAMILY_CONTENT.adminAuditLinkLabel}
              </ButtonLink>
            </CardFooter>
          </Card>
        </>
      ) : null}
      <ChangePasswordCard />
      <AccountSessionsCard />
      <Card>
        <CardHeader>
          <CardTitle as="h2">{FAMILY_CONTENT.recoveryCodesTitle}</CardTitle>
          <CardDescription>{FAMILY_CONTENT.recoveryCodesDescription}</CardDescription>
        </CardHeader>
        <CardFooter>
          <ButtonLink href="/account/recovery-codes" variant="secondary">
            {FAMILY_CONTENT.recoveryCodesLinkLabel}
          </ButtonLink>
        </CardFooter>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle as="h2">{FAMILY_CONTENT.privacyRequestsTitle}</CardTitle>
          <CardDescription>{FAMILY_CONTENT.privacyRequestsDescription}</CardDescription>
        </CardHeader>
        <CardFooter>
          <ButtonLink href="/account/privacy-requests" variant="secondary">
            {FAMILY_CONTENT.privacyRequestsLinkLabel}
          </ButtonLink>
        </CardFooter>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle as="h2">{FAMILY_CONTENT.exportsTitle}</CardTitle>
          <CardDescription>{FAMILY_CONTENT.exportsDescription}</CardDescription>
        </CardHeader>
        <CardFooter>
          <ButtonLink href="/account/exports" variant="secondary">
            {FAMILY_CONTENT.exportsLinkLabel}
          </ButtonLink>
        </CardFooter>
      </Card>
      {canCreateFamily ? (
        <FamilyCreationCard
          isFirstFamily={isFirstFamily}
          availableGrantCount={availableCreationGrants}
        />
      ) : null}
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
                  canManage={canManageFamilySettings({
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
