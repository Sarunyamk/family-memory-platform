import { ButtonLink } from "@/components/ui/button-link";
import { AUTH_ROUTES } from "@/features/auth/constants/auth-routes";
import { INVITE_CONTENT } from "@/features/auth/constants/invite-content";
import { LOGIN_CONTENT } from "@/features/auth/constants/login-content";

export function HomeActions() {
  return (
    <div className="flex flex-wrap gap-3">
      <ButtonLink href={AUTH_ROUTES.login}>{LOGIN_CONTENT.title}</ButtonLink>
      <ButtonLink href={AUTH_ROUTES.invite} variant="secondary">
        {INVITE_CONTENT.ctaLabel}
      </ButtonLink>
      <ButtonLink href="/api/health" variant="ghost">
        ตรวจสอบสถานะระบบ
      </ButtonLink>
    </div>
  );
}
