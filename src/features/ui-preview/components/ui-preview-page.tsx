import type { MainNavId } from "@/lib/constants/navigation";
import { AppShell } from "@/components/app-shell/app-shell";
import { PreviewAcceptanceCard } from "./preview-acceptance-card";
import { PreviewButtonsSection } from "./preview-buttons-section";
import { PreviewCardsSection } from "./preview-cards-section";
import { PreviewFormSection } from "./preview-form-section";
import { PreviewPageHeader } from "./preview-page-header";
import { PreviewTypographySection } from "./preview-typography-section";
import {
  PREVIEW_ACCOUNT_HREF,
  PREVIEW_ACCOUNT_LABEL,
  PREVIEW_FAMILY_NAME,
  PREVIEW_FAMILY_ROLE_LABEL,
  PREVIEW_NAV_ITEMS,
} from "../constants/preview-content";

export function UiPreviewPage({ activeNav }: { activeNav: MainNavId }) {
  return (
    <AppShell
      activeNav={activeNav}
      navItems={PREVIEW_NAV_ITEMS}
      familyName={PREVIEW_FAMILY_NAME}
      familyRoleLabel={PREVIEW_FAMILY_ROLE_LABEL}
      accountLabel={PREVIEW_ACCOUNT_LABEL}
      accountHref={PREVIEW_ACCOUNT_HREF}
    >
      <div className="flex flex-col gap-6 sm:gap-8">
        <PreviewPageHeader />
        <PreviewTypographySection />
        <PreviewButtonsSection />
        <PreviewFormSection />
        <PreviewCardsSection />
        <PreviewAcceptanceCard activeNav={activeNav} />
      </div>
    </AppShell>
  );
}
