import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell/app-shell";
import {
  PREVIEW_ACCOUNT_HREF,
  PREVIEW_ACCOUNT_LABEL,
  PREVIEW_FAMILY_NAME,
  PREVIEW_FAMILY_ROLE_LABEL,
  PREVIEW_NAV_ITEMS,
} from "../constants/preview-content";
import type { PreviewMemberState } from "../constants/members-preview-content";
import { MembersPreviewHeader } from "./members-preview-header";
import { MembersPreviewStateNav } from "./members-preview-state-nav";

export type UiMembersPreviewLayoutProps = {
  activeState: PreviewMemberState;
  children: ReactNode;
};

export function UiMembersPreviewLayout({ activeState, children }: UiMembersPreviewLayoutProps) {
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
        <MembersPreviewHeader />
        <MembersPreviewStateNav activeState={activeState} />
        {children}
      </div>
    </AppShell>
  );
}
