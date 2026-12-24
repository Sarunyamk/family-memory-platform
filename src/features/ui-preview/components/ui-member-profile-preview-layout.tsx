import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell/app-shell";
import {
  PREVIEW_ACCOUNT_HREF,
  PREVIEW_ACCOUNT_LABEL,
  PREVIEW_FAMILY_NAME,
  PREVIEW_FAMILY_ROLE_LABEL,
  PREVIEW_NAV_ITEMS,
} from "../constants/preview-content";
import type { PreviewProfileState } from "../constants/member-profile-preview-content";
import { MemberProfilePreviewHeader } from "./member-profile-preview-header";
import { MemberProfilePreviewStateNav } from "./member-profile-preview-state-nav";

export type UiMemberProfilePreviewLayoutProps = {
  activeState: PreviewProfileState;
  children: ReactNode;
};

export function UiMemberProfilePreviewLayout({
  activeState,
  children,
}: UiMemberProfilePreviewLayoutProps) {
  return (
    <AppShell
      activeNav="tree"
      navItems={PREVIEW_NAV_ITEMS}
      familyName={PREVIEW_FAMILY_NAME}
      familyRoleLabel={PREVIEW_FAMILY_ROLE_LABEL}
      accountLabel={PREVIEW_ACCOUNT_LABEL}
      accountHref={PREVIEW_ACCOUNT_HREF}
    >
      <div className="flex flex-col gap-6 sm:gap-8">
        <MemberProfilePreviewHeader />
        <MemberProfilePreviewStateNav activeState={activeState} />
        {children}
      </div>
    </AppShell>
  );
}
