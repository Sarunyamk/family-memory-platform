import { ButtonLink } from "@/components/ui/button-link";
import {
  PREVIEW_MEMBER_STATE_LINKS,
  type PreviewMemberState,
} from "../constants/members-preview-content";

export type MembersPreviewStateNavProps = {
  activeState: PreviewMemberState;
};

export function MembersPreviewStateNav({ activeState }: MembersPreviewStateNavProps) {
  return (
    <nav aria-label="ตัวอย่างสถานะรายชื่อสมาชิก" className="flex flex-wrap gap-2">
      {PREVIEW_MEMBER_STATE_LINKS.map((link) => (
        <ButtonLink
          key={link.id}
          href={link.href}
          variant={link.id === activeState ? "primary" : "secondary"}
          aria-current={link.id === activeState ? "page" : undefined}
        >
          {link.label}
        </ButtonLink>
      ))}
    </nav>
  );
}
