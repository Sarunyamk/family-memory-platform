import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AUTH_ROUTES } from "../constants/auth-routes";
import { INVITE_CONTENT } from "../constants/invite-content";
import type { InvitationRedemptionData } from "../types";

export function InviteDeclinedCard({ result }: { result: InvitationRedemptionData }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">{INVITE_CONTENT.declined.title}</CardTitle>
        <CardDescription>
          {INVITE_CONTENT.declined.descriptionPrefix} {result.familyName}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="rounded-md bg-primary-soft/70 px-3 py-2 text-meta text-primary">
          {INVITE_CONTENT.declined.note}
        </p>
      </CardContent>
      <CardFooter className="justify-between">
        <ButtonLink href={AUTH_ROUTES.login}>{INVITE_CONTENT.declined.loginLabel}</ButtonLink>
        <ButtonLink href={AUTH_ROUTES.home} variant="secondary">
          {INVITE_CONTENT.declined.homeLabel}
        </ButtonLink>
      </CardFooter>
    </Card>
  );
}
