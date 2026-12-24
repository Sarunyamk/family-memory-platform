import { ButtonLink } from "@/components/ui/button-link";
import { AUTH_PREVIEW_NAV_LINKS } from "../constants/auth-preview-content";

export function AuthPreviewNav({ activeHref }: { activeHref: string }) {
  return (
    <nav aria-label="ตัวอย่างหน้า auth" className="flex flex-wrap gap-2">
      {AUTH_PREVIEW_NAV_LINKS.map((link) => (
        <ButtonLink
          key={link.href}
          href={link.href}
          variant={link.href === activeHref ? "primary" : "secondary"}
          aria-current={link.href === activeHref ? "page" : undefined}
        >
          {link.label}
        </ButtonLink>
      ))}
    </nav>
  );
}
