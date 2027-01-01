import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { FamilyAppShell } from "@/features/families/components/family-app-shell";
import { FamilySettingsForm } from "@/features/families/components/family-settings-form";
import { FAMILY_SETTINGS_CONTENT } from "@/features/families/constants/family-settings-content";
import { loadFamilyPageContext } from "@/features/families/server/load-family-page";
import { canManageFamilySettings } from "@/features/families/utils/can-manage-family-settings";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type FamilySettingsPageProps = {
  params: Promise<{ familyId: string }>;
};

async function FamilySettingsPage({ params }: FamilySettingsPageProps) {
  const { familyId } = await params;
  const context = await loadFamilyPageContext({
    familyId,
    nextPath: `/families/${familyId}/settings`,
  });
  const canManage = canManageFamilySettings({
    roles: context.family.roles,
    platformRole: context.family.platformRole,
  });

  return (
    <FamilyAppShell activeNav={null} viewer={context.viewer} family={context.shellFamily}>
      <div className="flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col gap-3">
          <div>
            <ButtonLink href="/account" variant="ghost">
              {FAMILY_SETTINGS_CONTENT.backToAccountLabel}
            </ButtonLink>
          </div>
          <header className="flex flex-col gap-2">
            <p className="text-meta font-medium text-primary">{FAMILY_SETTINGS_CONTENT.eyebrow}</p>
            <h1 className="font-serif text-h1 font-semibold text-foreground sm:text-display">
              {FAMILY_SETTINGS_CONTENT.title}
            </h1>
            <p className="max-w-3xl text-body-large text-ink-2">
              {`${FAMILY_SETTINGS_CONTENT.descriptionPrefix} ${context.family.name}`}
            </p>
          </header>
        </div>
        {canManage ? (
          <FamilySettingsForm
            familyId={familyId}
            initialName={context.family.name}
            initialTimezone={context.family.timezone}
            initialSettingsRevision={context.family.settingsRevision}
          />
        ) : (
          <EmptyState
            title={FAMILY_SETTINGS_CONTENT.noAccessTitle}
            description={FAMILY_SETTINGS_CONTENT.noAccessDescription}
            action={
              <ButtonLink href="/account" variant="secondary">
                {FAMILY_SETTINGS_CONTENT.backToAccountLabel}
              </ButtonLink>
            }
          />
        )}
      </div>
    </FamilyAppShell>
  );
}

export default withPageAccessLog("/families/[familyId]/settings", FamilySettingsPage);
