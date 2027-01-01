import { ButtonLink } from "@/components/ui/button-link";
import { AuthScreenLayout } from "@/features/auth/components/auth-screen-layout";
import { LoginDoorWelcome } from "@/features/auth/components/login-door-welcome";
import { LoginForm } from "@/features/auth/components/login-form";
import { AUTH_ROUTES } from "@/features/auth/constants/auth-routes";
import { LOGIN_CONTENT } from "@/features/auth/constants/login-content";
import { redirectIfSignedIn } from "@/features/auth/server/redirect-if-signed-in";
import { resolveSafeNextPath } from "@/features/auth/utils/resolve-safe-next-path";
import { getViewerSession } from "@/server/auth/viewer-session";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const nextPath = resolveSafeNextPath(rawNext);
  const session = await getViewerSession();
  redirectIfSignedIn(session, nextPath);

  return (
    <AuthScreenLayout
      title={LOGIN_CONTENT.title}
      description={LOGIN_CONTENT.description}
      topAction={
        <ButtonLink href={AUTH_ROUTES.home} variant="secondary">
          {LOGIN_CONTENT.topActionLabel}
        </ButtonLink>
      }
    >
      <LoginDoorWelcome />
      <LoginForm nextPath={nextPath} />
    </AuthScreenLayout>
  );
}

export default withPageAccessLog("/login", LoginPage);
