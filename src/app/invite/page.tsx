import { ButtonLink } from "@/components/ui/button-link";
import { AuthScreenLayout } from "@/features/auth/components/auth-screen-layout";
import { InviteFlow } from "@/features/auth/components/invite-flow";
import { AUTH_ROUTES } from "@/features/auth/constants/auth-routes";
import { INVITE_CONTENT } from "@/features/auth/constants/invite-content";
import { extractInvitationToken } from "@/features/auth/utils/extract-invitation-token";
import { getViewerSession } from "@/server/auth/viewer-session";
import { withPageAccessLog } from "@/server/observability/page-access-log";

export const dynamic = "force-dynamic";

type InvitePageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

async function InvitePage({ searchParams }: InvitePageProps) {
  const params = await searchParams;
  const rawToken = Array.isArray(params.token) ? params.token[0] : params.token;
  const initialToken = rawToken ? extractInvitationToken(rawToken) : null;
  const session = await getViewerSession();
  const viewerUsername = session?.user.username ?? null;

  return (
    <AuthScreenLayout
      title={INVITE_CONTENT.title}
      description={INVITE_CONTENT.description}
      topAction={
        <ButtonLink href={AUTH_ROUTES.home} variant="secondary">
          {INVITE_CONTENT.topActionLabel}
        </ButtonLink>
      }
    >
      <InviteFlow initialToken={initialToken} viewerUsername={viewerUsername} />
    </AuthScreenLayout>
  );
}

export default withPageAccessLog("/invite", InvitePage);
