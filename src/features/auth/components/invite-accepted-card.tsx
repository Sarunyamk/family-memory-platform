import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { resolveFamilyRoleLabel } from "@/lib/labels/resolve-family-role-label";
import { AUTH_ROUTES } from "../constants/auth-routes";
import { INVITE_CONTENT } from "../constants/invite-content";
import type { InvitationRedemptionData } from "../types";

export function InviteAcceptedCard({ result }: { result: InvitationRedemptionData }) {
  const roleLabels = (result.roles ?? []).map(resolveFamilyRoleLabel);
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{INVITE_CONTENT.accepted.title}</CardTitle>
        <CardDescription>
          {INVITE_CONTENT.accepted.descriptionPrefix} {result.familyName}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-body text-foreground">
          {result.accountMode === "new"
            ? INVITE_CONTENT.accepted.newAccountNote
            : INVITE_CONTENT.accepted.existingAccountNote}
        </p>
        {roleLabels.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {roleLabels.map((roleLabel) => (
              <li key={roleLabel}>
                <Badge tone="primary">{roleLabel}</Badge>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-meta text-muted">{INVITE_CONTENT.accepted.bookmarkHint}</p>
      </CardContent>
      <CardFooter>
        <ButtonLink href={AUTH_ROUTES.home}>{INVITE_CONTENT.accepted.homeLabel}</ButtonLink>
      </CardFooter>
    </Card>
  );
}
