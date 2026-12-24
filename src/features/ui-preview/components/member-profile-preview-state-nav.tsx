import { ButtonLink } from "@/components/ui/button-link";
import {
  PREVIEW_PROFILE_STATE_LINKS,
  type PreviewProfileState,
} from "../constants/member-profile-preview-content";

export function MemberProfilePreviewStateNav({
  activeState,
}: {
  activeState: PreviewProfileState;
}) {
  return (
    <nav aria-label="ตัวอย่างสถานะโปรไฟล์สมาชิก" className="flex flex-wrap gap-2">
      {PREVIEW_PROFILE_STATE_LINKS.map((link) => (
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
